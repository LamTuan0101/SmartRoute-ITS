// P1 integration fallback & temporary runtime adapters.
// Mục đích: đảm bảo app.js hoạt động đầy đủ (BFS, Dijkstra, A*, kịch bản giao thông,
// mô phỏng từng bước và bản đồ SVG dự phòng) khi các module P2–P6 còn là stub.
// Khi P2–P6 triển khai module thật, app.js tự động ưu tiên module thật theo interface contract
// trong docs/diagrams/architecture.md; file này chỉ đóng vai trò adapter dự phòng của P1.

import { NODES, ROADS, travelMinutes } from "../data/network.js";

/**
 * Kịch bản giao thông dự phòng (khớp docs/experiments/experiment-plan.md S0–S4)
 * khi data/scenarios.js (P3/P6) chưa có dữ liệu.
 */
export const FALLBACK_SCENARIOS = [
  {
    id: "S0",
    name: "S0 — Bình thường",
    description: "Mọi đường mở, giữ tốc độ gốc.",
    roads: [],
    weightMultiplier: 1,
  },
  {
    id: "S1",
    name: "S1 — Đóng đường R04 (B→D)",
    description: "Đóng R04 để kiểm tra dynamic routing và bỏ qua đường đóng.",
    roads: [{ id: "R04", closed: true }],
    weightMultiplier: 1,
  },
  {
    id: "S2",
    name: "S2 — Ùn tắc R02 (A→C, 20 km/h)",
    description: "Giảm tốc độ R02 từ 40 km/h xuống 20 km/h.",
    roads: [{ id: "R02", speedKmh: 20 }],
    weightMultiplier: 1,
  },
  {
    id: "S3",
    name: "S3 — Ùn tắc R07 (30 km/h) + đóng R04",
    description: "Giảm tốc R07 còn 30 km/h và đóng R04.",
    roads: [
      { id: "R07", speedKmh: 30 },
      { id: "R04", closed: true },
    ],
    weightMultiplier: 1,
  },
  {
    id: "S4",
    name: "S4 — Mất kết nối từ A (đóng R01, R02)",
    description: "Đóng cả hai đường ra khỏi A để kiểm tra trường hợp không có đường đi.",
    roads: [
      { id: "R01", closed: true },
      { id: "R02", closed: true },
    ],
    weightMultiplier: 1,
  },
];

function edgeWeightByCriterion(edge, criterion = "distance") {
  if (edge && edge.road) {
    if (criterion === "time") {
      return edge.road.speedKmh > 0 ? travelMinutes(edge.road) : Infinity;
    }
    return Number.isFinite(edge.road.distanceKm) ? edge.road.distanceKm : Infinity;
  }
  return edge && Number.isFinite(edge.weight) ? edge.weight : Infinity;
}

function graphNodeIds(graph) {
  if (!graph) {
    return NODES.map((n) => n.id);
  }
  if (typeof graph.getNodes === "function") {
    const list = graph.getNodes();
    if (Array.isArray(list) && list.length > 0) {
      return list.map((n) => (typeof n === "string" ? n : n && n.id)).filter(Boolean);
    }
  }
  if (Array.isArray(graph.nodes) && graph.nodes.length > 0) {
    return graph.nodes.map((n) => (typeof n === "string" ? n : n && n.id)).filter(Boolean);
  }
  const adj = resolveAdjacency(graph);
  if (adj && Object.keys(adj).length > 0) {
    return Object.keys(adj);
  }
  return NODES.map((n) => n.id);
}

function resolveAdjacency(graph) {
  if (!graph) return null;
  if (graph.adjacencyList) {
    if (graph.adjacencyList instanceof Map) {
      const obj = {};
      for (const [k, v] of graph.adjacencyList.entries()) {
        obj[k] = Array.isArray(v) ? v : [];
      }
      return obj;
    }
    if (typeof graph.adjacencyList === "object") {
      return graph.adjacencyList;
    }
  }
  if (Array.isArray(graph.nodes) && Array.isArray(graph.edges)) {
    return adjacencyFromEdgeList(graph.edges);
  }
  if (Array.isArray(graph.roads)) {
    return adjacencyFromEdgeList(graph.roads);
  }
  if (Array.isArray(graph)) {
    return adjacencyFromEdgeList(graph);
  }
  if (
    typeof graph === "object" &&
    Object.values(graph).every((v) => Array.isArray(v)) &&
    Object.keys(graph).length > 0
  ) {
    return graph;
  }
  return null;
}

function adjacencyFromEdgeList(edges) {
  const adj = {};
  NODES.forEach((n) => {
    adj[n.id] = [];
  });
  (edges || []).forEach((r) => {
    if (!r || r.closed) return;
    if (!adj[r.from]) adj[r.from] = [];
    adj[r.from].push({
      to: r.to,
      roadId: r.id,
      weight: travelMinutes(r),
      road: r,
    });
  });
  return adj;
}

function normalizeNeighborList(graph, nodeId) {
  if (graph && typeof graph.getNeighbors === "function") {
    try {
      const list = graph.getNeighbors(nodeId);
      if (Array.isArray(list)) {
        return list.map((e) => ({
          to: e.to ?? e.node ?? e.id,
          roadId: e.roadId ?? e.road?.id ?? null,
          weight: e.weight,
          road: e.road || null,
        }));
      }
    } catch {
      /* fall through */
    }
  }
  const adj = resolveAdjacency(graph);
  if (adj && Array.isArray(adj[nodeId])) {
    return adj[nodeId].map((e) => ({
      to: e.to ?? e.node ?? e.id,
      roadId: e.roadId ?? e.road?.id ?? null,
      weight: e.weight,
      road: e.road || null,
    }));
  }
  return [];
}

function resolveEdgeMeta(edge, criterion, edgesFallback) {
  let road = edge.road || null;
  if (!road && edge.roadId) {
    road = (edgesFallback || ROADS).find((r) => r && r.id === edge.roadId) || null;
  }
  if (!road && edgesFallback) {
    road =
      edgesFallback.find((r) => r && r.from === edge.from && r.to === edge.to && !r.closed) ||
      edgesFallback.find((r) => r && r.from === edge.from && r.to === edge.to) ||
      null;
  }
  const weight =
    road != null
      ? edgeWeightByCriterion({ road }, criterion)
      : Number.isFinite(edge.weight)
        ? edge.weight
        : Infinity;
  return {
    roadId: edge.roadId || road?.id || null,
    road,
    weight,
  };
}

function buildRouteOutput({
  algorithm,
  path,
  visitedOrder,
  edgeByTarget,
  criterion,
  edgesFallback,
  steps,
  success,
  message = "",
}) {
  const roadIds = [];
  let distanceKm = 0;
  let timeMin = 0;
  let cost = 0;

  if (success && path.length > 0) {
    if (path.length === 1) {
      // start === target
    } else {
      for (let i = 0; i < path.length - 1; i += 1) {
        const from = path[i];
        const to = path[i + 1];
        const parentInfo = edgeByTarget[to] || {};
        const road =
          (parentInfo.roadId && (edgesFallback || ROADS).find((r) => r && r.id === parentInfo.roadId)) ||
          (edgesFallback || ROADS).find((r) => r && r.from === from && r.to === to && !r.closed) ||
          (edgesFallback || ROADS).find((r) => r && r.from === from && r.to === to) ||
          null;
        if (road) {
          roadIds.push(road.id);
          distanceKm += Number.isFinite(road.distanceKm) ? road.distanceKm : 0;
          const tm = road.speedKmh > 0 ? travelMinutes(road) : Infinity;
          timeMin += tm;
          cost += criterion === "time" ? tm : road.distanceKm;
        }
      }
    }
  } else {
    distanceKm = Infinity;
    timeMin = Infinity;
    cost = Infinity;
  }

  return {
    algorithm,
    path: success ? path.slice() : [],
    roads: success ? roadIds : [],
    edgesCount: success ? Math.max(0, path.length - 1) : 0,
    cost: success ? cost : Infinity,
    distanceKm: success ? distanceKm : Infinity,
    timeMin: success ? timeMin : Infinity,
    visitedOrder: visitedOrder.slice(),
    visitedCount: visitedOrder.length,
    steps: steps || [],
    success: Boolean(success),
    isStub: false,
    fallback: true,
    message: success ? message : message || "Không tìm thấy đường đi.",
  };
}

/**
 * BFS dự phòng: chỉ tối ưu số cạnh, duyệt theo thứ tự cạnh R01–R09.
 */
export function fallbackBfs(graph, start, target, options = {}) {
  const criterion = options.criterion || "distance";
  const edgesFallback = options.edges || ROADS;
  const nodeIds = graphNodeIds(graph);
  const nodeSet = new Set(nodeIds);

  if (!start || !target || !nodeSet.has(start) || !nodeSet.has(target)) {
    return buildRouteOutput({
      algorithm: "bfs",
      path: [],
      visitedOrder: [],
      edgeByTarget: {},
      criterion,
      edgesFallback,
      steps: [],
      success: false,
      message: !start || !target ? "Thiếu điểm xuất phát hoặc điểm đến." : "Đỉnh không tồn tại trong đồ thị.",
    });
  }

  if (start === target) {
    const steps = [
      {
        index: 0,
        action: "start",
        node: start,
        queue: [start],
        visited: [start],
        path: [start],
        message: `Bắt đầu tại ${start} (trùng điểm đến).`,
      },
    ];
    return buildRouteOutput({
      algorithm: "bfs",
      path: [start],
      visitedOrder: [start],
      edgeByTarget: {},
      criterion,
      edgesFallback,
      steps,
      success: true,
      message: "Điểm xuất phát trùng điểm đến.",
    });
  }

  const queue = [start];
  const headIndex = { [start]: 0 };
  const visited = new Set([start]);
  const visitedOrder = [start];
  const parent = {};
  const edgeByTarget = {};
  const steps = [];
  let stepCounter = 0;

  steps.push({
    index: stepCounter++,
    action: "start",
    node: start,
    queue: queue.slice(),
    visited: visitedOrder.slice(),
    path: [start],
    message: `BFS bắt đầu tại ${start}.`,
  });

  let found = false;
  while (queue.length > 0) {
    const current = queue.shift();
    steps.push({
      index: stepCounter++,
      action: "visit",
      node: current,
      queue: queue.slice(),
      visited: visitedOrder.slice(),
      message: `Xét đỉnh ${current} (hàng đợi còn ${queue.length}).`,
    });

    if (current === target) {
      found = true;
      break;
    }

    const neighbors = normalizeNeighborList(graph, current);
    for (const edge of neighbors) {
      if (!edge.to || visited.has(edge.to)) continue;
      const meta = resolveEdgeMeta({ ...edge, from: current }, "distance", edgesFallback);
      visited.add(edge.to);
      visitedOrder.push(edge.to);
      parent[edge.to] = current;
      edgeByTarget[edge.to] = { from: current, to: edge.to, roadId: meta.roadId, road: meta.road };
      queue.push(edge.to);

      steps.push({
        index: stepCounter++,
        action: "relax",
        from: current,
        to: edge.to,
        roadId: meta.roadId,
        node: edge.to,
        queue: queue.slice(),
        visited: visitedOrder.slice(),
        path: reconstructPath(parent, start, edge.to),
        message: `Từ ${current} thăm mới ${edge.to}${meta.roadId ? ` qua ${meta.roadId}` : ""}.`,
      });
    }
    void headIndex;
  }

  if (!found) {
    return buildRouteOutput({
      algorithm: "bfs",
      path: [],
      visitedOrder,
      edgeByTarget,
      criterion,
      edgesFallback,
      steps,
      success: false,
      message: `Không tìm thấy đường đi từ ${start} đến ${target}.`,
    });
  }

  const path = reconstructPath(parent, start, target);
  steps.push({
    index: stepCounter++,
    action: "found",
    node: target,
    path: path.slice(),
    visited: visitedOrder.slice(),
    queue: queue.slice(),
    message: `BFS tìm thấy tuyến: ${path.join(" → ")} (${path.length - 1} cạnh).`,
  });

  return buildRouteOutput({
    algorithm: "bfs",
    path,
    visitedOrder,
    edgeByTarget,
    criterion,
    edgesFallback,
    steps,
    success: true,
    message: "BFS chỉ tối ưu số cạnh (không tối ưu trọng số km/phút).",
  });
}

function reconstructPath(parent, start, target) {
  const path = [target];
  let cur = target;
  let guard = 0;
  while (cur !== start && parent[cur] !== undefined && guard < 10000) {
    cur = parent[cur];
    path.unshift(cur);
    guard += 1;
  }
  return path;
}

/**
 * Dijkstra dự phòng: tối ưu theo trọng số "distance" (km) hoặc "time" (phút).
 */
export function fallbackDijkstra(graph, start, target, criterion = "distance", options = {}) {
  const crit = criterion === "time" ? "time" : "distance";
  const edgesFallback = options.edges || ROADS;
  const nodeIds = graphNodeIds(graph);
  const nodeSet = new Set(nodeIds);

  if (!start || !target || !nodeSet.has(start) || !nodeSet.has(target)) {
    return buildRouteOutput({
      algorithm: "dijkstra",
      path: [],
      visitedOrder: [],
      edgeByTarget: {},
      criterion: crit,
      edgesFallback,
      steps: [],
      success: false,
      message: !start || !target ? "Thiếu điểm xuất phát hoặc điểm đến." : "Đỉnh không tồn tại trong đồ thị.",
    });
  }

  if (start === target) {
    return buildRouteOutput({
      algorithm: "dijkstra",
      path: [start],
      visitedOrder: [start],
      edgeByTarget: {},
      criterion: crit,
      edgesFallback,
      steps: [
        {
          index: 0,
          action: "start",
          node: start,
          visited: [start],
          path: [start],
          message: `Bắt đầu tại ${start} (trùng điểm đến).`,
        },
      ],
      success: true,
      message: "Điểm xuất phát trùng điểm đến.",
    });
  }

  const dist = {};
  const parent = {};
  const edgeByTarget = {};
  const settled = new Set();
  const visitedOrder = [];
  const steps = [];
  let stepCounter = 0;

  nodeIds.forEach((id) => {
    dist[id] = Infinity;
  });
  dist[start] = 0;

  steps.push({
    index: stepCounter++,
    action: "start",
    node: start,
    visited: [],
    path: [start],
    message: `Dijkstra (${crit === "time" ? "thời gian" : "khoảng cách"}) bắt đầu tại ${start}.`,
  });

  let found = false;
  while (true) {
    let current = null;
    let best = Infinity;
    for (const id of nodeIds) {
      if (!settled.has(id) && dist[id] < best) {
        best = dist[id];
        current = id;
      }
    }
    if (current === null) break;

    settled.add(current);
    visitedOrder.push(current);

    steps.push({
      index: stepCounter++,
      action: "visit",
      node: current,
      visited: visitedOrder.slice(),
      path: reconstructPath(parent, start, current),
      message: `Chốt đỉnh ${current} với chi phí ${Number(best.toFixed(2))} ${crit === "time" ? "phút" : "km"}.`,
    });

    if (current === target) {
      found = true;
      break;
    }

    const neighbors = normalizeNeighborList(graph, current);
    for (const edge of neighbors) {
      const to = edge.to;
      if (!to || settled.has(to)) continue;
      const meta = resolveEdgeMeta({ ...edge, from: current }, crit, edgesFallback);
      if (!Number.isFinite(meta.weight)) continue;
      const alt = dist[current] + meta.weight;
      if (alt < dist[to] - 1e-12) {
        dist[to] = alt;
        parent[to] = current;
        edgeByTarget[to] = { from: current, to, roadId: meta.roadId, road: meta.road };
        steps.push({
          index: stepCounter++,
          action: "relax",
          from: current,
          to,
          roadId: meta.roadId,
          node: to,
          visited: visitedOrder.slice(),
          path: reconstructPath(parent, start, to),
          message: `Cập nhật ${to} = ${Number(alt.toFixed(2))} ${crit === "time" ? "phút" : "km"} qua ${current}${meta.roadId ? ` (${meta.roadId})` : ""}.`,
        });
      }
    }
  }

  if (!found) {
    return buildRouteOutput({
      algorithm: "dijkstra",
      path: [],
      visitedOrder,
      edgeByTarget,
      criterion: crit,
      edgesFallback,
      steps,
      success: false,
      message: `Không tìm thấy đường đi từ ${start} đến ${target}.`,
    });
  }

  const path = reconstructPath(parent, start, target);
  steps.push({
    index: stepCounter++,
    action: "found",
    node: target,
    path: path.slice(),
    visited: visitedOrder.slice(),
    message: `Dijkstra tìm thấy tuyến tối ưu: ${path.join(" → ")}.`,
  });

  return buildRouteOutput({
    algorithm: "dijkstra",
    path,
    visitedOrder,
    edgeByTarget,
    criterion: crit,
    edgesFallback,
    steps,
    success: true,
  });
}

/**
 * A* dự phòng: f(n) = g(n) + h(n) với heuristic truyền vào (mặc định 0).
 */
export function fallbackAstar(graph, start, target, heuristicFn = () => 0, criterion = "distance", options = {}) {
  const crit = criterion === "time" ? "time" : "distance";
  const edgesFallback = options.edges || ROADS;
  const nodeIds = graphNodeIds(graph);
  const nodeSet = new Set(nodeIds);
  const safeHeuristic = (node, goal) => {
    try {
      const val = Number(heuristicFn(node, goal));
      return Number.isFinite(val) && val >= 0 ? val : 0;
    } catch {
      return 0;
    }
  };

  if (!start || !target || !nodeSet.has(start) || !nodeSet.has(target)) {
    return buildRouteOutput({
      algorithm: "astar",
      path: [],
      visitedOrder: [],
      edgeByTarget: {},
      criterion: crit,
      edgesFallback,
      steps: [],
      success: false,
      message: !start || !target ? "Thiếu điểm xuất phát hoặc điểm đến." : "Đỉnh không tồn tại trong đồ thị.",
    });
  }

  if (start === target) {
    return buildRouteOutput({
      algorithm: "astar",
      path: [start],
      visitedOrder: [start],
      edgeByTarget: {},
      criterion: crit,
      edgesFallback,
      steps: [
        {
          index: 0,
          action: "start",
          node: start,
          visited: [start],
          path: [start],
          message: `Bắt đầu tại ${start} (trùng điểm đến).`,
        },
      ],
      success: true,
      message: "Điểm xuất phát trùng điểm đến.",
    });
  }

  const gScore = {};
  const fScore = {};
  const parent = {};
  const edgeByTarget = {};
  const openSet = new Set();
  const closed = new Set();
  const visitedOrder = [];
  const steps = [];
  let stepCounter = 0;

  nodeIds.forEach((id) => {
    gScore[id] = Infinity;
    fScore[id] = Infinity;
  });
  gScore[start] = 0;
  fScore[start] = safeHeuristic(start, target);
  openSet.add(start);

  steps.push({
    index: stepCounter++,
    action: "start",
    node: start,
    visited: [],
    path: [start],
    message: `A* (${crit === "time" ? "thời gian" : "khoảng cách"}) bắt đầu tại ${start}, h=${Number(fScore[start].toFixed(2))}.`,
  });

  let found = false;
  while (openSet.size > 0) {
    let current = null;
    let bestF = Infinity;
    let bestG = Infinity;
    for (const id of nodeIds) {
      if (!openSet.has(id)) continue;
      if (
        fScore[id] < bestF - 1e-12 ||
        (Math.abs(fScore[id] - bestF) <= 1e-12 && gScore[id] < bestG)
      ) {
        bestF = fScore[id];
        bestG = gScore[id];
        current = id;
      }
    }
    if (current === null) break;

    openSet.delete(current);
    closed.add(current);
    visitedOrder.push(current);

    steps.push({
      index: stepCounter++,
      action: "visit",
      node: current,
      visited: visitedOrder.slice(),
      path: reconstructPath(parent, start, current),
      message: `Mở rộng ${current}: g=${Number(gScore[current].toFixed(2))}, f=${Number(fScore[current].toFixed(2))}.`,
    });

    if (current === target) {
      found = true;
      break;
    }

    const neighbors = normalizeNeighborList(graph, current);
    for (const edge of neighbors) {
      const to = edge.to;
      if (!to || closed.has(to)) continue;
      const meta = resolveEdgeMeta({ ...edge, from: current }, crit, edgesFallback);
      if (!Number.isFinite(meta.weight)) continue;
      const tentativeG = gScore[current] + meta.weight;
      if (tentativeG < gScore[to] - 1e-12) {
        parent[to] = current;
        edgeByTarget[to] = { from: current, to, roadId: meta.roadId, road: meta.road };
        gScore[to] = tentativeG;
        fScore[to] = tentativeG + safeHeuristic(to, target);
        openSet.add(to);
        steps.push({
          index: stepCounter++,
          action: "relax",
          from: current,
          to,
          roadId: meta.roadId,
          node: to,
          visited: visitedOrder.slice(),
          path: reconstructPath(parent, start, to),
          message: `Cập nhật ${to}: g=${Number(gScore[to].toFixed(2))}, f=${Number(fScore[to].toFixed(2))} qua ${current}${meta.roadId ? ` (${meta.roadId})` : ""}.`,
        });
      }
    }
  }

  if (!found) {
    return buildRouteOutput({
      algorithm: "astar",
      path: [],
      visitedOrder,
      edgeByTarget,
      criterion: crit,
      edgesFallback,
      steps,
      success: false,
      message: `Không tìm thấy đường đi từ ${start} đến ${target}.`,
    });
  }

  const path = reconstructPath(parent, start, target);
  steps.push({
    index: stepCounter++,
    action: "found",
    node: target,
    path: path.slice(),
    visited: visitedOrder.slice(),
    message: `A* tìm thấy tuyến tối ưu: ${path.join(" → ")}.`,
  });

  return buildRouteOutput({
    algorithm: "astar",
    path,
    visitedOrder,
    edgeByTarget,
    criterion: crit,
    edgesFallback,
    steps,
    success: true,
  });
}

/**
 * Bộ điều khiển mô phỏng dự phòng khi SimulationController (P6) còn stub.
 * Hỗ trợ start, pause, resume, reset, stepForward, setSpeed, getState.
 */
export class FallbackSimulationController {
  constructor(options = {}) {
    this.onStep = typeof options.onStep === "function" ? options.onStep : null;
    this.onComplete = typeof options.onComplete === "function" ? options.onComplete : null;
    this.speedMs =
      Number.isFinite(Number(options.speedMs)) && Number(options.speedMs) >= 50
        ? Number(options.speedMs)
        : 600;
    this.steps = [];
    this.currentIndex = -1;
    this.running = false;
    this.paused = false;
    this.timerId = null;
  }

  _clearTimer() {
    if (this.timerId !== null) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  _normalizeSteps(input) {
    if (!input) return [];
    if (Array.isArray(input)) {
      if (input.length === 0) return [];
      return input.map((item, idx) =>
        typeof item === "string"
          ? { index: idx, action: "visit", node: item, message: `Bước ${idx + 1}: đỉnh ${item}` }
          : { index: idx, ...item },
      );
    }
    if (Array.isArray(input.steps) && input.steps.length > 0) {
      return input.steps.map((item, idx) => ({ index: idx, ...item }));
    }
    if (Array.isArray(input.visitedOrder) && input.visitedOrder.length > 0) {
      return input.visitedOrder.map((node, idx) => ({
        index: idx,
        action: "visit",
        node,
        visited: input.visitedOrder.slice(0, idx + 1),
        path: input.path || [],
        message: `Bước ${idx + 1}: duyệt đỉnh ${node}`,
      }));
    }
    return [];
  }

  _scheduleNext() {
    this._clearTimer();
    if (!this.running || this.paused) return;
    this.timerId = setTimeout(() => {
      this.timerId = null;
      if (!this.running || this.paused) return;
      this._advance();
    }, this.speedMs);
  }

  _advance() {
    if (this.currentIndex + 1 >= this.steps.length) {
      this.running = false;
      this.paused = false;
      this._clearTimer();
      if (typeof this.onComplete === "function") {
        this.onComplete({ currentStep: this.currentIndex + 1, totalSteps: this.steps.length });
      }
      return;
    }
    this.currentIndex += 1;
    const step = this.steps[this.currentIndex];
    if (typeof this.onStep === "function") {
      this.onStep(step, this.currentIndex);
    }
    if (this.currentIndex + 1 < this.steps.length) {
      this._scheduleNext();
    } else {
      this.running = false;
      this.paused = false;
      this._clearTimer();
      if (typeof this.onComplete === "function") {
        this.onComplete({ currentStep: this.currentIndex + 1, totalSteps: this.steps.length });
      }
    }
  }

  start(steps) {
    this._clearTimer();
    this.steps = this._normalizeSteps(steps);
    this.currentIndex = -1;
    if (this.steps.length === 0) {
      this.running = false;
      this.paused = false;
      return false;
    }
    this.running = true;
    this.paused = false;
    this._advance();
    return true;
  }

  pause() {
    if (!this.running && !this.paused) return false;
    this.running = false;
    this.paused = true;
    this._clearTimer();
    return true;
  }

  resume() {
    if (!this.paused) return false;
    if (this.currentIndex + 1 >= this.steps.length) {
      this.paused = false;
      return false;
    }
    this.running = true;
    this.paused = false;
    this._scheduleNext();
    return true;
  }

  reset() {
    this._clearTimer();
    this.steps = [];
    this.currentIndex = -1;
    this.running = false;
    this.paused = false;
    return true;
  }

  stepForward() {
    if (this.steps.length === 0) return null;
    this._clearTimer();
    this.running = false;
    this.paused = true;
    if (this.currentIndex + 1 >= this.steps.length) return null;
    this.currentIndex += 1;
    const step = this.steps[this.currentIndex];
    if (typeof this.onStep === "function") {
      this.onStep(step, this.currentIndex);
    }
    return step;
  }

  setSpeed(ms) {
    const numeric = Number(ms);
    if (Number.isFinite(numeric) && numeric >= 50) {
      this.speedMs = numeric;
    }
    if (this.running && !this.paused) {
      this._scheduleNext();
    }
    return this.speedMs;
  }

  getState() {
    return {
      running: this.running,
      paused: this.paused,
      currentStep: this.currentIndex + 1,
      currentIndex: this.currentIndex,
      totalSteps: this.steps.length,
      speedMs: this.speedMs,
    };
  }
}

/**
 * Vẽ bản đồ SVG dự phòng khi js/map.js (P2) còn stub.
 * Trả về object element hoặc null nếu không có DOM.
 */
export function renderFallbackMap(container, networkData, options = {}) {
  if (!container || typeof document === "undefined") return null;
  const nodes = (networkData && (networkData.nodes || NODES)) || NODES;
  const roads = (networkData && (networkData.roads || networkData.edges || ROADS)) || ROADS;
  const state = options.state || {};
  const visitedSet = new Set(options.visited || []);
  const pathNodes = options.path || [];
  const pathNodeSet = new Set(pathNodes);
  const pathRoadSet = new Set(options.pathRoads || []);
  const activeNode = options.activeNode || null;
  const activeRoadId = options.activeRoadId || null;

  const W = 760;
  const H = 430;
  const padX = 72;
  const padY = 64;
  const xs = nodes.map((n) => Number(n.x) || 0);
  const ys = nodes.map((n) => Number(n.y) || 0);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const spanX = Math.max(maxX - minX, 1);
  const spanY = Math.max(maxY - minY, 1);
  const scale = Math.min((W - padX * 2) / spanX, (H - padY * 2) / spanY);
  const offsetX = (W - spanX * scale) / 2;
  const offsetY = (H - spanY * scale) / 2;

  const toSvg = (n) => {
    const sx = offsetX + (n.x - minX) * scale;
    const sy = H - (offsetY + (n.y - minY) * scale);
    return [Math.round(sx * 10) / 10, Math.round(sy * 10) / 10];
  };
  const posMap = {};
  nodes.forEach((n) => {
    posMap[n.id] = toSvg(n);
  });

  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("class", "map-svg");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "Bản đồ mạng lưới giao thông SmartRoute-ITS");

  const defs = document.createElementNS(svgNS, "defs");
  const markerDefs = [
    { id: "arrow-default", fill: "#64748b" },
    { id: "arrow-path", fill: "#16a34a" },
    { id: "arrow-closed", fill: "#dc2626" },
    { id: "arrow-congested", fill: "#d97706" },
  ];
  markerDefs.forEach(({ id, fill }) => {
    const marker = document.createElementNS(svgNS, "marker");
    marker.setAttribute("id", id);
    marker.setAttribute("viewBox", "0 0 10 10");
    marker.setAttribute("refX", "9");
    marker.setAttribute("refY", "5");
    marker.setAttribute("markerWidth", "7");
    marker.setAttribute("markerHeight", "7");
    marker.setAttribute("orient", "auto-start-reverse");
    const arrow = document.createElementNS(svgNS, "path");
    arrow.setAttribute("d", "M 0 1 L 10 5 L 0 9 z");
    arrow.setAttribute("fill", fill);
    marker.appendChild(arrow);
    defs.appendChild(marker);
  });
  svg.appendChild(defs);

  // Nền lưới nhẹ
  const bg = document.createElementNS(svgNS, "rect");
  bg.setAttribute("x", "0");
  bg.setAttribute("y", "0");
  bg.setAttribute("width", String(W));
  bg.setAttribute("height", String(H));
  bg.setAttribute("rx", "14");
  bg.setAttribute("class", "map-bg");
  svg.appendChild(bg);

  const edgeLayer = document.createElementNS(svgNS, "g");
  edgeLayer.setAttribute("class", "map-edges");

  roads.forEach((road) => {
    const p1 = posMap[road.from];
    const p2 = posMap[road.to];
    if (!p1 || !p2) return;
    const [x1, y1] = p1;
    const [x2, y2] = p2;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const nodeRadius = 24;
    const rx1 = x1 + ux * nodeRadius;
    const ry1 = y1 + uy * nodeRadius;
    const rx2 = x2 - ux * (nodeRadius + 6);
    const ry2 = y2 - uy * (nodeRadius + 6);

    const isPath = pathRoadSet.has(road.id);
    const isActive = activeRoadId === road.id;
    const isClosed = Boolean(road.closed);
    const isCongested = !isClosed && Number(road.speedKmh) < 35;

    const line = document.createElementNS(svgNS, "line");
    line.setAttribute("x1", String(rx1));
    line.setAttribute("y1", String(ry1));
    line.setAttribute("x2", String(rx2));
    line.setAttribute("y2", String(ry2));
    const classes = ["road-edge"];
    if (isClosed) classes.push("road-edge--closed");
    else if (isCongested) classes.push("road-edge--congested");
    if (isPath) classes.push("road-edge--path");
    if (isActive) classes.push("road-edge--active");
    line.setAttribute("class", classes.join(" "));
    line.dataset.roadId = road.id;
    line.dataset.from = road.from;
    line.dataset.to = road.to;
    const markerUrl = isActive
      ? "url(#arrow-path)"
      : isClosed
        ? "url(#arrow-closed)"
        : isCongested
          ? "url(#arrow-congested)"
          : isPath
            ? "url(#arrow-path)"
            : "url(#arrow-default)";
    line.setAttribute("marker-end", markerUrl);
    edgeLayer.appendChild(line);

    // Nhãn trọng số ở giữa cạnh
    const mx = (rx1 + rx2) / 2;
    const my = (ry1 + ry2) / 2;
    const nx = -uy * 13;
    const ny = ux * 13;
    const mins = road.speedKmh > 0 ? travelMinutes(road) : Infinity;
    const labelText = isClosed
      ? `${road.id} · ĐÓNG`
      : `${road.id} · ${road.distanceKm}km · ${mins.toFixed(1)}p`;

    const labelGroup = document.createElementNS(svgNS, "g");
    labelGroup.setAttribute("class", `road-label-group${isPath ? " road-label-group--path" : ""}${isClosed ? " road-label-group--closed" : ""}`);
    const widthEst = Math.max(60, labelText.length * 6.4);
    const rect = document.createElementNS(svgNS, "rect");
    rect.setAttribute("x", String(mx + nx - widthEst / 2));
    rect.setAttribute("y", String(my + ny - 10));
    rect.setAttribute("width", String(widthEst));
    rect.setAttribute("height", "19");
    rect.setAttribute("rx", "5");
    rect.setAttribute("class", "road-label-bg");
    const text = document.createElementNS(svgNS, "text");
    text.setAttribute("x", String(mx + nx));
    text.setAttribute("y", String(my + ny + 3.5));
    text.setAttribute("text-anchor", "middle");
    text.setAttribute("class", "road-label-text");
    text.textContent = labelText;
    labelGroup.appendChild(rect);
    labelGroup.appendChild(text);
    edgeLayer.appendChild(labelGroup);
  });
  svg.appendChild(edgeLayer);

  const nodeLayer = document.createElementNS(svgNS, "g");
  nodeLayer.setAttribute("class", "map-nodes");
  nodes.forEach((node) => {
    const [cx, cy] = posMap[node.id] || [0, 0];
    const classes = ["map-node"];
    if (node.id === state.startId) classes.push("map-node--start");
    if (node.id === state.goalId) classes.push("map-node--goal");
    if (visitedSet.has(node.id)) classes.push("map-node--visited");
    if (pathNodeSet.has(node.id)) classes.push("map-node--path");
    if (activeNode === node.id) classes.push("map-node--active");

    const circle = document.createElementNS(svgNS, "circle");
    circle.setAttribute("cx", String(cx));
    circle.setAttribute("cy", String(cy));
    circle.setAttribute("r", "22");
    circle.setAttribute("class", classes.join(" "));
    circle.dataset.nodeId = node.id;
    circle.setAttribute("tabindex", "0");
    circle.setAttribute("role", "button");
    circle.setAttribute("aria-label", `Đỉnh ${node.id}`);

    const text = document.createElementNS(svgNS, "text");
    text.setAttribute("x", String(cx));
    text.setAttribute("y", String(cy + 5));
    text.setAttribute("text-anchor", "middle");
    text.setAttribute("class", "map-node-label");
    text.textContent = node.id;
    text.dataset.nodeId = node.id;

    nodeLayer.appendChild(circle);
    nodeLayer.appendChild(text);
  });
  svg.appendChild(nodeLayer);

  container.innerHTML = "";
  container.appendChild(svg);
  return svg;
}

/**
 * Vẽ biểu đồ so sánh đơn giản trên Canvas 2D từ dữ liệu toChartData() của Comparison.
 */
export function drawComparisonChart(canvas, chartData, metric = "distanceKm") {
  if (!canvas || typeof canvas.getContext !== "function" || !chartData) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const labels = chartData.labels || [];
  const dataset = chartData.datasets || {};
  const values = dataset[metric] || dataset.distanceKm || dataset.visitedCount || dataset.elapsedMs || [];
  const chartMeta = (chartData.charts || []).find((c) => c.id === metric);
  const title = chartMeta ? chartMeta.label : metric;

  const dpr = typeof window !== "undefined" && window.devicePixelRatio ? window.devicePixelRatio : 1;
  const cssWidth = canvas.clientWidth || canvas.width || 480;
  const cssHeight = canvas.clientHeight || canvas.height || 240;
  canvas.width = Math.round(cssWidth * dpr);
  canvas.height = Math.round(cssHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  ctx.clearRect(0, 0, cssWidth, cssHeight);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, cssWidth, cssHeight);

  ctx.fillStyle = "#0f172a";
  ctx.font = "600 13px system-ui, -apple-system, Segoe UI, Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(title, 14, 22);

  if (labels.length === 0 || values.length === 0) {
    ctx.fillStyle = "#64748b";
    ctx.font = "12px system-ui, sans-serif";
    ctx.fillText("Chưa có dữ liệu biểu đồ. Hãy bấm So sánh thuật toán.", 14, 48);
    return;
  }

  const left = 52;
  const right = 20;
  const top = 42;
  const bottom = 42;
  const plotW = Math.max(40, cssWidth - left - right);
  const plotH = Math.max(40, cssHeight - top - bottom);
  const maxVal = Math.max(...values.map((v) => Number(v) || 0), 1);
  const colors = ["#2563eb", "#059669", "#d97706", "#7c3aed"];

  // Trục Y & đường lưới
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 1;
  ctx.fillStyle = "#64748b";
  ctx.font = "11px system-ui, sans-serif";
  ctx.textAlign = "right";
  for (let i = 0; i <= 4; i += 1) {
    const y = top + plotH - (plotH * i) / 4;
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(left + plotW, y);
    ctx.stroke();
    ctx.fillText(String(Number(((maxVal * i) / 4).toFixed(1))), left - 6, y + 4);
  }

  // Cột
  const slotW = plotW / labels.length;
  const barW = Math.min(58, slotW * 0.55);
  labels.forEach((label, i) => {
    const val = Number(values[i]) || 0;
    const barH = (val / maxVal) * plotH;
    const x = left + slotW * i + (slotW - barW) / 2;
    const y = top + plotH - barH;

    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    const radius = Math.min(6, barW / 2, barH / 2);
    if (typeof ctx.roundRect === "function") {
      ctx.roundRect(x, y, barW, barH, [radius, radius, 0, 0]);
      ctx.fill();
    } else {
      ctx.fillRect(x, y, barW, barH);
    }

    ctx.fillStyle = "#0f172a";
    ctx.font = "600 11px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(String(val), x + barW / 2, Math.max(top + 12, y - 6));

    ctx.fillStyle = "#475569";
    ctx.font = "11px system-ui, sans-serif";
    const shortLabel = String(label).replace(/\s*\(.*\)$/, "");
    ctx.fillText(shortLabel, x + barW / 2, top + plotH + 18);
  });
}
