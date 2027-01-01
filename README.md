# SmartRoute-ITS

## Khảo sát bản đồ số và thuật toán tìm đường

**Digital Maps and Route-Finding Algorithms in Intelligent Transportation Systems**

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Status](https://img.shields.io/badge/Status-In%20Development-orange?style=for-the-badge)

---

## 1. Thông tin dự án

| Thông tin | Nội dung |
|---|---|
| Tên dự án | SmartRoute-ITS |
| Đề tài | Khảo sát bản đồ số và thuật toán tìm đường |
| Học phần | Chuyên đề Hệ thống giao thông thông minh (ITS) |

| Giảng viên hướng dẫn | Vũ Đình Long |
| Số lượng thành viên | 6 |
| Thời gian thực hiện | 5 tuần |
| Phương pháp quản lý | Sprint |
| Công cụ quản lý | Jira, GitHub |
| Trạng thái | Đang phát triển |

---

## 2. Giới thiệu

SmartRoute-ITS là dự án nghiên cứu và mô phỏng các công nghệ
bản đồ số cùng thuật toán tìm đường trong lĩnh vực hệ thống
giao thông thông minh (Intelligent Transportation Systems).

Dự án tập trung nghiên cứu cách biểu diễn mạng lưới giao thông
bằng cấu trúc dữ liệu đồ thị, nguyên lý hoạt động của các thuật
toán tìm đường và ảnh hưởng của tình trạng giao thông đến việc
lựa chọn tuyến đường tối ưu.

Nhóm dự kiến xây dựng chương trình mô phỏng trực quan bằng
HTML, CSS và JavaScript nhằm minh họa quá trình hoạt động của
các thuật toán BFS, Dijkstra và A*.

---

## 3. Mục tiêu nghiên cứu

- Nghiên cứu nguyên lý hoạt động của bản đồ số.
- Tìm hiểu công nghệ GPS, GIS và Map Matching.
- Khảo sát các nền tảng bản đồ hiện có.
- Mô hình hóa mạng lưới giao thông bằng lý thuyết đồ thị.
- Nghiên cứu các thuật toán tìm đường.
- So sánh hiệu quả của BFS, Dijkstra và A*.
- Mô phỏng tình trạng ùn tắc và sự cố giao thông.
- Đánh giá ảnh hưởng của trọng số đến tuyến đường tối ưu.
- Phân tích khả năng ứng dụng trong hệ thống ITS.

---

## 4. Phạm vi nghiên cứu

### 4.1. Công nghệ bản đồ số

- Digital Map
- Raster và Vector
- Geographic Information System (GIS)
- Global Positioning System (GPS)
- Map Matching
- Geographic Coordinates
- Road Network Topology

### 4.2. Nền tảng bản đồ

- Google Maps
- OpenStreetMap
- Waze
- Mapbox

### 4.3. Thuật toán tìm đường

| Thuật toán | Nghiên cứu | Mô phỏng dự kiến |
|---|---|---|
| BFS | Có | Có |
| DFS | Có | Không |
| Dijkstra | Có | Có |
| A* | Có | Có |
| Bellman-Ford | Có | Không |
| Floyd-Warshall | Có | Không |
| Bidirectional Dijkstra | Có | Không |
| Contraction Hierarchies | Có | Không |

### 4.4. Ứng dụng trong ITS

- Traffic Surveillance
- Traffic Congestion
- Traffic Incident Management
- Dynamic Routing
- Travel Time Estimation
- Route Optimization

---

## 5. Công nghệ sử dụng

| Công nghệ | Chức năng |
|---|---|
| HTML5 | Xây dựng cấu trúc giao diện |
| CSS3 | Thiết kế giao diện và hiệu ứng |
| JavaScript ES6 | Xử lý logic và thuật toán |
| SVG | Trực quan hóa mạng lưới giao thông |
| Chart.js | Biểu đồ thực nghiệm dự kiến |
| Git | Quản lý phiên bản |
| GitHub | Quản lý mã nguồn |
| GitHub Pages | Triển khai website dự kiến |
| Jira | Quản lý nhiệm vụ và Sprint |
| VS Code | Môi trường phát triển |

---

## 6. Chức năng hiện có (bản demo v0.5 — cập nhật 01/01/2027)

> Đánh dấu `[x]`: đã hoạt động trong bản demo v0.5 (P1 hoàn thiện phần điều khiển, tích hợp và adapter `js/p1-fallback.js`; tự động ưu tiên module thật khi P2–P6 hoàn thiện).

### Bản đồ

- [x] Hiển thị mạng lưới giao thông.
- [x] Hiển thị giao lộ và đoạn đường.
- [x] Hiển thị trọng số (`Mã đường · km · phút`).
- [ ] Hỗ trợ đường một chiều và hai chiều (hiện có đường một chiều có hướng; hai chiều bổ sung khi mở rộng `data/network.js`).
- [x] Chọn điểm xuất phát và điểm đến (ô chọn + click trực tiếp trên bản đồ).

### Thuật toán

- [x] Breadth-First Search (BFS).
- [x] Dijkstra's Algorithm.
- [x] A-Star Algorithm.
- [x] Truy vết đường đi.
- [x] Tìm đường ngắn nhất.
- [x] Tìm đường nhanh nhất.

### Mô phỏng

- [x] Trực quan hóa từng bước thuật toán.
- [x] Start, Pause và Reset.
- [x] Điều chỉnh tốc độ mô phỏng.
- [x] Đánh dấu các đỉnh đã duyệt.
- [x] Hiển thị tuyến đường tối ưu.

### Giao thông thông minh

- [x] Mô phỏng ùn tắc giao thông.
- [x] Đóng và mở đoạn đường (kịch bản S0–S4 và API `updateRoadState`).
- [x] Thay đổi tốc độ di chuyển.
- [x] Cập nhật trọng số động.
- [x] Tự động tìm lại tuyến đường (dynamic routing khi dữ liệu đổi giữa lượt chạy).

### Thực nghiệm

- [x] So sánh thời gian thực thi.
- [x] So sánh số đỉnh đã xử lý.
- [x] So sánh tổng khoảng cách.
- [x] So sánh thời gian di chuyển.
- [x] Hiển thị biểu đồ kết quả (Canvas 2D trên `#chart-canvas`).

---

## 7. Kiến trúc hệ thống dự kiến

```mermaid
flowchart TD
    A["User"] --> B["User Interface"]
    B --> C["Application Controller"]
    C --> D["Map Visualization"]
    C --> E["Graph Management"]
    C --> F["Traffic Simulation"]
    F --> E
    E --> G["Routing Engine"]
    G --> H["BFS"]
    G --> I["Dijkstra"]
    G --> J["A-Star"]
    H --> K["Result Analysis"]
    I --> K
    J --> K
    K --> D
    K --> L["Performance Comparison"]
```

---

## 8. Cấu trúc thư mục dự kiến

```text
SmartRoute-ITS/
│
├── .github/
│   └── pull_request_template.md
│
├── index.html
├── README.md
├── CONTRIBUTING.md
├── .gitignore
│
├── css/
│   ├── style.css
│   ├── map.css
│   └── animation.css
│
├── js/
│   ├── app.js
│   ├── map.js
│   ├── graph.js
│   ├── traffic.js
│   ├── simulation.js
│   ├── comparison.js
│   │
│   └── algorithms/
│       ├── bfs.js
│       ├── dijkstra.js
│       ├── astar.js
│       └── heuristic.js
│
├── data/
│   ├── network.js
│   └── scenarios.js
│
├── tests/
│   ├── algorithm-tests.js
│   └── traffic-tests.js
│
├── assets/
│   ├── images/
│   └── icons/
│
└── docs/
    ├── requirements/
    ├── diagrams/
    ├── algorithms/
    ├── experiments/
    └── references/
```

---

## 9. Thành viên và phân công

| ID | Họ và tên | MSSV | Nhiệm vụ |
|---|---|---|---|
| P1 | Nguyễn Ngọc Lâm Tuấn | | Team Leader, ITS, System Integration |
| P2 | Nguyễn Huy Tuấn | | Digital Map, GPS, GIS, UI |
| P3 | Phạm Tuân | | Graph Theory, Data Modeling |
| P4 | Nguyễn Hoàng Phúc | | BFS, DFS, Dijkstra |
| P5 | Anh Nguyễn Hoài | | A*, Heuristic, Optimization |
| P6 | Nguyên Trung | | Traffic Simulation, Testing |

> Danh sách cập nhật theo Jira board 37 (`KSBDSVTTTD`) ngày 01/01/2027. MSSV sẽ cập nhật khi có thông tin chính thức.

---

## 10. Kế hoạch phát triển

| Sprint | Nội dung | Phiên bản mục tiêu | Trạng thái |
|---|---|---|---|
| Sprint 1 | Nghiên cứu và thiết kế | v0.0.1 | Đang bù (Sprint Tuần 1 & 2 Bù) |
| Sprint 2 | Phát triển chức năng cốt lõi | v0.1 | Đang thực hiện (P1 hoàn thành phần điều khiển/UI) |
| Sprint 3 | Tích hợp và mô phỏng | v0.5 | Đang thực hiện song song |
| Sprint 4 | Kiểm thử và thực nghiệm | v0.9 | To Do |
| Sprint 5 | Hoàn thiện và nghiệm thu | v1.0 | To Do |

### Sprint 1 – Research & Planning

- [ ] Nghiên cứu tài liệu.
- [ ] Khảo sát công nghệ.
- [ ] Thiết kế kiến trúc hệ thống.
- [ ] Xây dựng dữ liệu mẫu.
- [ ] Phân tích thuật toán bằng tay.

### Sprint 2 – Core Development

- [ ] Xây dựng giao diện.
- [ ] Xây dựng cấu trúc Graph.
- [ ] Cài đặt BFS.
- [ ] Cài đặt Dijkstra.
- [ ] Cài đặt A*.
- [ ] Xây dựng trạng thái giao thông.

### Sprint 3 – Integration & Visualization

- [ ] Tích hợp các module.
- [ ] Mô phỏng thuật toán.
- [ ] Dynamic Routing.
- [ ] So sánh kết quả.

### Sprint 4 – Testing & Evaluation

- [ ] Kiểm thử hệ thống.
- [ ] Thu thập số liệu.
- [ ] Đánh giá hiệu năng.
- [ ] Phân tích kết quả thực nghiệm.

### Sprint 5 – Finalization

- [ ] Hoàn thiện source code.
- [ ] Hoàn thiện báo cáo.
- [ ] Hoàn thiện PowerPoint.
- [ ] Chuẩn bị demo.
- [ ] Nghiệm thu và bảo vệ.

### Tiến độ phần P1 – Team Leader / System Integration (cập nhật 01/01/2027)

- [x] Review & tích hợp PR #1 (`data/network.js`, task `KSBDSVTTTD-3`) vào `main`.
- [x] Tài liệu nghiên cứu ITS, ATIS/ATMS & bản đồ số: `docs/requirements/its-research.md`.
- [x] Đề cương 7 chương, phân công & quy ước kho: `docs/requirements/project-outline.md`.
- [x] Thiết kế kiến trúc & interface contract: `docs/diagrams/architecture.md`.
- [x] Kế hoạch thực nghiệm & đánh giá hiệu năng: `docs/experiments/experiment-plan.md`.
- [x] Application Controller: `js/app.js` (kết nối chọn điểm/thuật toán/mục tiêu, cảnh báo thiếu điểm, nêu rõ BFS chỉ tối ưu số cạnh).
- [x] Adapter tích hợp dự phòng P1: `js/p1-fallback.js` (chạy BFS/Dijkstra/A*, kịch bản S0–S4, mô phỏng từng bước, bản đồ SVG & biểu đồ khi P2–P6 còn stub).
- [x] Result Analysis & Comparison: `js/comparison.js`.
- [x] Giao diện điều khiển & bố cục: `index.html`, `css/style.css` (giữ đủ ID DOM cho P2).
- [x] Kiểm thử tích hợp: `tests/integration-tests.js` (28/28 test PASS — bao gồm 3 thuật toán, mô phỏng Start/Pause/Resume/Reset/Speed, dynamic routing giữa lượt chạy).
- [x] Tích hợp Week 3 (`KSBDSVTTTD-13`): nối các module P2–P6 vào `app.js`, điều khiển mô phỏng từng bước, hủy lượt cũ & đồng bộ bản đồ/bảng kết quả khi dữ liệu đổi giữa chừng.
- [x] Báo cáo cá nhân `.docx` Chương 1: `docs/report/KSBDSVTTTD-7_P1_Chuong1_BaoCaoCaNhan.docx`.
- [x] Bản nháp báo cáo tổng hợp chương 1–5 & hướng dẫn thao tác demo v0.5: `docs/report/KSBDSVTTTD-13_P1_BaoCaoTongHop_Tuan1-3.docx`, `docs/report/demo-v0.5-huong-dan.md`.
- [ ] Chốt tọa độ `x, y` chính thức với P5 khi P5 hoàn thiện `heuristic.js`.
- [ ] P2–P6 thay thế dần các module stub bằng cài đặt thật (P1 fallback tự động nhường chỗ khi module thật sẵn sàng).

---

## 11. Hướng dẫn chạy thử

### Cách 1 — Live Server trong VS Code (khuyến nghị)
1. Mở thư mục dự án `SmartRoute-ITS` trong Visual Studio Code.
2. Cài extension **Live Server** (nếu chưa có).
3. Mở `index.html` → chọn **Open with Live Server**.
4. Trình duyệt tự mở ứng dụng tại `http://127.0.0.1:5500/index.html`.

### Cách 2 — Python HTTP Server
Mở terminal tại thư mục gốc dự án:
```bash
python -m http.server 8000
```
Sau đó mở trình duyệt tại: `http://localhost:8000/`

### Chạy kiểm thử tự động bằng Node.js
```bash
node tests/integration-tests.js
```
Kết quả kỳ vọng: toàn bộ test PASS (dữ liệu mạng, heuristic admissible, Comparison, `app.js` và các thuật toán BFS/Dijkstra/A*).

### Hướng dẫn thao tác nhanh
1. Chọn **Điểm xuất phát** (mặc định `A`), **Điểm đến** (mặc định `F`), **Tiêu chí tối ưu** (`Khoảng cách (km)` / `Thời gian (phút)`), **Thuật toán** (`BFS`, `Dijkstra`, `A*`) và **Kịch bản giao thông** (`S0–S4`).
2. Bấm **Bắt đầu** để chạy thuật toán và phát từng bước trên bản đồ:
   - Nút **Tạm dừng / Tiếp tục** giữ nguyên bước hiện tại;
   - Thanh **Tốc độ mô phỏng (ms/bước)** đổi tốc độ phát mà không làm thay đổi tuyến đường/kết quả;
   - Nút **Đặt lại** xóa toàn bộ dấu cũ trên bản đồ và bảng kết quả.
3. Đổi kịch bản giao thông hoặc đóng/mở đường giữa lượt chạy: lượt mô phỏng cũ bị hủy và bản đồ/bảng kết quả tự cập nhật lại tuyến tối ưu mới.
4. Bấm **So sánh BFS / Dijkstra / A\*** để chạy cả 3 thuật toán trên cùng tiêu chí, xem bảng so sánh và biểu đồ trên `#chart-canvas`.
5. Lưu ý: **BFS chỉ tối ưu số cạnh** (không tối ưu khoảng cách/thời gian) — giao diện sẽ hiển thị cảnh báo và vẫn tính tổng km/phút thực tế của tuyến BFS tìm được.

---

## 12. Dữ liệu mô phỏng mẫu

Mạng lưới giao thông giả lập gồm 6 đỉnh và 9 cạnh có hướng.

```mermaid
graph LR
    A((A)) -->|4 km| B((B))
    A -->|2 km| C((C))
    C -->|1 km| B
    B -->|5 km| D((D))
    B -->|6 km| E((E))
    C -->|8 km| D
    C -->|7 km| E
    D -->|2 km| F((F))
    E -->|3 km| F
```

### Dữ liệu đoạn đường

| ID | From | To | Distance | Speed |
|---|---|---|---|---|
| R01 | A | B | 4 km | 40 km/h |
| R02 | A | C | 2 km | 40 km/h |
| R03 | C | B | 1 km | 30 km/h |
| R04 | B | D | 5 km | 50 km/h |
| R05 | B | E | 6 km | 40 km/h |
| R06 | C | D | 8 km | 40 km/h |
| R07 | C | E | 7 km | 60 km/h |
| R08 | D | F | 2 km | 40 km/h |
| R09 | E | F | 3 km | 60 km/h |

### Kết quả tính toán kỳ vọng

| Thuật toán | Tuyến đường | Khoảng cách | Thời gian |
|---|---|---|---|
| BFS theo thứ tự cạnh mẫu | A-B-D-F | 11 km | 15 phút |
| Dijkstra theo khoảng cách | A-C-B-D-F | 10 km | 14 phút |
| A* theo khoảng cách | A-C-B-D-F | 10 km | 14 phút |
| Dijkstra theo thời gian | A-C-E-F | 12 km | 13 phút |
| A* theo thời gian | A-C-E-F | 12 km | 13 phút |

Các kết quả trên được tính toán thủ công và sử dụng
làm cơ sở kiểm chứng chương trình.

---

## 13. Tài liệu tham khảo

- Giáo trình Hệ thống Giao thông Thông minh – TS. Văn Hồng Tấn.
- Lecture 00 – Tổng quan học phần ITS.
- Lecture 02 – Hệ thống quan trắc giao thông.
- Lecture 03 – Quản lý sự cố giao thông.
- Lecture 04 – Tín hiệu đèn thông minh và mô phỏng giao thông.
- Lecture 05 – Hệ thống giao thông công cộng thông minh.
- Traffic Detector Handbook, Third Edition, Volume I (2006).
- Traffic Detector Handbook, Third Edition, Volume II (2006).
- OpenStreetMap Wiki.
- Các tài liệu nghiên cứu về thuật toán tìm đường.

---

## 14. Academic Purpose

This project is developed for educational and research
purposes as part of the Intelligent Transportation Systems
course.

The simulated road network and traffic conditions are
designed for algorithm visualization and experimental
evaluation.

---

**SmartRoute-ITS | Intelligent Transportation Systems | 2026**
