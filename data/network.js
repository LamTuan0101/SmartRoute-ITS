// Đỉnh (Node). x, y là toạ độ trên mặt phẳng, đơn vị km (ĐỀ XUẤT, cần chốt với P5).
// Ràng buộc: khoảng cách thẳng giữa hai đầu mút của mỗi Road <= distanceKm của Road đó,
// nhờ vậy heuristic Euclid không bao giờ lớn hơn chi phí thật (admissible).
export const NODES = [
  { id: "A", name: "A", x: 0.0, y: 0.0 },
  { id: "B", name: "B", x: 2.6, y: 0.2 },
  { id: "C", name: "C", x: 1.8, y: 0.8 },
  { id: "D", name: "D", x: 7.0, y: -0.5 },
  { id: "E", name: "E", x: 6.0, y: 2.6 },
  { id: "F", name: "F", x: 8.0, y: 0.8 },
];

// Cạnh (Road), theo thứ tự mã đường R01..R09.
export const ROADS = [
  { id: "R01", from: "A", to: "B", distanceKm: 4, speedKmh: 40, closed: false },
  { id: "R02", from: "A", to: "C", distanceKm: 2, speedKmh: 40, closed: false },
  { id: "R03", from: "C", to: "B", distanceKm: 1, speedKmh: 30, closed: false },
  { id: "R04", from: "B", to: "D", distanceKm: 5, speedKmh: 50, closed: false },
  { id: "R05", from: "B", to: "E", distanceKm: 6, speedKmh: 40, closed: false },
  { id: "R06", from: "C", to: "D", distanceKm: 8, speedKmh: 40, closed: false },
  { id: "R07", from: "C", to: "E", distanceKm: 7, speedKmh: 60, closed: false },
  { id: "R08", from: "D", to: "F", distanceKm: 2, speedKmh: 40, closed: false },
  { id: "R09", from: "E", to: "F", distanceKm: 3, speedKmh: 60, closed: false },
];

// Thời gian đi hết một đường, đơn vị phút
export function travelMinutes(road) {
  return (60 * road.distanceKm) / road.speedKmh;
}

// Trọng số của một đường theo tiêu chí: "distance" (km) hoặc "time" (phút).
export function weightOf(road, criterion) {
  return criterion === "time" ? travelMinutes(road) : road.distanceKm;
}

// Danh sách kề: { A: [{ to, roadId, weight }], ... }. Bỏ qua đường đóng.
export function buildAdjacencyList(criterion) {
  const list = {};
  NODES.forEach((n) => (list[n.id] = []));
  ROADS.forEach((r) => {
    if (r.closed) return;
    list[r.from].push({ to: r.to, roadId: r.id, weight: weightOf(r, criterion) });
  });
  return list;
}

// Ma trận kề: matrix[i][j] = trọng số cạnh i -> j, Infinity nếu không có cạnh.
export function buildAdjacencyMatrix(criterion) {
  const index = {};
  NODES.forEach((n, i) => (index[n.id] = i));
  const n = NODES.length;
  const matrix = Array.from({ length: n }, () => Array(n).fill(Infinity));
  ROADS.forEach((r) => {
    if (r.closed) return;
    matrix[index[r.from]][index[r.to]] = weightOf(r, criterion);
  });
  return matrix;
}

// Khoảng cách Euclid (km) giữa hai đỉnh theo id.
export function euclidKm(idA, idB) {
  const a = NODES.find((n) => n.id === idA);
  const b = NODES.find((n) => n.id === idB);
  return Math.hypot(a.x - b.x, a.y - b.y);
}

// Tốc độ lớn nhất trong mạng (km/h), dùng để đổi heuristic sang phút.
export const MAX_SPEED_KMH = Math.max(...ROADS.map((r) => r.speedKmh));

export function heuristic(idNode, idGoal, criterion) {
  const d = euclidKm(idNode, idGoal);
  return criterion === "time" ? (60 * d) / MAX_SPEED_KMH : d;
}

export const NETWORK = { nodes: NODES, roads: ROADS };

// Giữ tên cũ của khung ban đầu (network.nodes / network.edges) để code khác không bị gãy.
export const network = { nodes: NODES, edges: ROADS };

