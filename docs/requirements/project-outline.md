# Đề cương 7 chương, phân công & quy ước kho SmartRoute-ITS

> **Người thực hiện:** P1 — Nguyễn Ngọc Lâm Tuấn (Team Leader)  
> **Mục đích:** Hoàn tất bàn giao Tuần 1 (`W1-02`, `W1-03`) và làm cơ sở tổng hợp báo cáo Tuần 3 (`W3-04`).

## 1. Câu hỏi nghiên cứu trọng tâm

1. Bản đồ số và các công nghệ GPS/GIS/Map Matching đóng vai trò thế nào trong hệ thống ITS và hệ thống dẫn đường (ATIS)?
2. Mô hình hóa mạng lưới giao thông có hướng, có trọng số bằng đồ thị ra sao và cách tính trọng số khoảng cách/thời gian?
3. So sánh ưu, nhược điểm, độ phức tạp và kết quả của BFS, Dijkstra, A* (và các thuật toán khảo sát khác: DFS, Bellman-Ford, Floyd-Warshall, Bidirectional Dijkstra, Contraction Hierarchies)?
4. Ảnh hưởng của điều kiện giao thông (ùn tắc, đóng đường) đến trọng số, tuyến đường đề xuất và hiệu năng tìm kiếm?

## 2. Tiêu chí so sánh thuật toán

| Tiêu chí | Đơn vị / Cách đo | Ý nghĩa |
|---|---|---|
| Thời gian thực thi | ms (`performance.now()`) | Phản ánh tốc độ xử lý |
| Số đỉnh đã duyệt | `visitedCount` | Mức độ mở rộng tìm kiếm |
| Tổng khoảng cách | km (`distanceKm`) | Chất lượng tuyến theo tiêu chí khoảng cách |
| Tổng thời gian di chuyển | phút (`timeMin = 60 × km / km/h`) | Chất lượng tuyến theo tiêu chí thời gian |
| Số cạnh của tuyến | cạnh (`edgesCount`) | Tiêu chí tối ưu của BFS |
| Khả năng thích ứng | Kịch bản S0–S4 | Dynamic routing khi dữ liệu giao thông đổi |

## 3. Đề cương báo cáo 7 chương

| Chương | Tên chương | Nội dung chính | Phụ trách chính | Trạng thái 01/01/2027 |
|---|---|---|---|---|
| **Chương 1** | Tổng quan về ITS, ATIS/ATMS và bản đồ số | Khái niệm ITS, ATIS, ATMS, vai trò dẫn đường, Digital Map, Raster/Vector, GIS, GPS, Map Matching, so sánh Google Maps/OSM/Waze/Mapbox, câu hỏi & tiêu chí nghiên cứu | P1 | Đã hoàn thiện bản nháp (`docs/requirements/its-research.md`, báo cáo `.docx`) |
| **Chương 2** | Công nghệ bản đồ số và trực quan hóa mạng lưới | Tọa độ địa lý → mặt phẳng `(x, y)`, topology mạng lưới, nền tảng bản đồ, thiết kế UI/SVG A–F & R01–R09 | P2 | Đang phát triển |
| **Chương 3** | Mô hình hóa đồ thị và dữ liệu mạng đường | Đồ thị có hướng/có trọng số, danh sách kề, ma trận kề, đặc tả `data/network.js` (6 đỉnh, 9 đường), kịch bản S0–S4 | P3 | Đã có `data/network.js` (PR #1) |
| **Chương 4** | Các thuật toán tìm đường nền tảng: BFS, DFS, Dijkstra | Nguyên lý, độ phức tạp, phân tích từng bước trên mạng mẫu A–F | P4 | Đang phát triển |
| **Chương 5** | Thuật toán A*, heuristic và tối ưu hóa | Công thức `f(n)=g(n)+h(n)`, chứng minh admissible `euclidKm <= distanceKm`, heuristic theo km & phút, đối chiếu Dijkstra | P5 | Đang phát triển |
| **Chương 6** | Mô phỏng giao thông ITS và ứng dụng | Kịch bản ùn tắc/đóng đường, `TrafficSimulation`, `SimulationController`, dynamic routing, đánh giá ứng dụng ITS | P6 | Đang phát triển |
| **Chương 7** | Tích hợp hệ thống, thực nghiệm và đánh giá | Tích hợp P1–P6 vào `app.js`/`comparison.js`, demo v0.5, đo hiệu năng S0–S4, bảng/biểu đồ so sánh, kết luận & hướng phát triển | P1 (tổng hợp), P1–P6 | Đang ở bản demo v0.5 |

## 4. Phân công 6 thành viên

| ID | Thành viên | Vai trò / Mảng phụ trách | Nhiệm vụ Jira (Tuần 1–3) | File / thư mục chính |
|---|---|---|---|---|
| P1 | Nguyễn Ngọc Lâm Tuấn | Team Leader, ITS, System Integration | `KSBDSVTTTD-1`, `KSBDSVTTTD-7`, `KSBDSVTTTD-13` | `js/app.js`, `js/comparison.js`, `js/p1-fallback.js`, `index.html`, `css/style.css`, `docs/requirements/`, `docs/diagrams/`, `docs/experiments/`, `docs/report/`, `README.md` |
| P2 | Nguyễn Huy Tuấn | Digital Map, GPS, GIS, UI | `KSBDSVTTTD-2`, `KSBDSVTTTD-8`, `KSBDSVTTTD-14` | `js/map.js`, `css/map.css`, `css/animation.css`, `assets/` |
| P3 | Phạm Tuân | Graph Theory, Data Modeling | `KSBDSVTTTD-3`, `KSBDSVTTTD-9`, `KSBDSVTTTD-15` | `js/graph.js`, `data/network.js`, `data/scenarios.js`, `docs/algorithms/graph-model.md` |
| P4 | Nguyễn Hoàng Phúc | BFS, DFS, Dijkstra | `KSBDSVTTTD-4`, `KSBDSVTTTD-10`, `KSBDSVTTTD-16` | `js/algorithms/bfs.js`, `js/algorithms/dijkstra.js`, `docs/algorithms/bfs-dfs-dijkstra.md` |
| P5 | Anh Nguyễn Hoài | A*, Heuristic, Optimization | `KSBDSVTTTD-5`, `KSBDSVTTTD-11`, `KSBDSVTTTD-17` | `js/algorithms/astar.js`, `js/algorithms/heuristic.js`, `docs/algorithms/astar-heuristic.md` |
| P6 | Nguyên Trung | Traffic Simulation, Testing | `KSBDSVTTTD-6`, `KSBDSVTTTD-12`, `KSBDSVTTTD-18` | `js/traffic.js`, `js/simulation.js`, `tests/traffic-tests.js`, `tests/algorithm-tests.js` |

> Ghi chú: MSSV và tài khoản GitHub của từng thành viên tiếp tục cập nhật khi có thông tin chính thức.

## 5. Quy ước đặt tên file, trích dẫn nguồn và Git/Jira

### Đặt tên file & thư mục
- Module JS: chữ thường, gạch nối, đúng vị trí trong `README.md` mục 8 (`js/algorithms/bfs.js`, `data/network.js`...).
- Tài liệu Markdown: chữ thường, gạch nối trong `docs/<thư mục>/` (`its-research.md`, `architecture.md`, `experiment-plan.md`).
- Báo cáo Word: `KSBDSVTTTD-<số>_P<x>_<TênNgắn>.docx` đặt trong `docs/report/` và đính kèm Jira.

### Trích dẫn nguồn
- Mỗi nhận xét về nền tảng/công nghệ phải ghi nguồn tương ứng (Lecture, Giáo trình Văn Hồng Tấn, OpenStreetMap Wiki, Traffic Detector Handbook...).
- Danh mục tài liệu tham khảo cuối mỗi chương đồng bộ với `README.md` mục 13.
- Dữ liệu giả định (mạng A–F, R01–R09) ghi rõ là dữ liệu giả lập học thuật.

### Git / Jira (Quy định chung môn học)
| Mục | Quy ước |
|---|---|
| Tên nhánh | `KSBDSVTTTD-<số>-<ten-chuc-nang>` (chữ thường, gạch nối) |
| Commit message | `KSBDSVTTTD-<số>: <mô tả ngắn gọn>` |
| Pull Request | Dùng mẫu `.github/pull_request_template.md`, ghi mã Jira + link PR/commit |
| Cột Jira | `To Do` → `In Progress` → `Done` |
| Báo cáo cá nhân | Định dạng `.docx`, đính kèm trực tiếp trong Task Jira |
| Khó khăn / rủi ro | Comment trong Task Jira kèm mức độ và đề xuất |

## 6. Bảng tiến độ Tuần 1–3 (theo 2 Sprint chạy song song 01/01–08/01/2027)

| Thành viên | Sprint `NHIỆM VỤ TUẦN 1 & 2 (Bù)` | Sprint `NHIỆM VỤ TUẦN 3` |
|---|---|---|
| P1 | `KSBDSVTTTD-1` (Done), `KSBDSVTTTD-7` (hoàn thiện UI điều khiển, `style.css`, `app.js` + chương 1) | `KSBDSVTTTD-13` (tích hợp P2–P6, điều khiển mô phỏng từng bước, dynamic routing, tổng hợp chương 1–5) |
| P2 | `KSBDSVTTTD-2` (Done), `KSBDSVTTTD-8` (UI + SVG map) | `KSBDSVTTTD-14` (chọn điểm, animation từng bước) |
| P3 | `KSBDSVTTTD-3` (Done), `KSBDSVTTTD-9` (network + Graph + scenarios) | `KSBDSVTTTD-15` (trọng số động, tuyến thực tế) |
| P4 | `KSBDSVTTTD-4` (Done), `KSBDSVTTTD-10` (BFS + Dijkstra) | `KSBDSVTTTD-16` (ghi & hiển thị từng bước) |
| P5 | `KSBDSVTTTD-5`, `KSBDSVTTTD-11` (A* + heuristic) | `KSBDSVTTTD-17` (hiển thị A* & so sánh) |
| P6 | `KSBDSVTTTD-6`, `KSBDSVTTTD-12` (traffic + simulation) | `KSBDSVTTTD-18` (sự cố & tìm lại đường) |
