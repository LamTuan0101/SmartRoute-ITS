import {
  NODES,
  ROADS,
  travelMinutes,
  heuristic,
} from "../data/network.js";
import { bfs } from "./algorithms/bfs.js";
import { dijkstra } from "./algorithms/dijkstra.js";
import { astar } from "./algorithms/astar.js";
import {
  fallbackBfs,
  fallbackDijkstra,
  fallbackAstar,
} from "./p1-fallback.js";

/**
 * Trả về thời gian hiện tại (ms) cho phép đo hiệu năng.
 * Dùng performance.now() trong trình duyệt/Node, fallback Date.now().
 */
function nowMs() {
  if (typeof performance !== "undefined" && typeof performance.now === "function") {
    return performance.now();
  }
  return Date.now();
}

/**
 * Chuẩn hóa criterion: chỉ chấp nhận "distance" hoặc "time".
 */
export function normalizeCriterion(criterion) {
  return criterion === "time" ? "time" : "distance";
}

/**
 * Tính thời gian đi hết một đường (phút), an toàn khi speedKmh <= 0.
 */
function safeTravelMinutes(road) {
  if (!road || !(road.speedKmh > 0)) return Infinity;
  return travelMinutes(road);
}

/**
 * Dựng danh sách kề từ một mảng đường (bỏ qua đường closed).
 * Trả về object: { [nodeId]: [{ to, roadId, weight, road }] }.
 */
export function buildAdjacencyFromEdges(edges = ROADS, criterion = "distance") {
  const crit = normalizeCriterion(criterion);
  const list = {};
  NODES.forEach((n) => {
    list[n.id] = [];
  });
  (edges || []).forEach((r) => {
    if (!r || r.closed) return;
    if (!list[r.from]) list[r.from] = [];
    const weight =
      crit === "time"
        ? safeTravelMinutes(r)
        : Number.isFinite(r.distanceKm)
          ? r.distanceKm
          : 0;
    list[r.from].push({
      to: r.to,
      roadId: r.id,
      weight,
      road: r,
    });
  });
  return list;
}

/**
 * Tạo đối tượng đồ thị tương thích với interface contract (P3/P4/P5)
 * từ danh sách đường hiện tại (có thể đã thay đổi bởi kịch bản giao thông).
 */
export function createGraphAdapter(edges = ROADS, criterion = "distance") {
  const crit = normalizeCriterion(criterion);
  const edgeList = edges || ROADS;
  const adjacencyList = buildAdjacencyFromEdges(edgeList, crit);
  const nodeIds = Object.keys(adjacencyList);

  return {
    adjacencyList,
    nodes: NODES,
    edges: edgeList,
    criterion: crit,
    getNeighbors(id) {
      return adjacencyList[id] || [];
    },
    getWeight(from, to) {
      const edge = (adjacencyList[from] || []).find((e) => e.to === to);
      return edge ? edge.weight : Infinity;
    },
    getNodes() {
      return nodeIds.slice();
    },
    getEdges() {
      return edgeList.filter((r) => r && !r.closed);
    },
    hasNode(id) {
      return Object.prototype.hasOwnProperty.call(adjacencyList, id);
    },
    hasEdge(from, to) {
      return (adjacencyList[from] || []).some((e) => e.to === to);
    },
    getNodeCount() {
      return nodeIds.length;
    },
    getEdgeCount() {
      return edgeList.filter((r) => r && !r.closed).length;
    },
  };
}

/**
 * Tính khoảng cách (km), thời gian (phút) và danh sách mã đường từ path.
 */
export function computePathMetrics(
  path = [],
  roadIds = [],
  edges = ROADS,
  criterion = "distance",
) {
  const crit = normalizeCriterion(criterion);
  const usedRoads = [];
  let distanceKm = 0;
  let timeMin = 0;

  for (let i = 0; i < path.length - 1; i += 1) {
    const from = path[i];
    const to = path[i + 1];
    let road = null;

    if (roadIds[i]) {
      road = (edges || ROADS).find((r) => r && r.id === roadIds[i]);
    }
    if (!road) {
      road =
        (edges || ROADS).find((r) => r && r.from === from && r.to === to && !r.closed) ||
        (edges || ROADS).find((r) => r && r.from === from && r.to === to);
    }
    if (road) {
      usedRoads.push(road.id);
      distanceKm += Number.isFinite(road.distanceKm) ? road.distanceKm : 0;
      timeMin += safeTravelMinutes(road);
    }
  }

  return {
    roads: usedRoads,
    distanceKm,
    timeMin: Number.isFinite(timeMin) ? timeMin : Infinity,
    cost: crit === "time" ? timeMin : distanceKm,
  };
}

/**
 * Chuẩn hóa kết quả thuật toán (P4/P5) về một định dạng thống nhất.
 * Chấp nhận: mảng path (stub hiện tại), object đầy đủ, hoặc null/undefined.
 */
export function normalizeRouteResult(raw, options = {}) {
  const criterion = normalizeCriterion(options.criterion);
  const edges = options.edges || ROADS;
  const start = options.start ?? null;
  const goal = options.goal ?? null;

  let path = [];
  let roadIds = [];
  let visitedOrder = [];
  let steps = [];
  let rawSuccess;
  let cost;
  let distanceKm;
  let timeMin;
  let isStub = false;
  let message = "";

  if (raw == null) {
    isStub = true;
    rawSuccess = false;
  } else if (Array.isArray(raw)) {
    if (raw.length === 0) {
      isStub = true;
      rawSuccess = false;
    } else if (typeof raw[0] === "string") {
      path = raw.slice();
    } else if (raw[0] && typeof raw[0] === "object") {
      steps = raw.slice();
      visitedOrder = raw
        .map((s) => s && (s.node ?? s.id ?? s.from))
        .filter(Boolean);
    }
  } else if (typeof raw === "object") {
    path = Array.isArray(raw.path)
      ? raw.path.slice()
      : Array.isArray(raw.route)
        ? raw.route.slice()
        : [];
    roadIds = Array.isArray(raw.roads)
      ? raw.roads.slice()
      : Array.isArray(raw.roadIds)
        ? raw.roadIds.slice()
        : [];
    visitedOrder = Array.isArray(raw.visitedOrder)
      ? raw.visitedOrder.slice()
      : Array.isArray(raw.visited)
        ? Array.from(raw.visited)
        : [];
    steps = Array.isArray(raw.steps) ? raw.steps.slice() : [];
    rawSuccess = raw.success;
    cost = raw.cost ?? raw.totalWeight ?? raw.weight;
    distanceKm = raw.distanceKm ?? raw.distance;
    timeMin = raw.timeMin ?? raw.time ?? raw.minutes;
    if (raw.stub === true) isStub = true;
    if (typeof raw.message === "string") message = raw.message;
  }

  const metrics = computePathMetrics(path, roadIds, edges, criterion);
  if (roadIds.length === 0) roadIds = metrics.roads;
  if (distanceKm == null) distanceKm = metrics.distanceKm;
  if (timeMin == null) timeMin = metrics.timeMin;

  const hasPath = path.length > 0;
  if (!hasPath) {
    cost = Infinity;
  } else if (cost == null) {
    cost = criterion === "time" ? timeMin : distanceKm;
  }

  if (visitedOrder.length === 0 && steps.length > 0) {
    visitedOrder = steps
      .map((s) => s && (s.node ?? s.id ?? s.from))
      .filter(Boolean);
  }

  const success = rawSuccess !== undefined ? Boolean(rawSuccess) : hasPath;
  if (!success && !message) {
    message = isStub
      ? "Thuật toán chưa được triển khai (stub) hoặc chưa trả về kết quả."
      : "Không tìm thấy đường đi.";
  }

  return {
    path,
    roads: roadIds,
    cost: success ? cost : Infinity,
    distanceKm: Number.isFinite(distanceKm) ? distanceKm : Infinity,
    timeMin: Number.isFinite(timeMin) ? timeMin : Infinity,
    visitedOrder,
    visitedCount: visitedOrder.length,
    steps,
    success,
    isStub,
    message,
    start,
    goal,
    criterion,
  };
}

/**
 * Lấy đồ thị phù hợp để truyền vào thuật toán.
 * Hỗ trợ Graph instance (P3), adjacency list thuần, mảng cạnh, hoặc null.
 */
function resolveGraph(graphOrNetwork, criterion, edges) {
  if (graphOrNetwork) {
    if (Array.isArray(graphOrNetwork)) {
      return createGraphAdapter(graphOrNetwork, criterion);
    }
    if (graphOrNetwork.adjacencyList) {
      const adj = graphOrNetwork.adjacencyList;
      const isEmpty =
        adj instanceof Map
          ? adj.size === 0
          : typeof adj === "object" && Object.keys(adj).length === 0;
      if (!isEmpty) return graphOrNetwork;
    }
    if (Array.isArray(graphOrNetwork.nodes) && Array.isArray(graphOrNetwork.edges)) {
      return createGraphAdapter(graphOrNetwork.edges, criterion);
    }
    if (Array.isArray(graphOrNetwork.roads)) {
      return createGraphAdapter(graphOrNetwork.roads, criterion);
    }
    if (typeof graphOrNetwork === "object") {
      return graphOrNetwork;
    }
  }
  return createGraphAdapter(edges || ROADS, criterion);
}

/**
 * Kết quả phân tích & so sánh các thuật toán tìm đường.
 * Hỗ trợ chạy BFS, Dijkstra, A* trên cùng dữ liệu/tiêu chí.
 */
export class Comparison {
  constructor() {
    this.results = [];
    this.lastRun = null;
  }

  /**
   * So sánh các thuật toán trên cùng một đồ thị/dữ liệu mạng.
   *
   * @param {object|null} graphOrNetwork - Graph, adjacency list, mảng cạnh hoặc null (dùng data/network.js).
   * @param {string} start - Đỉnh bắt đầu.
   * @param {string} goal - Đỉnh đích.
   * @param {object} options - { criterion, algorithms, edges }
   * @returns {Array} Danh sách kết quả từng thuật toán.
   */
  compare(graphOrNetwork = null, start = "A", goal = "F", options = {}) {
    const criterion = normalizeCriterion(options.criterion);
    const edges = options.edges || ROADS;
    const algorithms = Array.isArray(options.algorithms)
      ? options.algorithms
      : ["bfs", "dijkstra", "astar"];

    const graphArg = resolveGraph(graphOrNetwork, criterion, edges);
    const useFallback = options.useFallback !== false;

    const runners = {
      bfs: () => bfs(graphArg, start, goal),
      dijkstra: () => dijkstra(graphArg, start, goal, criterion),
      astar: () =>
        astar(
          graphArg,
          start,
          goal,
          (node, target) => heuristic(node, target, criterion),
          criterion,
        ),
    };

    const fallbackRunners = {
      bfs: () => fallbackBfs(graphArg, start, goal, { criterion, edges }),
      dijkstra: () => fallbackDijkstra(graphArg, start, goal, criterion, { edges }),
      astar: () =>
        fallbackAstar(
          graphArg,
          start,
          goal,
          (node, target) => heuristic(node, target, criterion),
          criterion,
          { edges },
        ),
    };

    const results = [];
    algorithms.forEach((algorithm) => {
      const runner = runners[algorithm];
      if (!runner) {
        results.push({
          algorithm,
          criterion,
          start,
          goal,
          path: [],
          roads: [],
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
          error: `Unsupported algorithm: ${algorithm}`,
        });
        return;
      }

      const t0 = nowMs();
      let raw = null;
      let error = null;
      try {
        raw = runner();
        // Nếu module thuật toán P4/P5 còn là stub (trả [] hoặc null), dùng fallback tích hợp của P1.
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
        edges,
        start,
        goal,
      });

      results.push({
        algorithm,
        ...normalized,
        visitedCount: normalized.visitedCount || normalized.visitedOrder.length,
        elapsedMs: Number(elapsedMs.toFixed(4)),
        error: error ? String(error.message || error) : null,
        message: error
          ? `Lỗi khi chạy thuật toán ${algorithm}: ${error.message || error}`
          : normalized.message,
        success: error ? false : normalized.success,
      });
    });

    this.results = results;
    this.lastRun = {
      start,
      goal,
      criterion,
      timestamp: Date.now(),
    };
    return this.results;
  }

  /**
   * Chuyển kết quả sang dạng hàng bảng để hiển thị trên UI.
   */
  toTableRows(results = this.results) {
    return (results || []).map((r) => ({
      algorithm: r.algorithm,
      criterion: r.criterion,
      start: r.start,
      goal: r.goal,
      path: r.path && r.path.length ? r.path.join(" → ") : "—",
      roads: r.roads && r.roads.length ? r.roads.join(", ") : "—",
      distanceKm: r.success ? Number(r.distanceKm.toFixed(2)) : "—",
      timeMin: r.success ? Number(r.timeMin.toFixed(2)) : "—",
      visitedCount: r.visitedCount ?? 0,
      elapsedMs: Number((r.elapsedMs ?? 0).toFixed(4)),
      success: r.success,
      message: r.message || "",
    }));
  }

  /**
   * Chuyển kết quả sang dữ liệu biểu đồ (tương thích Chart.js).
   */
  toChartData(results = this.results) {
    const list = results || [];
    const labels = list.map((r) => `${r.algorithm} (${r.criterion})`);
    const datasets = {
      elapsedMs: list.map((r) => Number((r.elapsedMs ?? 0).toFixed(4))),
      visitedCount: list.map((r) => r.visitedCount ?? 0),
      distanceKm: list.map((r) =>
        r.success && Number.isFinite(r.distanceKm)
          ? Number(r.distanceKm.toFixed(2))
          : 0,
      ),
      timeMin: list.map((r) =>
        r.success && Number.isFinite(r.timeMin) ? Number(r.timeMin.toFixed(2)) : 0,
      ),
    };
    const charts = [
      {
        id: "elapsedMs",
        label: "Thời gian thực thi (ms)",
        labels,
        data: datasets.elapsedMs,
      },
      {
        id: "visitedCount",
        label: "Số đỉnh đã duyệt",
        labels,
        data: datasets.visitedCount,
      },
      {
        id: "distanceKm",
        label: "Tổng khoảng cách (km)",
        labels,
        data: datasets.distanceKm,
      },
      {
        id: "timeMin",
        label: "Tổng thời gian di chuyển (phút)",
        labels,
        data: datasets.timeMin,
      },
    ];
    return { labels, datasets, charts };
  }

  /**
   * Xóa toàn bộ kết quả so sánh.
   */
  clear() {
    this.results = [];
    this.lastRun = null;
  }
}
