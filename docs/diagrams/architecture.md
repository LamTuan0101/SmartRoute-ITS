# Kiến trúc hệ thống SmartRoute-ITS & Interface Contract

> **Người thực hiện:** P1 — Nguyễn Ngọc Lâm Tuấn (Team Leader, ITS, System Integration)
> **Trạng thái:** Khung kiến trúc Sprint 1–2 (các module P2–P6 sẽ triển khai theo contract này)

## 1. Sơ đồ kiến trúc tổng thể

```mermaid
flowchart TD
    U["Người dùng (User)"] --> UI["User Interface<br/>(index.html, css/*, P2)"]
    UI --> APP["Application Controller<br/>(js/app.js, P1)"]
    APP --> MAP["Map Visualization<br/>(js/map.js, SVG, P2)"]
    APP --> GRAPH["Graph Management<br/>(js/graph.js, P3)"]
    APP --> TRAFFIC["Traffic Simulation<br/>(js/traffic.js, P6)"]
    TRAFFIC --> GRAPH
    APP --> SIM["Simulation Controller<br/>(js/simulation.js, P6)"]
    GRAPH --> ENGINE["Routing Engine<br/>(js/algorithms/*, P4 & P5)"]
    ENGINE --> BFS["BFS<br/>(js/algorithms/bfs.js, P4)"]
    ENGINE --> DIJ["Dijkstra<br/>(js/algorithms/dijkstra.js, P4)"]
    ENGINE --> AST["A*<br/>(js/algorithms/astar.js, P5)"]
    ENGINE --> HEUR["Heuristic<br/>(js/algorithms/heuristic.js, P5)"]
    BFS --> CMP["Result Analysis & Comparison<br/>(js/comparison.js, P1)"]
    DIJ --> CMP
    AST --> CMP
    CMP --> MAP
    CMP --> UI
    DATA["Dữ liệu mạng đường<br/>(data/network.js, data/scenarios.js, P3)"] --> GRAPH
    DATA --> TRAFFIC
    DATA --> ENGINE
```

### Luồng dữ liệu chính

```mermaid
sequenceDiagram
    participant User
    participant UI as UI / Map (P2)
    participant App as app.js (P1)
    participant Traffic as TrafficSimulation (P6)
    participant Graph as Graph (P3)
    participant Algo as BFS/Dijkstra/A* (P4/P5)
    participant Cmp as Comparison (P1)

    User->>UI: Chọn start, goal, criterion, algorithm, scenario
    UI->>App: Cập nhật state / gọi runRouting()
    App->>Traffic: Áp dụng kịch bản giao thông (nếu có)
    App->>Graph: Dựng đồ thị từ NODES/ROADS (trạng thái hiện tại)
    App->>Algo: Gọi thuật toán theo criterion
    Algo-->>App: Kết quả { path, cost, distanceKm, timeMin, visitedOrder, steps }
    App->>Cmp: (Tùy chọn) So sánh BFS/Dijkstra/A*
    Cmp-->>App: Mảng kết quả so sánh
    App-->>UI: Cập nhật kết quả, highlight đường đi, bảng & biểu đồ
```

## 2. Phân công module & phụ thuộc

| Module / File | Phụ trách | Export / API chính | Phụ thuộc |
|---|---|---|---|
| `data/network.js` | P3/P4/P5/P6 (đã có PR #1) | `NODES`, `ROADS`, `NETWORK`, `network`, `travelMinutes`, `weightOf`, `buildAdjacencyList`, `buildAdjacencyMatrix`, `euclidKm`, `MAX_SPEED_KMH`, `heuristic` | Không |
| `data/scenarios.js` | P3/P6 | `scenarios` (mảng kịch bản giao thông) | `data/network.js` |
| `js/graph.js` | P3 | `Graph` | `data/network.js` |
| `js/algorithms/bfs.js` | P4 | `bfs(graph, start, target)` | `Graph` / adjacency |
| `js/algorithms/dijkstra.js` | P4 | `dijkstra(graph, start, target, criterion?)` | `Graph` / `data/network.js` |
| `js/algorithms/astar.js` | P5 | `astar(graph, start, target, heuristic?)` | `Graph`, `heuristic.js` |
| `js/algorithms/heuristic.js` | P5 | `zeroHeuristic()`, heuristic Euclid distance/time | `data/network.js` |
| `js/traffic.js` | P6 | `TrafficSimulation` | `data/network.js`, `data/scenarios.js` |
| `js/simulation.js` | P6 | `SimulationController` | Thuật toán / UI callbacks |
| `js/map.js` | P2 | `initializeMap()`, `renderNetwork(network)`, `highlightPath(path)`, `highlightVisited(nodes)`, `updateRoadState(roadId, state)`, `resetMap()` | `data/network.js`, SVG |
| `js/comparison.js` | P1 | `Comparison` (`compare`, `toTableRows`, `toChartData`, `clear`) | Thuật toán P4/P5, `data/network.js` |
| `js/app.js` | P1 | State + `runRouting`, `resetRouting`, `compareAlgorithms`, `applyTrafficScenario`, `updateRoadState`, `getState`, `initApp` | Tất cả module trên |

## 3. Interface contract chi tiết

### 3.1. Định dạng dữ liệu mạng (`data/network.js`)

```js
// Node
{ id: "A", name: "A", x: 0.0, y: 0.0 }

// Road (edge có hướng)
{ id: "R01", from: "A", to: "B", distanceKm: 4, speedKmh: 40, closed: false }

// Kịch bản giao thông (data/scenarios.js) — P3/P6
{
  id: "normal",
  name: "Bình thường",
  description: "Không có sự cố, mọi đường mở với tốc độ gốc",
  roads: { R01: { closed: false, speedKmh: 40 } }, // hoặc mảng thay đổi
  weightMultiplier: 1
}
```

### 3.2. Interface `Graph` (P3)

```js
class Graph {
  constructor(nodes, edges, criterion = "distance"); // hoặc rỗng rồi addNode/addEdge
  addNode(id, data = {});
  addEdge(from, to, weight, meta = {});
  getNeighbors(nodeId); // [{ to, weight, roadId?, ... }]
  getWeight(from, to);
  getNodes(); // [{ id, ... }] hoặc Map/array tùy P3
  getEdges();
  hasNode(id);
  hasEdge(from, to);
  getNodeCount();
  getEdgeCount();
}
```

**Adapter linh hoạt:** `js/app.js` và `js/comparison.js` chấp nhận `Graph` ở nhiều dạng:
- Instance `Graph` có `adjacencyList` (Map hoặc object).
- Object danh sách kề thuần `{ A: [{ to, weight, roadId }] }` (từ `buildAdjacencyList`).
- Mảng cạnh `[{ from, to, distanceKm, speedKmh, closed }]` (từ `ROADS`).

### 3.3. Kết quả thuật toán (P4/P5)

Các thuật toán có thể trả về một trong hai dạng (adapter của P1 chuẩn hóa cả hai):

```js
// Dạng khuyến nghị (đầy đủ)
{
  path: ["A", "C", "E", "F"],      // thứ tự nút từ start đến target
  roads: ["R02", "R07", "R09"],    // (tùy chọn) danh sách mã đường
  cost: 13,                        // tổng trọng số theo criterion
  distanceKm: 12,                  // tổng khoảng cách thực tế (km)
  timeMin: 13,                     // tổng thời gian thực tế (phút)
  visitedOrder: ["A", "C", "B", "E", "F"], // thứ tự duyệt (cho mô phỏng)
  steps: [ /* [{ node, action, ... }] hoặc từng bước mở rộng */ ],
  success: true
}

// Dạng tối giản tương thích stub hiện tại
["A", "C", "E", "F"] // hoặc [] khi chưa có đường đi
```

**Quy tắc chuẩn hóa của P1 (`normalizeRouteResult`):**
- Nếu thuật toán trả `[]` hoặc `null`/`undefined` → coi như chưa có kết quả (`success: false`, `path: []`).
- Nếu trả mảng chuỗi → dùng làm `path`, tự tính `roads`, `distanceKm`, `timeMin`, `cost` theo `criterion`.
- Nếu trả object → điền bổ sung các trường còn thiếu (`roads`, `distanceKm`, `timeMin`, `cost`, `visitedOrder`, `steps`, `success`) từ `ROADS` và `criterion`.
- Không ném lỗi khi module còn stub; ghi chú trạng thái `stub: true` nếu cần.

### 3.4. Interface `TrafficSimulation` (P6)

```js
class TrafficSimulation {
  constructor(scenarios = [], roads = ROADS);
  loadScenarios(scenarios);
  applyScenario(scenarioOrId); // áp dụng thay đổi closed/speedKmh/weightMultiplier
  closeRoad(roadId);
  openRoad(roadId);
  setRoadSpeed(roadId, speedKmh);
  reset(); // về trạng thái gốc của dữ liệu
  getRoadState(roadId);
  getEffectiveWeight(road, criterion);
  getAffectedRoads();
}
```

`js/app.js` dùng adapter: nếu `TrafficSimulation` chưa triển khai (stub), vẫn chạy không lỗi và dùng dữ liệu `ROADS` mặc định.

### 3.5. Interface `SimulationController` (P6)

```js
class SimulationController {
  constructor(options = {}); // { onStep, onComplete, speedMs }
  start(steps); // steps: mảng bước hoặc { visitedOrder, path }
  pause();
  resume();
  reset();
  stepForward();
  setSpeed(ms);
  getState(); // { running, currentStep, totalSteps, speedMs, ... }
}
```

### 3.6. Interface `Map` / UI (P2)

Các hàm `js/map.js` cần cung cấp (P1 gọi qua adapter, có guard nếu chưa có):

```js
initializeMap(); // khởi tạo SVG trong #map
renderNetwork(network); // { nodes, roads } hoặc { nodes, edges }
highlightPath(path, roads?); // path: mảng node id
highlightVisited(nodeIds);
updateRoadState(roadId, state); // { closed?, speedKmh?, congested? }
resetMap();
```

### 3.7. State trong `js/app.js`

```js
{
  nodes: [...],          // từ NODES
  edges: [...],          // từ ROADS (bản sao có thể thay đổi trạng thái)
  startId: "A",
  goalId: "F",
  criterion: "distance", // "distance" | "time"
  algorithm: "dijkstra", // "bfs" | "dijkstra" | "astar"
  scenarioId: null,
  isRunning: false,
  currentStep: 0,
  lastResult: null,      // kết quả đã chuẩn hóa
  comparisonResults: []
}
```

## 4. ID DOM & vùng giao diện dành cho P2

`index.html` (do P1 tạo khung tối thiểu) cung cấp các ID ổn định:

| ID / thuộc tính | Vai trò |
|---|---|
| `#app` | Vùng chứa chính của ứng dụng |
| `#map` | Vùng vẽ bản đồ SVG (P2) |
| `#control-panel` | Panel điều khiển |
| `#start-select` | Chọn điểm xuất phát (A–F) |
| `#goal-select` | Chọn điểm đến (A–F) |
| `#criterion-select` | Chọn tiêu chí (`distance` / `time`) |
| `#algorithm-select` | Chọn thuật toán (`bfs` / `dijkstra` / `astar`) |
| `#scenario-select` | Chọn kịch bản giao thông |
| `#btn-run`, `#btn-pause`, `#btn-reset` | Nút Start / Pause / Reset |
| `#speed-range` | Thanh điều chỉnh tốc độ mô phỏng |
| `#results-body` | Bảng kết quả thuật toán |
| `#comparison-body` | Bảng so sánh BFS/Dijkstra/A* |
| `#chart-canvas` | Canvas biểu đồ Chart.js (dự kiến) |
| `#status-message` | Thông báo trạng thái / lỗi |

P2 có thể thay đổi bố cục/CSS nhưng nên giữ các ID trên để `js/app.js` tiếp tục hoạt động.

## 5. Quy ước tích hợp & xử lý stub

- Mọi module chưa triển khai vẫn được import an toàn; `js/app.js` bọc trong `try/catch` và kiểm tra kiểu dữ liệu trả về.
- `js/p1-fallback.js` cung cấp adapter tích hợp dự phòng của P1 khi P2–P6 còn stub:
  - `fallbackBfs`, `fallbackDijkstra`, `fallbackAstar` (trả đủ `{ path, roads, edgesCount, cost, distanceKm, timeMin, visitedOrder, steps, success }`).
  - `FALLBACK_SCENARIOS` (S0–S4 theo `docs/experiments/experiment-plan.md`).
  - `FallbackSimulationController` (Start / Pause / Resume / Reset / stepForward / setSpeed / getState).
  - `renderFallbackMap` (SVG mạng lưới A–F, R01–R09 + highlight) và `drawComparisonChart` (Canvas 2D).
- Khi module P2–P6 được triển khai thật, `js/app.js` tự động ưu tiên module thật:
  - `Graph`: dùng khi `Graph.prototype.addNode`/`addEdge` tồn tại.
  - Thuật toán `bfs`/`dijkstra`/`astar`: chỉ dùng fallback khi module trả `[]`/`null`.
  - `SimulationController`: dùng khi `SimulationController.prototype.start` tồn tại.
  - `js/map.js`: dùng khi `renderNetwork` tồn tại.
- Thuật toán stub trả `[]` → nếu tắt fallback (`useFallback: false`), `runRouting` trả `{ success: false }` thay vì lỗi.
- Các hàm DOM được guard bằng `typeof document !== "undefined"` để import/chạy test bằng Node.

## 6. Tích hợp Week 3 (`KSBDSVTTTD-13`)

### Luồng mô phỏng & dynamic routing
- Một `state` chung trong `js/app.js` quản lý `startId`, `goalId`, `criterion`, `algorithm`, `scenarioId`, `isRunning`, `currentStep`, `simulationSpeedMs`, `lastResult`, `comparisonResults`.
- Bấm **Bắt đầu** (`#btn-run` → `handleRun()`):
  1. Gọi `runRouting()` theo trạng thái hiện tại, chuẩn hóa kết quả và cập nhật bảng `#results-body`.
  2. Gọi `startSimulation(result.steps)` để phát từng bước qua `SimulationController` / `FallbackSimulationController`.
  3. Mỗi bước phát sự kiện `smartroute:step`, cập nhật `#step-info` và highlight đỉnh/cạnh trên bản đồ.
- **Tạm dừng / Tiếp tục** (`#btn-pause` → `togglePauseSimulation()`): giữ nguyên `currentStep`, không mất bước đang dừng.
- **Tốc độ** (`#speed-range` → `setSimulationSpeed(ms)`): chỉ đổi `state.simulationSpeedMs`, không thay đổi tuyến đường/kết quả.
- **Đặt lại** (`#btn-reset` → `resetRouting()`): dừng mô phỏng, xóa `lastResult`, `comparisonResults`, xóa highlight cũ trên bản đồ và bảng.
- **Thay đổi dữ liệu giữa lượt chạy** (`applyTrafficScenario`, `resetTraffic`, `updateRoadState`):
  1. Gọi `refreshAfterDataChange()`: nếu đang chạy/tạm dừng mô phỏng thì gọi `cancelActiveSimulation()` để hủy lượt cũ và đặt `currentStep = 0`.
  2. Cập nhật lại bản đồ (`renderMapNow()`).
  3. Nếu đã có tuyến trước đó → tự động chạy lại `runRouting()` (dynamic routing) và cập nhật bảng kết quả.
  4. Nếu đã có bảng so sánh → tự động chạy lại `compareAlgorithms()` và vẽ lại biểu đồ.
- Sự kiện `window` phát ra cho UI/P2: `smartroute:route`, `smartroute:comparison`, `smartroute:step`, `smartroute:simulation-complete`.
- Chọn điểm trực tiếp trên SVG: click vào đỉnh `[data-node-id]` để chọn điểm đến; `Alt/Shift + click` (hoặc khi trùng điểm xuất phát) để chọn điểm xuất phát.

### Bảng kiểm tra trạng thái module (01/01/2027)
| Module | Trạng thái trên `main` | Ghi chú tích hợp P1 |
|---|---|---|
| `data/network.js` | Hoàn chỉnh (PR #1) | 6 đỉnh A–F, 9 đường R01–R09 |
| `js/app.js`, `js/comparison.js`, `js/p1-fallback.js`, `index.html`, `css/style.css` | Hoàn chỉnh (PR #2, #3, #4) | Bộ điều khiển, so sánh, UI, mô phỏng, dynamic routing, fallback adapter |
| `js/graph.js`, `js/map.js`, `js/traffic.js`, `js/simulation.js`, `js/algorithms/*.js`, `data/scenarios.js` | Còn stub | P2–P6 triển khai thật theo contract sẽ tự động được `app.js` ưu tiên dùng |

## 7. Ghi chú chốt liên module

- Tọa độ `x, y` trong `data/network.js` hiện là đề xuất (đã đạt ràng buộc `euclidKm <= distanceKm`); P5 cần xác nhận chính thức trước khi P2 dùng làm layout SVG.
- Nếu P6 thêm kịch bản có tốc độ > `MAX_SPEED_KMH` (60 km/h), cần cập nhật lại heuristic thời gian để đảm bảo admissible.
