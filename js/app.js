import {
  NODES,
  ROADS,
  network,
  travelMinutes,
  heuristic,
} from "../data/network.js";
import { scenarios as defaultScenarios } from "../data/scenarios.js";
import { bfs } from "./algorithms/bfs.js";
import { dijkstra } from "./algorithms/dijkstra.js";
import { astar } from "./algorithms/astar.js";
import { Graph } from "./graph.js";
import { TrafficSimulation } from "./traffic.js";
import { SimulationController } from "./simulation.js";
import {
  Comparison,
  createGraphAdapter,
  normalizeRouteResult,
  normalizeCriterion,
} from "./comparison.js";
import {
  FALLBACK_SCENARIOS,
  fallbackBfs,
  fallbackDijkstra,
  fallbackAstar,
} from "./p1-fallback.js";

/**
 * Trả về bản sao dữ liệu đỉnh (không làm thay đổi dữ liệu gốc trong data/network.js).
 */
function cloneNodes() {
  return NODES.map((n) => ({ ...n }));
}

/**
 * Trả về bản sao dữ liệu đường (cho phép cập nhật trạng thái giao thông).
 */
function cloneEdges() {
  return ROADS.map((r) => ({ ...r }));
}

/**
 * Trạng thái trung tâm của ứng dụng (Application Controller).
 */
export const state = {
  nodes: cloneNodes(),
  edges: cloneEdges(),
  startId: "A",
  goalId: "F",
  criterion: "distance",
  algorithm: "dijkstra",
  scenarioId: null,
  weightMultiplier: 1,
  isRunning: false,
  currentStep: 0,
  lastResult: null,
  comparisonResults: [],
};

let trafficSim = null;
let simulationController = null;
let mapModule = null;
let controlsWired = false;
const comparison = new Comparison();

function nowMs() {
  if (typeof performance !== "undefined" && typeof performance.now === "function") {
    return performance.now();
  }
  return Date.now();
}

/**
 * Danh sách kịch bản giao thông khả dụng: ưu tiên data/scenarios.js (P3/P6),
 * fallback về S0–S4 của P1 khi module P3/P6 chưa có dữ liệu.
 */
export function getAvailableScenarios() {
  if (Array.isArray(defaultScenarios) && defaultScenarios.length > 0) {
    return defaultScenarios;
  }
  return FALLBACK_SCENARIOS;
}

/**
 * Lấy hoặc khởi tạo TrafficSimulation (P6). An toàn khi module còn stub.
 */
function ensureTrafficSimulation() {
  if (trafficSim) return trafficSim;
  const scenarioList = getAvailableScenarios();
  try {
    trafficSim = new TrafficSimulation(scenarioList);
    if (trafficSim && Array.isArray(trafficSim.scenarios) && trafficSim.scenarios.length === 0) {
      trafficSim.scenarios = scenarioList;
    }
  } catch (err) {
    console.warn("Không khởi tạo được TrafficSimulation:", err);
    trafficSim = null;
  }
  return trafficSim;
}

/**
 * Lấy hoặc khởi tạo SimulationController (P6). An toàn khi module còn stub.
 */
function ensureSimulationController() {
  if (simulationController) return simulationController;
  try {
    simulationController = new SimulationController({
      onStep: (step) => {
        state.currentStep = typeof step === "number" ? step : state.currentStep + 1;
      },
      onComplete: () => {
        state.isRunning = false;
        updatePauseButton();
      },
    });
  } catch (err) {
    console.warn("Không khởi tạo được SimulationController:", err);
    simulationController = null;
  }
  return simulationController;
}

/**
 * Trả về bản sao trạng thái hiện tại (dùng cho test/UI).
 */
export function getState() {
  return {
    ...state,
    nodes: state.nodes.map((n) => ({ ...n })),
    edges: state.edges.map((r) => ({ ...r })),
    lastResult: state.lastResult ? { ...state.lastResult } : null,
    comparisonResults: state.comparisonResults.map((r) => ({ ...r })),
  };
}

/**
 * Dựng đồ thị từ trạng thái hiện tại (ưu tiên Graph của P3 nếu đã triển khai,
 * nếu chưa có thì dùng adapter tương thích interface contract).
 */
export function buildGraphForCurrentState(criterion = state.criterion) {
  const crit = normalizeCriterion(criterion);
  const proto = Graph && Graph.prototype;
  const hasRealGraph =
    proto && typeof proto.addNode === "function" && typeof proto.addEdge === "function";

  if (hasRealGraph) {
    try {
      const g = new Graph();
      state.nodes.forEach((n) => g.addNode(n.id, n));
      state.edges
        .filter((r) => r && !r.closed)
        .forEach((r) => {
          const weight =
            crit === "time"
              ? r.speedKmh > 0
                ? travelMinutes(r)
                : Infinity
              : r.distanceKm;
          g.addEdge(r.from, r.to, weight, { roadId: r.id, road: r });
        });
      return g;
    } catch (err) {
      console.warn("Graph của P3 chưa sẵn sàng, dùng adapter:", err);
    }
  }
  return createGraphAdapter(state.edges, crit);
}

/**
 * Áp dụng thay đổi kịch bản trực tiếp lên state.edges (fallback khi TrafficSimulation còn stub).
 */
function applyScenarioChangesFallback(scenario) {
  if (!scenario) return;
  const changes = scenario.roads || scenario.changes;
  if (Array.isArray(changes)) {
    changes.forEach((change) => {
      if (!change) return;
      const roadId = change.id || change.roadId;
      const road = state.edges.find((r) => r.id === roadId);
      if (road) {
        if (change.closed !== undefined) road.closed = Boolean(change.closed);
        if (change.speedKmh !== undefined) road.speedKmh = Number(change.speedKmh);
      }
    });
  } else if (changes && typeof changes === "object") {
    Object.entries(changes).forEach(([roadId, patch]) => {
      const road = state.edges.find((r) => r.id === roadId);
      if (road && patch && typeof patch === "object") {
        if (patch.closed !== undefined) road.closed = Boolean(patch.closed);
        if (patch.speedKmh !== undefined) road.speedKmh = Number(patch.speedKmh);
      }
    });
  }
}

/**
 * Áp dụng kịch bản giao thông theo id (hoặc reset nếu id rỗng / "none").
 */
export function applyTrafficScenario(scenarioId = state.scenarioId) {
  if (!scenarioId || scenarioId === "none" || scenarioId === "normal") {
    return resetTraffic();
  }

  const scenario = getAvailableScenarios().find((s) => s && s.id === scenarioId);
  if (!scenario) {
    return {
      success: false,
      message: `Không tìm thấy kịch bản: ${scenarioId}`,
    };
  }

  state.edges = cloneEdges();
  state.weightMultiplier =
    Number.isFinite(scenario.weightMultiplier) && scenario.weightMultiplier > 0
      ? scenario.weightMultiplier
      : 1;

  let appliedBySim = false;
  const sim = ensureTrafficSimulation();
  if (sim && typeof sim.applyScenario === "function") {
    try {
      const result = sim.applyScenario(scenario);
      appliedBySim = true;
      if (Array.isArray(result)) {
        state.edges = result.map((r) => ({ ...r }));
      } else if (result && Array.isArray(result.roads)) {
        state.edges = result.roads.map((r) => ({ ...r }));
      } else if (Array.isArray(sim.roads)) {
        state.edges = sim.roads.map((r) => ({ ...r }));
      }
    } catch (err) {
      console.warn("TrafficSimulation.applyScenario lỗi, dùng fallback:", err);
      appliedBySim = false;
    }
  }

  if (!appliedBySim) {
    applyScenarioChangesFallback(scenario);
  }

  state.scenarioId = scenario.id;
  updateMapNetwork();
  return { success: true, scenarioId: scenario.id, edges: state.edges };
}

/**
 * Đưa trạng thái giao thông về mặc định (mọi đường mở, tốc độ gốc).
 */
export function resetTraffic() {
  state.edges = cloneEdges();
  state.scenarioId = null;
  state.weightMultiplier = 1;
  const sim = ensureTrafficSimulation();
  if (sim && typeof sim.reset === "function") {
    try {
      sim.reset();
    } catch (err) {
      console.warn("TrafficSimulation.reset lỗi:", err);
    }
  }
  updateMapNetwork();
  return { success: true, scenarioId: null };
}

/**
 * Cập nhật trạng thái một đường (đóng/mở, đổi tốc độ).
 */
export function updateRoadState(roadId, changes = {}) {
  const road = state.edges.find((r) => r.id === roadId);
  if (!road) return null;

  if (changes.closed !== undefined) {
    road.closed = Boolean(changes.closed);
  }
  if (changes.speedKmh !== undefined) {
    road.speedKmh = Number(changes.speedKmh);
  }

  const sim = ensureTrafficSimulation();
  if (sim) {
    try {
      if (changes.closed !== undefined && typeof sim.closeRoad === "function") {
        if (road.closed) sim.closeRoad(roadId);
        else if (typeof sim.openRoad === "function") sim.openRoad(roadId);
      }
      if (changes.speedKmh !== undefined && typeof sim.setRoadSpeed === "function") {
        sim.setRoadSpeed(roadId, road.speedKmh);
      }
    } catch (err) {
      console.warn("TrafficSimulation cập nhật đường lỗi:", err);
    }
  }

  updateMapNetwork();
  return { ...road };
}

/**
 * Chạy thuật toán tìm đường theo trạng thái hiện tại hoặc options truyền vào.
 */
export function runRouting(options = {}) {
  const start = options.start ?? options.startId ?? state.startId;
  const goal = options.goal ?? options.goalId ?? state.goalId;
  const criterion = normalizeCriterion(options.criterion ?? state.criterion);
  const algorithm = options.algorithm ?? state.algorithm;

  state.startId = start;
  state.goalId = goal;
  state.criterion = criterion;
  state.algorithm = algorithm;

  if (options.scenarioId !== undefined) {
    applyTrafficScenario(options.scenarioId);
  }

  const validIds = new Set(state.nodes.map((n) => n.id));
  if (!start || !goal || !validIds.has(start) || !validIds.has(goal)) {
    const missingMessage =
      !start || !goal
        ? "Thiếu điểm xuất phát hoặc điểm đến. Vui lòng chọn đủ cả hai điểm trước khi chạy."
        : `Điểm không hợp lệ (${start || "?"} → ${goal || "?"}). Vui lòng chọn trong danh sách A–F.`;
    const warnResult = {
      algorithm,
      path: [],
      roads: [],
      edgesCount: 0,
      cost: Infinity,
      distanceKm: Infinity,
      timeMin: Infinity,
      visitedOrder: [],
      visitedCount: 0,
      steps: [],
      elapsedMs: 0,
      success: false,
      isStub: false,
      warning: true,
      message: missingMessage,
      start,
      goal,
      criterion,
    };
    state.lastResult = warnResult;
    updateResultUI(warnResult);
    updateStatus(missingMessage, "warning");
    return warnResult;
  }

  const graphArg = options.graph || buildGraphForCurrentState(criterion);
  const heuristicFn = (node, target) => heuristic(node, target, criterion);

  const runners = {
    bfs: () => bfs(graphArg, start, goal),
    dijkstra: () => dijkstra(graphArg, start, goal, criterion),
    astar: () => astar(graphArg, start, goal, heuristicFn, criterion),
  };

  const fallbackRunners = {
    bfs: () => fallbackBfs(graphArg, start, goal, { criterion, edges: state.edges }),
    dijkstra: () => fallbackDijkstra(graphArg, start, goal, criterion, { edges: state.edges }),
    astar: () =>
      fallbackAstar(graphArg, start, goal, heuristicFn, criterion, { edges: state.edges }),
  };

  const runner = runners[algorithm];
  if (!runner) {
    const errorResult = {
      algorithm,
      path: [],
      roads: [],
      edgesCount: 0,
      cost: Infinity,
      distanceKm: Infinity,
      timeMin: Infinity,
      visitedOrder: [],
      visitedCount: 0,
      steps: [],
      elapsedMs: 0,
      success: false,
      isStub: false,
      message: `Thuật toán không được hỗ trợ: ${algorithm}`,
      start,
      goal,
      criterion,
    };
    state.lastResult = errorResult;
    updateResultUI(errorResult);
    return errorResult;
  }

  const t0 = nowMs();
  let raw = null;
  let error = null;
  const useFallback = options.useFallback !== false;
  try {
    raw = runner();
    // Nếu module thuật toán P4/P5 còn stub (trả [] hoặc null), dùng fallback tích hợp của P1.
    if (
      useFallback &&
      typeof fallbackRunners[algorithm] === "function" &&
      (raw == null || (Array.isArray(raw) && raw.length === 0))
    ) {
      raw = fallbackRunners[algorithm]();
    }
  } catch (err) {
    if (useFallback && typeof fallbackRunners[algorithm] === "function") {
      try {
        raw = fallbackRunners[algorithm]();
        error = null;
      } catch {
        error = err;
      }
    } else {
      error = err;
    }
  }
  const elapsedMs = Math.max(0, nowMs() - t0);

  const normalized = normalizeRouteResult(raw, {
    criterion,
    edges: state.edges,
    start,
    goal,
  });

  if (algorithm === "bfs" && normalized.success) {
    normalized.message =
      normalized.message && normalized.message.includes("BFS")
        ? normalized.message
        : "BFS chỉ tối ưu số cạnh (không tối ưu trọng số km/phút).";
    if (!Number.isFinite(normalized.edgesCount)) {
      normalized.edgesCount = Math.max(0, (normalized.path?.length || 1) - 1);
    }
  }

  const result = {
    algorithm,
    ...normalized,
    elapsedMs: Number(elapsedMs.toFixed(4)),
    error: error ? String(error.message || error) : null,
    message: error
      ? `Lỗi khi chạy thuật toán ${algorithm}: ${error.message || error}`
      : normalized.message,
    success: error ? false : normalized.success,
  };

  state.lastResult = result;
  updateResultUI(result);
  return result;
}

/**
 * So sánh các thuật toán (BFS, Dijkstra, A*) trên cùng dữ liệu/tiêu chí hiện tại.
 */
export function compareAlgorithms(options = {}) {
  const start = options.start ?? options.startId ?? state.startId;
  const goal = options.goal ?? options.goalId ?? state.goalId;
  const criterion = normalizeCriterion(options.criterion ?? state.criterion);
  const algorithms = options.algorithms;
  const graphArg = options.graph || buildGraphForCurrentState(criterion);

  const results = comparison.compare(graphArg, start, goal, {
    criterion,
    algorithms,
    edges: state.edges,
  });

  state.comparisonResults = results;
  updateComparisonUI(results);
  return results;
}

/**
 * Đặt lại kết quả, trạng thái mô phỏng và bản đồ.
 */
export function resetRouting() {
  state.lastResult = null;
  state.comparisonResults = [];
  state.isRunning = false;
  state.currentStep = 0;
  comparison.clear();

  const sim = ensureSimulationController();
  if (sim && typeof sim.reset === "function") {
    try {
      sim.reset();
    } catch (err) {
      console.warn("SimulationController.reset lỗi:", err);
    }
  }

  if (mapModule && typeof mapModule.resetMap === "function") {
    try {
      mapModule.resetMap();
    } catch (err) {
      console.warn("resetMap lỗi:", err);
    }
  }

  updateResultUI(null);
  updateComparisonUI([]);
  updatePauseButton();
  updateStatus("Đã đặt lại. Sẵn sàng chạy lại.");
  return getState();
}

/**
 * Điều khiển mô phỏng Start/Pause/Reset (dùng với SimulationController của P6 nếu có).
 */
export function startSimulation(steps) {
  const sim = ensureSimulationController();
  if (!sim || typeof sim.start !== "function") {
    updateStatus("SimulationController (P6) chưa được triển khai — chỉ hiển thị kết quả.");
    return false;
  }
  try {
    const source =
      steps ||
      (state.lastResult && state.lastResult.steps && state.lastResult.steps.length
        ? state.lastResult.steps
        : state.lastResult && state.lastResult.visitedOrder) ||
      [];
    sim.start(source);
    state.isRunning = true;
    updatePauseButton();
    return true;
  } catch (err) {
    console.warn("startSimulation lỗi:", err);
    return false;
  }
}

export function togglePauseSimulation() {
  const sim = ensureSimulationController();
  if (!sim) return false;
  try {
    if (state.isRunning && typeof sim.pause === "function") {
      sim.pause();
      state.isRunning = false;
    } else if (!state.isRunning && typeof sim.resume === "function") {
      sim.resume();
      state.isRunning = true;
    } else if (typeof sim.pause === "function") {
      sim.pause();
      state.isRunning = false;
    }
  } catch (err) {
    console.warn("togglePauseSimulation lỗi:", err);
  }
  updatePauseButton();
  return state.isRunning;
}

export function setSimulationSpeed(speedMs) {
  const sim = ensureSimulationController();
  if (sim && typeof sim.setSpeed === "function") {
    try {
      sim.setSpeed(speedMs);
    } catch (err) {
      console.warn("setSimulationSpeed lỗi:", err);
    }
  }
  return speedMs;
}

/* -------------------------------------------------------------------------- */
/* UI & Map adapter (chỉ hoạt động khi có DOM — an toàn khi import bằng Node)  */
/* -------------------------------------------------------------------------- */

function updateStatus(message, level = "ok") {
  if (typeof document === "undefined") return;
  const el = document.querySelector("#status-message");
  if (el) {
    el.textContent = message;
    const normalizedLevel = level === true ? "error" : level === false || !level ? "ok" : String(level);
    el.dataset.state = normalizedLevel;
  }
}

function updatePauseButton() {
  if (typeof document === "undefined") return;
  const btn = document.querySelector("#btn-pause");
  if (btn) {
    btn.textContent = state.isRunning ? "Tiếp tục" : "Tạm dừng";
  }
}

function updateMapNetwork() {
  if (!mapModule || typeof mapModule.renderNetwork !== "function") return;
  try {
    mapModule.renderNetwork({
      nodes: state.nodes,
      roads: state.edges,
      edges: state.edges,
    });
  } catch (err) {
    console.warn("renderNetwork lỗi:", err);
  }
}

function highlightOnMap(result) {
  if (!mapModule || !result) return;
  try {
    if (typeof mapModule.highlightVisited === "function") {
      mapModule.highlightVisited(result.visitedOrder || []);
    }
    if (typeof mapModule.highlightPath === "function") {
      mapModule.highlightPath(result.path || [], result.roads || []);
    }
  } catch (err) {
    console.warn("highlight lỗi:", err);
  }
}

function updateResultUI(result) {
  if (typeof document === "undefined") return;
  const tbody = document.querySelector("#results-body");
  if (tbody) {
    tbody.innerHTML = "";
    if (!result) {
      // để trống khi chưa chạy
    } else {
      const tr = document.createElement("tr");
      const statusText = result.success
        ? result.message || "Thành công"
        : result.message || "Chưa có kết quả";
      const edgesCount =
        result.edgesCount ?? (result.path && result.path.length > 0 ? result.path.length - 1 : 0);
      const cells = [
        result.algorithm,
        result.path && result.path.length ? result.path.join(" → ") : "—",
        result.roads && result.roads.length ? result.roads.join(", ") : "—",
        String(edgesCount),
        result.success && Number.isFinite(result.distanceKm)
          ? result.distanceKm.toFixed(2)
          : "—",
        result.success && Number.isFinite(result.timeMin)
          ? result.timeMin.toFixed(2)
          : "—",
        String(result.visitedCount ?? 0),
        Number((result.elapsedMs ?? 0).toFixed(4)).toString(),
        statusText,
      ];
      cells.forEach((text) => {
        const td = document.createElement("td");
        td.textContent = text;
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    }
  }

  if (result) {
    if (result.success) {
      const bfsSuffix =
        result.algorithm === "bfs" ? " [BFS chỉ tối ưu số cạnh]" : "";
      updateStatus(
        `Thuật toán ${result.algorithm}${bfsSuffix}: ${result.path.join(" → ")} (${result.distanceKm.toFixed(2)} km, ${result.timeMin.toFixed(2)} phút, ${Math.max(0, result.path.length - 1)} cạnh).`,
        "ok",
      );
    } else {
      updateStatus(
        result.message || "Chưa có kết quả.",
        result.warning ? "warning" : "error",
      );
    }
    highlightOnMap(result);
  }

  if (typeof window !== "undefined" && typeof window.dispatchEvent === "function") {
    try {
      window.dispatchEvent(
        new CustomEvent("smartroute:route", { detail: result ? { ...result } : null }),
      );
    } catch {
      /* bỏ qua nếu CustomEvent không khả dụng */
    }
  }
}

function updateComparisonUI(results) {
  if (typeof document === "undefined") return;
  const tbody = document.querySelector("#comparison-body");
  if (tbody) {
    tbody.innerHTML = "";
    (results || []).forEach((r) => {
      const tr = document.createElement("tr");
      const cells = [
        r.algorithm,
        r.criterion,
        r.path && r.path.length ? r.path.join(" → ") : "—",
        r.success && Number.isFinite(r.distanceKm) ? r.distanceKm.toFixed(2) : "—",
        r.success && Number.isFinite(r.timeMin) ? r.timeMin.toFixed(2) : "—",
        String(r.visitedCount ?? 0),
        Number((r.elapsedMs ?? 0).toFixed(4)).toString(),
        r.success ? "Thành công" : r.message || "Chưa có kết quả",
      ];
      cells.forEach((text) => {
        const td = document.createElement("td");
        td.textContent = text;
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
  }

  if (typeof window !== "undefined" && typeof window.dispatchEvent === "function") {
    try {
      window.dispatchEvent(
        new CustomEvent("smartroute:comparison", {
          detail: {
            results: (results || []).map((r) => ({ ...r })),
            chartData: comparison.toChartData(results),
          },
        }),
      );
    } catch {
      /* bỏ qua */
    }
  }
}

function populateSelects() {
  if (typeof document === "undefined") return;
  const startSelect = document.querySelector("#start-select");
  const goalSelect = document.querySelector("#goal-select");
  const criterionSelect = document.querySelector("#criterion-select");
  const algorithmSelect = document.querySelector("#algorithm-select");
  const scenarioSelect = document.querySelector("#scenario-select");

  const fillNodeOptions = (select, selected) => {
    if (!select) return;
    select.innerHTML = "";
    state.nodes.forEach((n) => {
      const opt = document.createElement("option");
      opt.value = n.id;
      opt.textContent = n.name || n.id;
      if (n.id === selected) opt.selected = true;
      select.appendChild(opt);
    });
  };

  fillNodeOptions(startSelect, state.startId);
  fillNodeOptions(goalSelect, state.goalId);

  if (criterionSelect) criterionSelect.value = state.criterion;
  if (algorithmSelect) algorithmSelect.value = state.algorithm;

  if (scenarioSelect) {
    scenarioSelect.innerHTML = "";
    const noneOpt = document.createElement("option");
    noneOpt.value = "none";
    noneOpt.textContent = "Bình thường";
    scenarioSelect.appendChild(noneOpt);
    getAvailableScenarios().forEach((s) => {
      if (!s || !s.id) return;
      const opt = document.createElement("option");
      opt.value = s.id;
      opt.textContent = s.name || s.id;
      scenarioSelect.appendChild(opt);
    });
    scenarioSelect.value = state.scenarioId || "none";
  }
}

function wireControls() {
  if (typeof document === "undefined" || controlsWired) return;
  const startSelect = document.querySelector("#start-select");
  const goalSelect = document.querySelector("#goal-select");
  const criterionSelect = document.querySelector("#criterion-select");
  const algorithmSelect = document.querySelector("#algorithm-select");
  const scenarioSelect = document.querySelector("#scenario-select");
  const btnRun = document.querySelector("#btn-run");
  const btnPause = document.querySelector("#btn-pause");
  const btnReset = document.querySelector("#btn-reset");
  const btnCompare = document.querySelector("#btn-compare");
  const speedRange = document.querySelector("#speed-range");

  if (
    !startSelect &&
    !goalSelect &&
    !criterionSelect &&
    !algorithmSelect &&
    !scenarioSelect &&
    !btnRun &&
    !btnPause &&
    !btnReset &&
    !btnCompare &&
    !speedRange
  ) {
    return;
  }

  startSelect?.addEventListener("change", (e) => {
    state.startId = e.target.value;
    if (!state.startId || !state.goalId) {
      updateStatus("Thiếu điểm xuất phát hoặc điểm đến. Vui lòng chọn đủ cả hai điểm.", "warning");
    } else if (state.startId === state.goalId) {
      updateStatus("Điểm xuất phát đang trùng với điểm đến.", "warning");
    } else {
      updateStatus(`Điểm xuất phát: ${state.startId}, điểm đến: ${state.goalId}.`);
    }
    updateMapNetwork();
  });
  goalSelect?.addEventListener("change", (e) => {
    state.goalId = e.target.value;
    if (!state.startId || !state.goalId) {
      updateStatus("Thiếu điểm xuất phát hoặc điểm đến. Vui lòng chọn đủ cả hai điểm.", "warning");
    } else if (state.startId === state.goalId) {
      updateStatus("Điểm xuất phát đang trùng với điểm đến.", "warning");
    } else {
      updateStatus(`Điểm xuất phát: ${state.startId}, điểm đến: ${state.goalId}.`);
    }
    updateMapNetwork();
  });
  criterionSelect?.addEventListener("change", (e) => {
    state.criterion = normalizeCriterion(e.target.value);
    if (state.algorithm === "bfs") {
      updateStatus(
        "BFS chỉ tối ưu số cạnh (không tối ưu trọng số khoảng cách/thời gian). Đổi tiêu chí không làm thay đổi đường đi BFS.",
        "warning",
      );
    } else {
      updateStatus(
        `Tiêu chí tối ưu: ${state.criterion === "time" ? "thời gian (phút)" : "khoảng cách (km)"}.`,
      );
    }
  });
  algorithmSelect?.addEventListener("change", (e) => {
    state.algorithm = e.target.value;
    if (state.algorithm === "bfs") {
      updateStatus(
        "BFS chỉ tối ưu số cạnh (không tối ưu trọng số). Kết quả vẫn hiển thị tổng km và phút thực tế.",
        "warning",
      );
    } else {
      updateStatus(`Đã chọn thuật toán: ${state.algorithm}.`);
    }
  });
  scenarioSelect?.addEventListener("change", (e) => {
    applyTrafficScenario(e.target.value);
    updateStatus(
      state.scenarioId
        ? `Đã áp dụng kịch bản: ${state.scenarioId}.`
        : "Đã đặt lại giao thông về bình thường.",
    );
  });

  btnRun?.addEventListener("click", () => {
    runRouting();
  });
  btnPause?.addEventListener("click", () => {
    togglePauseSimulation();
  });
  btnReset?.addEventListener("click", () => {
    resetRouting();
    if (startSelect) startSelect.value = state.startId;
    if (goalSelect) goalSelect.value = state.goalId;
    if (criterionSelect) criterionSelect.value = state.criterion;
    if (algorithmSelect) algorithmSelect.value = state.algorithm;
    if (scenarioSelect) scenarioSelect.value = state.scenarioId || "none";
  });
  btnCompare?.addEventListener("click", () => {
    compareAlgorithms();
  });
  speedRange?.addEventListener("input", (e) => {
    setSimulationSpeed(Number(e.target.value));
  });

  controlsWired = true;
}

/**
 * Khởi tạo bản đồ qua js/map.js (P2) một cách an toàn.
 * Nếu js/map.js còn stub (ghi đè #app), sẽ khôi phục lại khung giao diện P1.
 */
async function initMapAdapter() {
  if (typeof document === "undefined") return null;
  const app = document.querySelector("#app");
  const snapshot = app ? app.innerHTML : null;

  try {
    mapModule = await import("./map.js");
    if (mapModule && typeof mapModule.initializeMap === "function") {
      mapModule.initializeMap();
    }
  } catch (err) {
    console.warn("Không thể khởi tạo bản đồ (P2):", err);
    mapModule = null;
  }

  if (app && snapshot !== null && !document.querySelector("#control-panel")) {
    app.innerHTML = snapshot;
    controlsWired = false;
    populateSelects();
    wireControls();
    updatePauseButton();
    updateResultUI(state.lastResult);
    updateComparisonUI(state.comparisonResults);
  }

  return mapModule;
}

/**
 * Khởi tạo ứng dụng trong trình duyệt.
 * Trả về null ngay lập tức nếu không có DOM (an toàn khi import/chạy test bằng Node).
 */
export function initApp() {
  if (typeof document === "undefined") return null;
  return initAppInBrowser();
}

async function initAppInBrowser() {
  controlsWired = false;
  populateSelects();
  wireControls();
  updatePauseButton();
  updateStatus("Sẵn sàng. Chọn điểm, tiêu chí và thuật toán rồi bấm Bắt đầu.");

  await initMapAdapter();
  updateMapNetwork();
  return { state: getState(), mapModule };
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      initApp();
    });
  } else {
    initApp();
  }
}

export { network };
