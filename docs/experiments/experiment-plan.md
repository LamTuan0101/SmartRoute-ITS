# Kế hoạch thực nghiệm & đánh giá hiệu năng — SmartRoute-ITS

> **Người thực hiện:** P1 — Nguyễn Ngọc Lâm Tuấn (Team Leader, ITS, System Integration)
> **Phối hợp:** P6 (Traffic Simulation, Testing), P4 (BFS/Dijkstra), P5 (A*/Heuristic)

## 1. Mục tiêu thực nghiệm

1. Kiểm chứng tính đúng đắn của BFS, Dijkstra, A* trên mạng lưới mẫu A–F (R01–R09) theo bảng kỳ vọng trong `README.md` mục 12.
2. So sánh hiệu quả và hiệu năng các thuật toán theo 4 chỉ số:
   - Thời gian thực thi (`elapsedMs`).
   - Số đỉnh đã xử lý/duyệt (`visitedCount`).
   - Tổng khoảng cách tuyến đường (`distanceKm`).
   - Tổng thời gian di chuyển (`timeMin`).
3. Đánh giá ảnh hưởng của trọng số và kịch bản giao thông (bình thường, ùn tắc, đóng đường) đến tuyến đường tối ưu và kết quả từng thuật toán.
4. Cung cấp số liệu và biểu đồ cho báo cáo/PPT Sprint 4–5.

## 2. Phạm vi & dữ liệu đầu vào

- Mạng mẫu: 6 nút `A–F`, 9 đường một chiều `R01–R09` trong `data/network.js`.
- Cặp truy vấn chính: `A → F` (mặc định trong README).
- Cặp truy vấn bổ sung để kiểm tra độ phủ (nếu các thuật toán hỗ trợ):
  - `A → D`, `A → E`, `B → F`, `C → F`, `A → A` (start = target).
  - Truy vấn không có đường đi (sau khi đóng các đường ra khỏi A: `R01`, `R02`).
- Tiêu chí trọng số: `distance` (km) và `time` (phút, `travelMinutes = 60 * distanceKm / speedKmh`).

## 3. Kịch bản giao thông

| Mã kịch bản | Tên | Mô tả | Thay đổi dữ liệu | Mục đích |
|---|---|---|---|---|
| `S0` | Bình thường | Mọi đường mở, tốc độ gốc | Không | Kiểm chứng kết quả chuẩn README |
| `S1` | Đóng đường `R04` (B→D) | Tuyến tối ưu theo khoảng cách bị ảnh hưởng | `R04.closed = true` | Kiểm tra dynamic routing & bỏ qua đường đóng |
| `S2` | Ùn tắc trên `R02` (A→C) | Tốc độ giảm còn 20 km/h | `R02.speedKmh = 20` | Kiểm tra thay đổi tuyến theo tiêu chí thời gian |
| `S3` | Ùn tắc `R07` (C→E) + đóng `R04` | Kết hợp sự cố | `R07.speedKmh = 30`, `R04.closed = true` | Kiểm tra tìm lại tuyến đường phức tạp |
| `S4` | Mất kết nối từ A | Đóng `R01` và `R02` | `R01.closed = true`, `R02.closed = true` | Kiểm tra xử lý không có đường đi |

> Lưu ý: Các kịch bản trên là đề xuất của P1; P3/P6 sẽ hiện thực chính thức trong `data/scenarios.js` và `js/traffic.js`.

## 4. Bảng kết quả kỳ vọng (kịch bản `S0`, `A → F`)

| Thuật toán | Tiêu chí | Tuyến đường | Khoảng cách | Thời gian | Ghi chú |
|---|---|---|---|---|---|
| BFS | Thứ tự cạnh mẫu | `A-B-D-F` | 11 km | 15 phút | Không tối ưu trọng số, chỉ duyệt theo bề rộng |
| Dijkstra | `distance` | `A-C-B-D-F` | 10 km | 14 phút | Tối ưu khoảng cách |
| A* | `distance` | `A-C-B-D-F` | 10 km | 14 phút | Heuristic Euclid admissible |
| Dijkstra | `time` | `A-C-E-F` | 12 km | 13 phút | Tối ưu thời gian |
| A* | `time` | `A-C-E-F` | 12 km | 13 phút | Heuristic thời gian admissible (`MAX_SPEED_KMH = 60`) |

### Kiểm tra heuristic admissible

- Với mọi đường R01–R09: `euclidKm(from, to) <= distanceKm`.
- Heuristic distance: `h(u, goal) = euclidKm(u, goal)`.
- Heuristic time: `h(u, goal) = 60 * euclidKm(u, goal) / MAX_SPEED_KMH`.
- Ví dụ `A → F`: `euclidKm("A", "F") ≈ 8.0399` → `h_distance = 8.0399 km <= 10 km`; `h_time = 8.0399 phút <= 13 phút`.

## 5. Quy trình đo & thu thập số liệu

1. Chuẩn bị môi trường: trình duyệt hiện đại (Chrome/Edge) và/hoặc Node.js; mở app qua Live Server hoặc chạy test Node.
2. Với mỗi tổ hợp `(kịch bản, tiêu chí, thuật toán, cặp start→goal)`:
   - Chạy làm nóng (warm-up) 1–2 lần (bỏ qua kết quả).
   - Chạy đo lặp lại **N = 30 lần** (với mạng nhỏ; có thể dùng 100 lần nếu muốn ổn định hơn).
   - Ghi nhận: `path`, `distanceKm`, `timeMin`, `visitedCount`, `elapsedMs` (dùng `performance.now()` hoặc `process.hrtime.bigint()`).
3. Tính toán:
   - `elapsedMs` trung bình, trung vị, độ lệch chuẩn (ms).
   - `visitedCount` trung bình.
   - Tổng khoảng cách (km), tổng thời gian (phút).
   - Đánh dấu `success` (có tuyến) hoặc `N/A` (không có đường đi).
4. Kiểm tra tính ổn định: kết quả `path`, `distanceKm`, `timeMin` phải giống nhau giữa các lần chạy cùng thuật toán/tiêu chí/kịch bản (trừ thứ tự duyệt nếu có cùng chi phí).

### Mẫu bảng thu thập số liệu

| Kịch bản | Tiêu chí | Thuật toán | Start | Goal | Path | Distance (km) | Time (min) | Visited | Elapsed TB (ms) | Độ lệch chuẩn (ms) | Success |
|---|---|---|---|---|---|---|---:|---:|---:|---:|---:|---|
| S0 | distance | BFS | A | F | A-B-D-F | 11 | 15 |  |  |  | Có |
| S0 | distance | Dijkstra | A | F | A-C-B-D-F | 10 | 14 |  |  |  | Có |
| S0 | distance | A* | A | F | A-C-B-D-F | 10 | 14 |  |  |  | Có |
| S0 | time | Dijkstra | A | F | A-C-E-F | 12 | 13 |  |  |  | Có |
| S0 | time | A* | A | F | A-C-E-F | 12 | 13 |  |  |  | Có |
| S1 | distance | Dijkstra | A | F |  |  |  |  |  |  |  |
| S2 | time | Dijkstra | A | F |  |  |  |  |  |  |  |
| S4 | distance | BFS | A | F |  |  |  |  |  |  | Không |

## 6. Chỉ số & biểu đồ cần xuất (Chart.js)

`js/comparison.js` cung cấp `toChartData(results)` với 4 bộ dữ liệu:

1. **Thời gian thực thi (ms)** theo thuật toán — biểu đồ cột.
2. **Số đỉnh đã duyệt** theo thuật toán — biểu đồ cột.
3. **Tổng khoảng cách (km)** theo thuật toán — biểu đồ cột.
4. **Tổng thời gian di chuyển (phút)** theo thuật toán — biểu đồ cột.

## 7. Tiêu chí đánh giá & kết luận kỳ vọng

- **Tính đúng đắn:** Dijkstra và A* cho kết quả tối ưu giống nhau theo từng tiêu chí; BFS chỉ tối ưu số cạnh (không tối ưu trọng số).
- **Hiệu năng:** trên mạng nhỏ 6 nút, chênh lệch thời gian thực thi giữa các thuật toán rất nhỏ (dưới vài ms); A* kỳ vọng giảm số đỉnh duyệt so với Dijkstra khi heuristic tốt.
- **Ảnh hưởng trọng số/kịch bản:** khi đóng `R04` hoặc ùn tắc, tuyến tối ưu thay đổi; hệ thống phải trả kết quả hợp lệ mới và không dùng đường đóng.
- **Xử lý biên:** không có đường đi trả `success: false` rõ ràng; `start = target` trả tuyến `[start]`, chi phí 0.
- **Hạn chế:** mạng mẫu nhỏ nên thời gian đo chủ yếu phản ánh overhead của JS; có thể mở rộng mạng ngẫu nhiên để đánh giá độ phức tạp nếu còn thời gian.

## 8. Phân công & mốc thời gian (Sprint 3–4)

| Việc | Phụ trách | Đầu ra |
|---|---|---|
| Hoàn thiện thuật toán & `steps`/`visitedOrder` | P4, P5 | `js/algorithms/*.js` |
| Hoàn thiện `TrafficSimulation` & kịch bản | P6, P3 | `js/traffic.js`, `data/scenarios.js` |
| Chạy `Comparison.compare()`, xuất bảng & biểu đồ | P1 | `js/comparison.js`, `docs/experiments/results.md` |
| Viết báo cáo kiểm thử & số liệu thực nghiệm | P6 (hỗ trợ P1) | Báo cáo `.docx`, bảng kết quả |
| Tổng hợp vào báo cáo/PPT cuối kỳ | P1 | Báo cáo cá nhân `.docx`, tài liệu nhóm |
