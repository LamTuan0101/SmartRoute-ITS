// Integration tests cho phần P1: dữ liệu nền, heuristic admissible, Comparison & app controller.
// Chạy bằng Node (ES module): node tests/integration-tests.js
// Hoặc có thể import trong trình duyệt (không dùng API riêng của Node).

import {
  NODES,
  ROADS,
  NETWORK,
  network,
  travelMinutes,
  weightOf,
  buildAdjacencyList,
  buildAdjacencyMatrix,
  euclidKm,
  MAX_SPEED_KMH,
  heuristic,
} from "../data/network.js";
import {
  Comparison,
  computePathMetrics,
  createGraphAdapter,
  normalizeRouteResult,
  buildAdjacencyFromEdges,
} from "../js/comparison.js";
import {
  state,
  getState,
  getAvailableScenarios,
  buildGraphForCurrentState,
  runRouting,
  compareAlgorithms,
  resetRouting,
  resetTraffic,
  applyTrafficScenario,
  updateRoadState,
  initApp,
  handleRun,
  startSimulation,
  togglePauseSimulation,
  setSimulationSpeed,
  getSimulationState,
  cancelActiveSimulation,
  stepForwardSimulation,
} from "../js/app.js";

const results = [];

function assert(condition, message) {
  if (!condition) {
    throw new Error(message || "Assertion failed");
  }
}

function assertEqual(actual, expected, message) {
  if (actual !== expected) {
    throw new Error(
      `${message || "assertEqual failed"}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`,
    );
  }
}

function assertAlmostEqual(actual, expected, tolerance = 1e-6, message = "") {
  if (Math.abs(actual - expected) > tolerance) {
    throw new Error(
      `${message || "assertAlmostEqual failed"}: expected ${expected}, got ${actual}`,
    );
  }
}

function test(name, fn) {
  try {
    fn();
    results.push({ name, ok: true });
    console.log(`PASS: ${name}`);
  } catch (err) {
    results.push({ name, ok: false, error: err.message });
    console.error(`FAIL: ${name} — ${err.message}`);
  }
}

/* ---------------------- 1. Dữ liệu mạng & công thức ---------------------- */

test("network: 6 nodes, 9 roads, MAX_SPEED_KMH = 60", () => {
  assertEqual(NODES.length, 6, "NODES length");
  assertEqual(ROADS.length, 9, "ROADS length");
  assertEqual(MAX_SPEED_KMH, 60, "MAX_SPEED_KMH");
  assertEqual(network.nodes.length, 6, "network.nodes");
  assertEqual(network.edges.length, 9, "network.edges");
  assertEqual(NETWORK.nodes.length, 6, "NETWORK.nodes");
  assertEqual(NETWORK.roads.length, 9, "NETWORK.roads");
});

test("network: bảng R01–R09 khớp README", () => {
  const expected = [
    ["R01", "A", "B", 4, 40],
    ["R02", "A", "C", 2, 40],
    ["R03", "C", "B", 1, 30],
    ["R04", "B", "D", 5, 50],
    ["R05", "B", "E", 6, 40],
    ["R06", "C", "D", 8, 40],
    ["R07", "C", "E", 7, 60],
    ["R08", "D", "F", 2, 40],
    ["R09", "E", "F", 3, 60],
  ];
  expected.forEach(([id, from, to, km, speed], idx) => {
    const r = ROADS[idx];
    assertEqual(r.id, id, `road ${id} id`);
    assertEqual(r.from, from, `road ${id} from`);
    assertEqual(r.to, to, `road ${id} to`);
    assertEqual(r.distanceKm, km, `road ${id} distanceKm`);
    assertEqual(r.speedKmh, speed, `road ${id} speedKmh`);
    assertEqual(r.closed, false, `road ${id} closed`);
  });
});

test("network: travelMinutes & weightOf", () => {
  const r01 = ROADS[0]; // A->B 4km 40km/h => 6 phút
  assertAlmostEqual(travelMinutes(r01), 6, 1e-9, "R01 travelMinutes");
  assertAlmostEqual(weightOf(r01, "distance"), 4, 1e-9, "R01 weight distance");
  assertAlmostEqual(weightOf(r01, "time"), 6, 1e-9, "R01 weight time");
  const r07 = ROADS[6]; // C->E 7km 60km/h => 7 phút
  assertAlmostEqual(travelMinutes(r07), 7, 1e-9, "R07 travelMinutes");
  assertAlmostEqual(weightOf(r07, "time"), 7, 1e-9, "R07 weight time");
});

test("network: euclidKm <= distanceKm cho mọi đường", () => {
  ROADS.forEach((r) => {
    const d = euclidKm(r.from, r.to);
    assert(
      Number.isFinite(d) && d <= r.distanceKm + 1e-9,
      `${r.id}: euclid ${d} > distance ${r.distanceKm}`,
    );
  });
});

test("network: buildAdjacencyList & buildAdjacencyMatrix bỏ qua đường đóng", () => {
  const adj = buildAdjacencyList("distance");
  assertEqual(adj.A.length, 2, "A có 2 cạnh");
  assertEqual(adj.B.length, 2, "B có 2 cạnh");
  const matrix = buildAdjacencyMatrix("time");
  const idx = Object.fromEntries(NODES.map((n, i) => [n.id, i]));
  assertAlmostEqual(matrix[idx.A][idx.B], 6, 1e-9, "A->B time 6");
  assertEqual(matrix[idx.B][idx.A], Infinity, "B->A không có cạnh");

  const original = ROADS.find((r) => r.id === "R04");
  original.closed = true;
  try {
    const adjClosed = buildAdjacencyList("distance");
    assert(
      !adjClosed.B.some((e) => e.roadId === "R04"),
      "R04 phải bị loại khỏi adjacency khi closed",
    );
    const matrixClosed = buildAdjacencyMatrix("distance");
    assertEqual(matrixClosed[idx.B][idx.D], Infinity, "R04 closed trong matrix");
  } finally {
    original.closed = false;
  }
});

test("network: heuristic admissible trên mọi cặp nút", () => {
  // Dùng Dijkstra tham chiếu để tính chi phí tối ưu thực tế
  function refDijkstra(criterion) {
    const adj = buildAdjacencyList(criterion);
    const dist = {};
    NODES.forEach((n) => (dist[n.id] = Infinity));
    for (const source of NODES.map((n) => n.id)) {
      const d = {};
      NODES.forEach((n) => (d[n.id] = Infinity));
      d[source] = 0;
      const visited = new Set();
      while (true) {
        let u = null;
        let best = Infinity;
        for (const id of Object.keys(d)) {
          if (!visited.has(id) && d[id] < best) {
            best = d[id];
            u = id;
          }
        }
        if (u === null) break;
        visited.add(u);
        for (const edge of adj[u] || []) {
          const nd = d[u] + edge.weight;
          if (nd < d[edge.to]) d[edge.to] = nd;
        }
      }
      dist[source] = d;
    }
    return dist;
  }

  const distDistance = refDijkstra("distance");
  const distTime = refDijkstra("time");
  NODES.forEach((a) => {
    NODES.forEach((b) => {
      if (a.id === b.id) return;
      const hd = heuristic(a.id, b.id, "distance");
      const ht = heuristic(a.id, b.id, "time");
      assert(
        hd <= distDistance[a.id][b.id] + 1e-9,
        `heuristic distance không admissible ${a.id}->${b.id}: ${hd} > ${distDistance[a.id][b.id]}`,
      );
      assert(
        ht <= distTime[a.id][b.id] + 1e-9,
        `heuristic time không admissible ${a.id}->${b.id}: ${ht} > ${distTime[a.id][b.id]}`,
      );
    });
  });
  assertAlmostEqual(heuristic("A", "F", "distance"), euclidKm("A", "F"), 1e-9);
});

test("network: tuyến mẫu README đúng khoảng cách/thời gian", () => {
  const cases = [
    { path: ["A", "B", "D", "F"], roads: ["R01", "R04", "R08"], km: 11, min: 15 },
    { path: ["A", "C", "B", "D", "F"], roads: ["R02", "R03", "R04", "R08"], km: 10, min: 14 },
    { path: ["A", "C", "E", "F"], roads: ["R02", "R07", "R09"], km: 12, min: 13 },
  ];
  cases.forEach((c) => {
    const m = computePathMetrics(c.path, c.roads, ROADS, "distance");
    assertEqual(m.distanceKm, c.km, `${c.path.join("-")} distance`);
    assertAlmostEqual(m.timeMin, c.min, 1e-9, `${c.path.join("-")} time`);
    assertEqual(m.roads.join(","), c.roads.join(","), `${c.path.join("-")} roads`);
  });
});

/* ---------------------- 2. Comparison & normalization ---------------------- */

test("normalizeRouteResult: mảng rỗng (stub) -> success false", () => {
  const r = normalizeRouteResult([], { criterion: "distance", start: "A", goal: "F" });
  assertEqual(r.success, false, "stub success");
  assertEqual(r.isStub, true, "stub flag");
  assertEqual(r.path.length, 0, "stub path");
});

test("normalizeRouteResult: mảng path -> tự tính km/phút", () => {
  const r = normalizeRouteResult(["A", "C", "E", "F"], {
    criterion: "time",
    start: "A",
    goal: "F",
  });
  assertEqual(r.success, true, "success");
  assertEqual(r.path.join("-"), "A-C-E-F", "path");
  assertEqual(r.roads.join(","), "R02,R07,R09", "roads");
  assertAlmostEqual(r.distanceKm, 12, 1e-9, "distance");
  assertAlmostEqual(r.timeMin, 13, 1e-9, "time");
  assertAlmostEqual(r.cost, 13, 1e-9, "cost time");
});

test("normalizeRouteResult: object đầy đủ được giữ nguyên/chuẩn hóa", () => {
  const r = normalizeRouteResult(
    {
      path: ["A", "C", "B", "D", "F"],
      roads: ["R02", "R03", "R04", "R08"],
      visitedOrder: ["A", "C", "B", "D", "F"],
      steps: [{ node: "A" }, { node: "C" }],
      success: true,
    },
    { criterion: "distance", start: "A", goal: "F" },
  );
  assertEqual(r.success, true);
  assertAlmostEqual(r.distanceKm, 10, 1e-9);
  assertAlmostEqual(r.timeMin, 14, 1e-9);
  assertAlmostEqual(r.cost, 10, 1e-9);
  assertEqual(r.visitedCount, 5);
});

test("Comparison: khởi tạo và compare với stub không lỗi (useFallback=false)", () => {
  const cmp = new Comparison();
  const list = cmp.compare(null, "A", "F", { criterion: "distance", useFallback: false });
  assertEqual(Array.isArray(list), true, "results is array");
  assertEqual(list.length, 3, "3 algorithms");
  assertEqual(list.map((r) => r.algorithm).join(","), "bfs,dijkstra,astar");
  list.forEach((r) => {
    assertEqual(r.success, false, `${r.algorithm} stub success`);
    assertEqual(r.isStub, true, `${r.algorithm} stub flag`);
    assert(typeof r.elapsedMs === "number" && r.elapsedMs >= 0, "elapsedMs");
  });

  const rows = cmp.toTableRows();
  assertEqual(rows.length, 3);
  assertEqual(rows[0].path, "—");

  const chartData = cmp.toChartData();
  assertEqual(chartData.labels.length, 3);
  assertEqual(chartData.datasets.elapsedMs.length, 3);
  assertEqual(chartData.charts.length, 4);

  cmp.clear();
  assertEqual(cmp.results.length, 0);
  assertEqual(cmp.lastRun, null);
});

test("Comparison: fallback tích hợp trả kết quả đúng README (A→F distance)", () => {
  const cmp = new Comparison();
  const list = cmp.compare(null, "A", "F", { criterion: "distance" });
  assertEqual(list.length, 3, "3 algorithms");
  const [bfsRes, dijRes, astarRes] = list;

  assertEqual(bfsRes.success, true, "BFS success");
  assertEqual(bfsRes.path.join("-"), "A-B-D-F", "BFS path");
  assertAlmostEqual(bfsRes.distanceKm, 11, 1e-9, "BFS km");
  assertAlmostEqual(bfsRes.timeMin, 15, 1e-9, "BFS min");

  assertEqual(dijRes.success, true, "Dijkstra success");
  assertEqual(dijRes.path.join("-"), "A-C-B-D-F", "Dijkstra distance path");
  assertAlmostEqual(dijRes.distanceKm, 10, 1e-9, "Dijkstra km");
  assertAlmostEqual(dijRes.timeMin, 14, 1e-9, "Dijkstra min");

  assertEqual(astarRes.success, true, "A* success");
  assertEqual(astarRes.path.join("-"), "A-C-B-D-F", "A* distance path");
  assertAlmostEqual(astarRes.distanceKm, 10, 1e-9, "A* km");
  assertAlmostEqual(astarRes.timeMin, 14, 1e-9, "A* min");

  const timeList = cmp.compare(null, "A", "F", { criterion: "time" });
  const dijTime = timeList.find((r) => r.algorithm === "dijkstra");
  const astarTime = timeList.find((r) => r.algorithm === "astar");
  assertEqual(dijTime.path.join("-"), "A-C-E-F", "Dijkstra time path");
  assertAlmostEqual(dijTime.distanceKm, 12, 1e-9, "Dijkstra time km");
  assertAlmostEqual(dijTime.timeMin, 13, 1e-9, "Dijkstra time min");
  assertEqual(astarTime.path.join("-"), "A-C-E-F", "A* time path");
  assertAlmostEqual(astarTime.timeMin, 13, 1e-9, "A* time min");
});

test("Comparison: nhận Graph/adjacency adapter và không lỗi", () => {
  const adapter = createGraphAdapter(ROADS, "distance");
  assertEqual(adapter.getNeighbors("A").length, 2);
  assertEqual(adapter.getNodeCount(), 6);
  assertEqual(adapter.getEdgeCount(), 9);

  const adjOnly = buildAdjacencyFromEdges(ROADS, "time");
  assertEqual(adjOnly.A[0].roadId, "R01");

  const cmp = new Comparison();
  const list = cmp.compare(adapter, "A", "F", { criterion: "time" });
  assertEqual(list.length, 3);
});

/* ---------------------- 3. app.js controller (Node-safe) ---------------------- */

test("app.js: import không cần DOM, state mặc định đúng", () => {
  assertEqual(state.startId, "A");
  assertEqual(state.goalId, "F");
  assertEqual(state.criterion, "distance");
  assertEqual(state.algorithm, "dijkstra");
  assertEqual(state.nodes.length, 6);
  assertEqual(state.edges.length, 9);
  const snap = getState();
  assertEqual(snap.edges.length, 9);
  assertEqual(snap.edges[0].id, "R01");
});

test("app.js: initApp() trả null khi không có DOM", () => {
  assertEqual(initApp(), null);
});

test("app.js: buildGraphForCurrentState trả adapter có đủ nút/cạnh", () => {
  const g = buildGraphForCurrentState("distance");
  assertEqual(g.getNodeCount(), 6);
  assertEqual(g.getEdgeCount(), 9);
  assertEqual(g.getNeighbors("A").length, 2);
});

test("app.js: runRouting với stub không throw (useFallback=false) và fallback chạy đúng", () => {
  const rStub = runRouting({
    start: "A",
    goal: "F",
    criterion: "distance",
    algorithm: "dijkstra",
    useFallback: false,
  });
  assertEqual(rStub.success, false, "stub success false");
  assertEqual(rStub.isStub, true, "stub flag");
  assertEqual(state.lastResult.algorithm, "dijkstra");

  const rBfs = runRouting({ start: "A", goal: "F", criterion: "distance", algorithm: "bfs" });
  assertEqual(rBfs.success, true, "BFS success");
  assertEqual(rBfs.path.join("-"), "A-B-D-F", "BFS path");
  assert(rBfs.message.includes("số cạnh"), "BFS note");

  const rDij = runRouting({ start: "A", goal: "F", criterion: "time", algorithm: "dijkstra" });
  assertEqual(rDij.success, true, "Dijkstra time success");
  assertEqual(rDij.path.join("-"), "A-C-E-F", "Dijkstra time path");
  assertAlmostEqual(rDij.timeMin, 13, 1e-9);

  const rAstar = runRouting({ start: "A", goal: "F", criterion: "distance", algorithm: "astar" });
  assertEqual(rAstar.success, true, "A* success");
  assertEqual(rAstar.path.join("-"), "A-C-B-D-F", "A* path");
});

test("app.js: cảnh báo khi thiếu điểm xuất phát/điểm đến", () => {
  const res = runRouting({ start: "", goal: "F", algorithm: "bfs" });
  assertEqual(res.success, false, "missing start success");
  assertEqual(res.warning, true, "warning flag");
  assert(res.message.includes("Thiếu điểm xuất phát"), "warning message");
  state.startId = "A";
  state.goalId = "F";
});

test("app.js: kịch bản giao thông khả dụng & áp dụng S1 đóng R04", () => {
  const list = getAvailableScenarios();
  assert(list.length >= 5, "có ít nhất 5 kịch bản S0–S4");
  const applied = applyTrafficScenario("S1");
  assertEqual(applied.success, true, "apply S1");
  const r04 = state.edges.find((r) => r.id === "R04");
  assertEqual(r04.closed, true, "R04 closed sau S1");
  const res = runRouting({ start: "A", goal: "F", criterion: "distance", algorithm: "dijkstra" });
  assertEqual(res.success, true, "S1 vẫn có đường A→F");
  assert(!res.roads.includes("R04"), "không dùng R04 đã đóng");
  resetTraffic();
});

test("app.js: compareAlgorithms với stub trả 3 kết quả", () => {
  const list = compareAlgorithms({ start: "A", goal: "F", criterion: "distance" });
  assertEqual(list.length, 3);
  assertEqual(state.comparisonResults.length, 3);
});

test("app.js: updateRoadState & resetTraffic hoạt động", () => {
  const updated = updateRoadState("R04", { closed: true, speedKmh: 30 });
  assert(updated && updated.closed === true && updated.speedKmh === 30, "update R04");
  const g = buildGraphForCurrentState("distance");
  assert(
    !g.getNeighbors("B").some((e) => e.roadId === "R04"),
    "R04 phải bị loại khỏi graph khi closed",
  );

  resetTraffic();
  const r04 = state.edges.find((r) => r.id === "R04");
  assertEqual(r04.closed, false, "R04 mở lại");
  assertEqual(r04.speedKmh, 50, "R04 speed gốc");
});

test("app.js: applyTrafficScenario không có kịch bản / id lạ", () => {
  const none = applyTrafficScenario("none");
  assertEqual(none.success, true);
  assertEqual(state.scenarioId, null);

  const unknown = applyTrafficScenario("khong-ton-tai");
  assertEqual(unknown.success, false);
});

test("app.js: resetRouting xóa kết quả và trạng thái", () => {
  runRouting({ start: "A", goal: "F", algorithm: "bfs" });
  compareAlgorithms({ start: "A", goal: "F" });
  resetRouting();
  assertEqual(state.lastResult, null);
  assertEqual(state.comparisonResults.length, 0);
});

/* ---------------------- 4. Tích hợp Week 3 & mô phỏng từng bước ---------------------- */

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function runAsyncTests() {
  const asyncCases = [
    [
      "Week 3: cả 3 thuật toán chạy từ app.js cho A→F đúng README",
      async () => {
        resetTraffic();
        resetRouting();
        const cases = [
          { algorithm: "bfs", criterion: "distance", path: "A-B-D-F", km: 11, min: 15 },
          { algorithm: "dijkstra", criterion: "distance", path: "A-C-B-D-F", km: 10, min: 14 },
          { algorithm: "astar", criterion: "distance", path: "A-C-B-D-F", km: 10, min: 14 },
          { algorithm: "dijkstra", criterion: "time", path: "A-C-E-F", km: 12, min: 13 },
          { algorithm: "astar", criterion: "time", path: "A-C-E-F", km: 12, min: 13 },
        ];
        for (const c of cases) {
          const r = runRouting({
            start: "A",
            goal: "F",
            criterion: c.criterion,
            algorithm: c.algorithm,
          });
          assertEqual(r.success, true, `${c.algorithm}/${c.criterion} success`);
          assertEqual(r.path.join("-"), c.path, `${c.algorithm}/${c.criterion} path`);
          assertAlmostEqual(r.distanceKm, c.km, 1e-9, `${c.algorithm}/${c.criterion} km`);
          assertAlmostEqual(r.timeMin, c.min, 1e-9, `${c.algorithm}/${c.criterion} min`);
          assert(Array.isArray(r.steps) && r.steps.length > 0, `${c.algorithm}/${c.criterion} steps`);
        }
      },
    ],
    [
      "Week 3: mô phỏng Start → Pause giữ đúng bước → Resume → Complete",
      async () => {
        resetTraffic();
        resetRouting();
        setSimulationSpeed(100);
        const res = runRouting({
          start: "A",
          goal: "F",
          criterion: "distance",
          algorithm: "dijkstra",
        });
        assertEqual(res.success, true, "routing success");
        const total = res.steps.length;
        assert(total >= 5, "steps >= 5");

        const started = startSimulation(res.steps);
        assertEqual(started, true, "startSimulation returns true");
        const st1 = getSimulationState();
        assertEqual(st1.running, true, "running after start");
        assert(st1.currentStep >= 1, "step advanced");

        togglePauseSimulation();
        const pausedStep = getSimulationState().currentStep;
        assertEqual(getSimulationState().paused, true, "paused flag");
        assertEqual(getSimulationState().running, false, "not running when paused");

        await sleep(260);
        assertEqual(getSimulationState().currentStep, pausedStep, "tạm dừng giữ đúng bước");

        togglePauseSimulation();
        assertEqual(getSimulationState().running, true, "resumed running");
        await sleep(120 * total + 200);
        const finalSt = getSimulationState();
        assertEqual(finalSt.running, false, "finished running");
        assertEqual(finalSt.paused, false, "not paused after complete");
        assertEqual(finalSt.currentStep, total, "hoàn tất đủ bước");
      },
    ],
    [
      "Week 3: đổi tốc độ phát không đổi kết quả",
      async () => {
        resetTraffic();
        resetRouting();
        setSimulationSpeed(150);
        const r1 = runRouting({
          start: "A",
          goal: "F",
          criterion: "distance",
          algorithm: "astar",
        });
        setSimulationSpeed(450);
        const r2 = runRouting({
          start: "A",
          goal: "F",
          criterion: "distance",
          algorithm: "astar",
        });
        assertEqual(r1.path.join("-"), r2.path.join("-"), "path không đổi");
        assertEqual(r1.distanceKm, r2.distanceKm, "km không đổi");
        assertEqual(r1.timeMin, r2.timeMin, "phút không đổi");
        assertEqual(r1.steps.length, r2.steps.length, "số bước không đổi");
        assertEqual(getState().simulationSpeedMs, 450, "speed cập nhật");
      },
    ],
    [
      "Week 3: đặt lại xóa dấu cũ và trạng thái mô phỏng",
      async () => {
        resetTraffic();
        setSimulationSpeed(100);
        handleRun();
        assertEqual(getSimulationState().currentStep >= 1, true, "đã chạy bước 1");
        resetRouting();
        const st = getSimulationState();
        assertEqual(st.running, false, "running false sau reset");
        assertEqual(st.currentStep, 0, "currentStep 0 sau reset");
        assertEqual(state.lastResult, null, "lastResult null sau reset");
        assertEqual(state.comparisonResults.length, 0, "comparisonResults rỗng");
      },
    ],
    [
      "Week 3: thay đổi dữ liệu giữa lượt chạy → hủy lượt cũ & cập nhật kết quả",
      async () => {
        resetTraffic();
        resetRouting();
        setSimulationSpeed(100);
        const before = runRouting({
          start: "A",
          goal: "F",
          criterion: "distance",
          algorithm: "dijkstra",
        });
        assertEqual(before.path.join("-"), "A-C-B-D-F", "ban đầu A-C-B-D-F");
        startSimulation(before.steps);
        await sleep(160);
        assertEqual(getSimulationState().running, true, "đang chạy khi đổi dữ liệu");

        const applied = applyTrafficScenario("S1"); // đóng R04
        assertEqual(applied.success, true, "apply S1");
        const stAfter = getSimulationState();
        assertEqual(stAfter.running, false, "lượt mô phỏng cũ bị hủy");
        assertEqual(stAfter.currentStep, 0, "bước đặt về 0");
        assertEqual(state.lastResult.success, true, "có tuyến mới");
        assert(!state.lastResult.roads.includes("R04"), "tuyến mới không dùng R04 đã đóng");
        assertEqual(state.lastResult.path.join("-"), "A-C-E-F", "tuyến mới A-C-E-F");

        resetTraffic();
      },
    ],
  ];

  for (const [name, fn] of asyncCases) {
    try {
      await fn();
      results.push({ name, ok: true });
      console.log(`PASS: ${name}`);
    } catch (err) {
      results.push({ name, ok: false, error: err.message });
      console.error(`FAIL: ${name} — ${err.message}`);
    }
  }

  const passed = results.filter((r) => r.ok).length;
  const failed = results.length - passed;
  console.log(`\nTổng kết: ${passed}/${results.length} test PASS, ${failed} FAIL.`);

  if (typeof process !== "undefined" && process.exitCode !== undefined) {
    process.exitCode = failed > 0 ? 1 : 0;
  }
}

runAsyncTests();

export { results };
