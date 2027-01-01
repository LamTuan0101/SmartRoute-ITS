# Hướng dẫn thao tác Demo v0.5 — SmartRoute-ITS

> **Phiên bản:** demo v0.5 (tích hợp Week 3) — cập nhật 01/01/2027  
> **Người thực hiện:** P1 — Nguyễn Ngọc Lâm Tuấn (Team Leader, ITS, System Integration)  
> **Nhiệm vụ Jira:** `KSBDSVTTTD-7` (Tuần 2), `KSBDSVTTTD-13` (Tuần 3)  
> **Kho mã nguồn:** https://github.com/LamTuan0101/SmartRoute-ITS  
> **Báo cáo tổng hợp kèm theo:** `docs/report/KSBDSVTTTD-13_P1_BaoCaoTongHop_Tuan1-3.docx`

---

## 1. Phạm vi bản demo v0.5

Bản demo v0.5 cho phép chạy trực tiếp trên trình duyệt (HTML5 + CSS3 + JavaScript ES Modules + SVG + Canvas 2D) và đáp ứng các yêu cầu nghiệm thu của `KSBDSVTTTD-7` và `KSBDSVTTTD-13`:

| Nhóm chức năng | Nội dung đã có trong v0.5 |
|---|---|
| Bản đồ | Vẽ SVG mạng lưới 6 nút `A–F`, 9 đường một chiều `R01–R09`, nhãn `Mã đường · km · phút`, chú giải màu (xuất phát, điểm đến, đỉnh đã duyệt, tuyến tối ưu, đường đóng) |
| Tìm đường | `BFS` (tối ưu số cạnh), `Dijkstra` (trọng số), `A*` (heuristic Euclid); tiêu chí `Khoảng cách (km)` và `Thời gian (phút)` |
| Mô phỏng | `Bắt đầu` phát từng bước, `Tạm dừng / Tiếp tục` giữ đúng bước hiện tại, `Đặt lại` xóa dấu cũ, thanh tốc độ `100–2000 ms/bước` (mặc định 600 ms) |
| Dữ liệu động | Kịch bản `S0–S4` (đóng đường, ùn tắc); đổi dữ liệu giữa lượt chạy sẽ hủy lượt cũ, cập nhật bản đồ và tự động tìm lại tuyến |
| So sánh | Bảng so sánh 3 thuật toán theo cùng tiêu chí + biểu đồ cột trên `#chart-canvas` (km, phút, số đỉnh duyệt, thời gian thực thi) |
| Kiểm thử | `node tests/integration-tests.js` — 28/28 test PASS; kiểm chứng thêm tự động bằng Chrome headless (CDP) |

> **Lưu ý về module P2–P6:** Ở thời điểm 01/01/2027, các module `js/map.js`, `js/graph.js`, `js/traffic.js`, `js/simulation.js`, `js/algorithms/*.js`, `data/scenarios.js` vẫn còn là stub. `js/p1-fallback.js` đóng vai trò **adapter tích hợp dự phòng của P1** để toàn bộ giao diện và luồng tích hợp hoạt động đầy đủ. Khi P2–P6 triển khai cài đặt thật đúng interface contract trong `docs/diagrams/architecture.md`, `js/app.js` sẽ tự động ưu tiên dùng module thật mà không cần sửa lại bộ điều khiển.

---

## 2. Cách chạy bản demo trên máy cá nhân

> Không mở trực tiếp `index.html` bằng `file://` vì trình duyệt chặn ES Modules; cần chạy qua HTTP server cục bộ.

### Cách 1 — Live Server trong VS Code (khuyến nghị)
1. Mở thư mục `SmartRoute-ITS` trong Visual Studio Code.
2. Cài extension **Live Server** (nếu chưa có).
3. Mở `index.html` → chuột phải → **Open with Live Server**.
4. Trình duyệt tự mở `http://127.0.0.1:5500/index.html`.

### Cách 2 — Python HTTP Server
Mở terminal tại thư mục gốc dự án:
```bash
python -m http.server 8000
```
Sau đó mở trình duyệt tại `http://localhost:8000/`.

### Cách 3 — Kiểm thử tự động bằng Node.js
```bash
node tests/integration-tests.js
```
Kết quả kỳ vọng: `Tổng: 28/28 PASS` (gồm dữ liệu mạng, heuristic admissible, Comparison, `app.js`, mô phỏng từng bước và dynamic routing giữa lượt chạy).

---

## 3. Bố cục giao diện & ID điều khiển

| Vùng / ID | Chức năng |
|---|---|
| `#control-panel` | Chọn điểm xuất phát `#start-select`, điểm đến `#goal-select`, tiêu chí `#criterion-select`, thuật toán `#algorithm-select`, kịch bản `#scenario-select` |
| `#btn-run`, `#btn-pause`, `#btn-reset`, `#btn-compare` | Nút Bắt đầu / Tạm dừng (Tiếp tục) / Đặt lại / So sánh 3 thuật toán |
| `#speed-range` | Thanh tốc độ phát từng bước (ms/bước) |
| `#map` | Vùng bản đồ SVG mạng lưới A–F, R01–R09 |
| `#step-info`, `#status-message` | Dòng thông tin bước mô phỏng và thông báo trạng thái (thành công / cảnh báo / lỗi) |
| `#results-body` | Bảng kết quả tìm đường: thuật toán, đường đi, mã đường, **số cạnh**, km, phút, đỉnh duyệt, thời gian (ms), trạng thái/ghi chú |
| `#comparison-body`, `#chart-metric`, `#chart-canvas` | Bảng so sánh, chọn chỉ số và biểu đồ cột so sánh BFS / Dijkstra / A* |

---

## 4. Hướng dẫn thao tác từng bước

### Bước 1 — Chọn dữ liệu đầu vào
1. Chọn **Điểm xuất phát** (mặc định `A`) và **Điểm đến** (mặc định `F`).
2. Chọn **Tiêu chí tối ưu**: `Khoảng cách (km)` hoặc `Thời gian (phút)`.
3. Chọn **Thuật toán**: `BFS (tối ưu số cạnh)`, `Dijkstra (trọng số)` hoặc `A* (heuristic)`.
4. Chọn **Kịch bản giao thông** (mặc định `Bình thường` = S0). Có thể chọn trực tiếp trên bản đồ:
   - **Click** vào một đỉnh để chọn làm **điểm đến**;
   - **Alt/Shift + click** (hoặc click khi điểm đó trùng điểm xuất phát) để chọn **điểm xuất phát**.
5. Nếu thiếu điểm xuất phát hoặc điểm đến, hệ thống hiển thị cảnh báo màu vàng ở `#status-message` và không chạy thuật toán.

### Bước 2 — Chạy và phát từng bước
1. Bấm **Bắt đầu** (`#btn-run`): ứng dụng tìm đường theo cấu hình, ghi một dòng vào bảng kết quả và phát lần lượt từng bước duyệt trên bản đồ (đỉnh đang xét nhấp sáng, cạnh/đỉnh đã duyệt và tuyến tối ưu được tô màu).
2. `#step-info` hiển thị tiến độ từng bước, ví dụ: `Bước 4/15: ...`.
3. Khi BFS được chọn, bảng kết quả và thông báo ghi rõ **“BFS chỉ tối ưu số cạnh (không tối ưu trọng số km/phút)”**; giao diện vẫn hiển thị số cạnh và tổng km/phút thực tế của tuyến BFS tìm được.

### Bước 3 — Tạm dừng, tiếp tục và đổi tốc độ
1. Bấm **Tạm dừng** (`#btn-pause`) khi mô phỏng đang phát: mô phỏng dừng đúng tại bước hiện tại (ví dụ `Đã tạm dừng ở bước 4/15.`), nút đổi nhãn thành **Tiếp tục**.
2. Bấm **Tiếp tục** để chạy tiếp từ đúng bước đó, không phát lại từ đầu.
3. Kéo thanh **Tốc độ mô phỏng** (`#speed-range`, 100–2000 ms/bước): chỉ thay đổi thời gian chờ giữa các bước, **không làm thay đổi tuyến đường, km, phút hay bảng kết quả**.

### Bước 4 — Đặt lại
Bấm **Đặt lại** (`#btn-reset`): dừng mô phỏng, xóa tuyến và các đỉnh đã duyệt khỏi bản đồ, xóa bảng kết quả, bảng so sánh và biểu đồ, đưa dòng bước về trạng thái ban đầu.

### Bước 5 — Thay đổi dữ liệu giữa lượt chạy (Dynamic Routing)
Trong khi mô phỏng đang chạy hoặc đang tạm dừng:
1. Đổi **Kịch bản giao thông** sang kịch bản khác (ví dụ `S1 — Đóng đường R04 (B→D)`).
2. Hệ thống sẽ:
   - **Hủy lượt mô phỏng cũ**, đặt bước hiện tại về 0;
   - Vẽ lại bản đồ với trạng thái đường mới (đường đóng gạch chéo/màu cảnh báo, đường ùn tắc đổi màu);
   - **Tự động tìm lại tuyến tối ưu** theo dữ liệu mới và cập nhật đồng bộ bảng kết quả;
   - Nếu bảng so sánh đang có dữ liệu thì tự động chạy lại cả 3 thuật toán và vẽ lại biểu đồ.

### Bước 6 — So sánh 3 thuật toán
1. Bấm **So sánh BFS / Dijkstra / A\*** (`#btn-compare`): chạy BFS, Dijkstra và A* trên cùng mạng, cùng tiêu chí hiện tại.
2. Xem bảng `#comparison-body` (đường đi, km, phút, đỉnh duyệt, thời gian thực thi, trạng thái).
3. Chọn chỉ số ở `#chart-metric` để xem biểu đồ cột tương ứng: `Tổng khoảng cách (km)`, `Tổng thời gian di chuyển (phút)`, `Số đỉnh đã duyệt`, `Thời gian thực thi (ms)`.

---

## 5. Kết quả kỳ vọng — Kịch bản S0 (A → F)

| Thuật toán / Tiêu chí | Tuyến đường | Khoảng cách | Thời gian | Số cạnh | Ghi chú |
|---|---|---|---|---|---|
| BFS | `A-B-D-F` | 11 km | 15 phút | 3 | Chỉ tối ưu số cạnh |
| Dijkstra — Khoảng cách | `A-C-B-D-F` | 10 km | 14 phút | 4 | Tối ưu km |
| A* — Khoảng cách | `A-C-B-D-F` | 10 km | 14 phút | 4 | Cùng kết quả với Dijkstra |
| Dijkstra — Thời gian | `A-C-E-F` | 12 km | 13 phút | 3 | Tối ưu phút |
| A* — Thời gian | `A-C-E-F` | 12 km | 13 phút | 3 | Cùng kết quả với Dijkstra |

---

## 6. Bảng kịch bản giao thông S0–S4 (A → F)

| Mã | Mô tả | Kết quả tiêu biểu (Dijkstra) | Ghi chú kiểm thử |
|---|---|---|---|
| **S0** | Bình thường, mọi đường mở, giữ tốc độ gốc | Khoảng cách: `A-C-B-D-F` — 10 km, 14 phút; Thời gian: `A-C-E-F` — 12 km, 13 phút | Kết quả chuẩn đối chiếu README |
| **S1** | Đóng đường `R04` (B→D) | Khoảng cách: `A-C-E-F` — 12 km, 13 phút; Thời gian: `A-C-E-F` — 12 km, 13 phút | Tuyến không đi qua R04; bản đồ gạch chéo R04. A* khoảng cách có thể chọn `A-C-D-F` (cùng 12 km, đồng hạng do tie-break) |
| **S2** | Ùn tắc `R02` (A→C, còn 20 km/h) | Khoảng cách: `A-C-B-D-F` — 10 km, 17 phút; Thời gian: `A-B-D-F` — 11 km, 15 phút | Đổi tiêu chí sang Thời gian sẽ thấy tuyến đổi sang `A-B-D-F` |
| **S3** | Ùn tắc `R07` (30 km/h) + đóng `R04` | Khoảng cách: `A-C-E-F` — 12 km, 20 phút; Thời gian: `A-C-B-E-F` — 12 km, 17 phút | Kết hợp đóng đường và giảm tốc |
| **S4** | Mất kết nối từ `A` (đóng `R01`, `R02`) | Không có đường đi | Hiển thị trạng thái không tìm thấy đường, không gây lỗi ứng dụng |

> BFS trên một số kịch bản có thể chọn tuyến đồng hạng về số cạnh (ví dụ `S1`: `A-B-E-F`; `S2`: `A-B-D-F`) vì BFS không xét trọng số km/phút.

---

## 7. Danh sách kiểm tra nghiệm thu (W3-01 → W3-04)

| Mã | Yêu cầu | Kết quả kiểm chứng |
|---|---|---|
| W3-01 | Nối các module P2–P6 vào `app.js`, dùng một trạng thái chung cho bản đồ và tiêu chí tìm đường | `js/app.js` dùng một `state` chung; gọi module thật nếu sẵn sàng, còn stub thì dùng adapter `js/p1-fallback.js`; có `buildGraphForCurrentState`, `ensureSimulationController`, `renderMapNow` |
| W3-02 | Chạy, tạm dừng, tiếp tục, đặt lại và thanh chỉnh tốc độ phát từng bước | Kiểm thử tự động + Chrome headless: Pause giữ đúng bước `4/15`, Resume chạy tiếp đến `15/15`, đổi tốc độ không đổi kết quả, Reset xóa bảng & highlight |
| W3-03 | Thay đổi dữ liệu giữa lượt chạy: hủy lượt cũ, cập nhật đồng bộ bản đồ và bảng kết quả | `applyTrafficScenario`/`updateRoadState` gọi `refreshAfterDataChange()` → `cancelActiveSimulation()` → vẽ lại bản đồ → chạy lại `runRouting()` và `compareAlgorithms()` |
| W3-04 | Chạy thử trên máy thành viên, tổng hợp chương 1–5, ghi rõ phần cần bổ sung | Hướng dẫn này + báo cáo tổng hợp `docs/report/KSBDSVTTTD-13_P1_BaoCaoTongHop_Tuan1-3.docx` (mục “Phần cần bổ sung”) |

---

## 8. Hạn chế hiện tại & phần cần bổ sung

1. **Module P2–P6 còn stub:** `js/map.js`, `css/map.css`, `css/animation.css` (P2); `js/graph.js`, `data/scenarios.js` (P3); `js/algorithms/bfs.js`, `dijkstra.js` (P4); `js/algorithms/astar.js`, `heuristic.js` (P5); `js/traffic.js`, `js/simulation.js`, `tests/traffic-tests.js` (P6) cần được triển khai thật theo interface contract. Trước khi có module thật, ứng dụng chạy bằng fallback của P1.
2. **Tọa độ `x, y`:** hiện là đề xuất đạt điều kiện admissible `euclidKm <= distanceKm`; cần P5 xác nhận chính thức trước khi P2 cố định layout SVG.
3. **Đường hai chiều:** dữ liệu `data/network.js` hiện chỉ gồm đường một chiều có hướng (R01–R09); nếu mở rộng hai chiều cần cập nhật `data/network.js`/`js/graph.js`.
4. **Heuristic thời gian:** nếu P6 thêm kịch bản có tốc độ > `MAX_SPEED_KMH = 60 km/h`, phải cập nhật lại heuristic thời gian để giữ tính admissible.
5. **Biểu đồ:** bản v0.5 vẽ biểu đồ cột trực tiếp bằng Canvas 2D (`drawComparisonChart`) để không phụ thuộc mạng/CDN; khi nhóm thống nhất dùng Chart.js có thể thay thế mà giữ nguyên `#chart-canvas`.
6. **Thực nghiệm định lượng:** kết quả đo `elapsedMs` trên mạng 6 nút chỉ mang tính minh họa; cần P1–P6 chạy bộ số liệu đầy đủ S0–S4 trên máy từng thành viên khi các module thật hoàn thiện.

---

## 9. Kiểm chứng tự động đã thực hiện (01/01/2027)

| Hạng mục | Cách chạy | Kết quả |
|---|---|---|
| Kiểm thử tích hợp Node.js | `node tests/integration-tests.js` | **28/28 PASS** |
| Kiểm chứng trình duyệt (Chrome headless qua CDP) | Mở app qua HTTP server cục bộ, thao tác tự động Start / Pause / Resume / Compare / đổi tốc độ / đổi kịch bản S1 giữa lượt chạy / Reset | Tất cả đạt: SVG 6 nút/9 cạnh; Dijkstra A→F `A-C-B-D-F` 10.00 km 14.00 phút; Pause giữ bước 4/15; Resume đủ 15/15; bảng so sánh 3 dòng + biểu đồ có nét vẽ; đổi kịch bản S1 hủy lượt cũ, cập nhật tuyến `A-C-E-F` 12.00 km 13.00 phút; Reset xóa sạch dấu cũ; 0 lỗi console |

---

## 10. Xử lý sự cố thường gặp

| Hiện tượng | Nguyên nhân & cách xử lý |
|---|---|
| Trang trắng hoặc lỗi `CORS`/`Failed to load module` | Đang mở bằng `file://`. Hãy chạy Live Server hoặc `python -m http.server 8000` rồi mở `http://localhost:8000/`. |
| Giao diện vẫn là bản cũ sau khi cập nhật code | Trình duyệt cache module cũ: nhấn `Ctrl + F5` hoặc tắt cache trong tab Network của DevTools. |
| Bản đồ trống | Kiểm tra console: nếu `js/map.js` đã được P2 triển khai nhưng lỗi, `app.js` sẽ ghi cảnh báo; có thể tạm kiểm tra bằng cách đối chiếu `js/p1-fallback.js`. |
| Cổng 8000/5500 đã bị chiếm | Chạy `python -m http.server 8080` rồi mở `http://localhost:8080/`. |
| `node tests/integration-tests.js` báo EPERM hoặc không đọc được file trên Windows | Chạy terminal với quyền truy cập thư mục dự án đầy đủ (không đặt trong thư mục bị hạn chế quyền) và kiểm tra đường dẫn làm việc đúng thư mục gốc repo. |

---

**SmartRoute-ITS | Demo v0.5 | Hệ thống Giao thông Thông minh (ITS) | 01/01/2027**
