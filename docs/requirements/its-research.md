# Nghiên cứu ITS và bản đồ số trong SmartRoute-ITS

> **Người thực hiện:** P1 — Nguyễn Ngọc Lâm Tuấn (Team Leader, ITS, System Integration)
> **Dự án:** SmartRoute-ITS — Khảo sát bản đồ số và thuật toán tìm đường trong Hệ thống Giao thông Thông minh (ITS)

## Mục lục

1. [Tổng quan về ITS](#1-tổng-quan-về-its)
2. [Bản đồ số và các khái niệm nền tảng](#2-bản-đồ-số-và-các-khái-niệm-nền-tảng)
3. [So sánh các nền tảng bản đồ](#3-so-sánh-các-nền-tảng-bản-đồ)
4. [Ứng dụng của ITS và bản đồ số](#4-ứng-dụng-của-its-và-bản-đồ-số)
5. [Liên hệ với SmartRoute-ITS](#5-liên-hệ-với-smartroute-its)
6. [Tài liệu tham khảo](#6-tài-liệu-tham-khảo)

---

## 1. Tổng quan về ITS

**Intelligent Transportation Systems (ITS) — Hệ thống Giao thông Thông minh** là tổng hợp các công nghệ truyền thông, điều khiển, điện tử và khoa học dữ liệu được ứng dụng vào mạng lưới giao thông nhằm:

- Giảm ùn tắc và tai nạn.
- Tăng hiệu quả khai thác hạ tầng hiện có.
- Cải thiện trải nghiệm di chuyển của người tham gia giao thông.
- Cung cấp thông tin thời gian thực cho cơ quan quản lý và người dùng.

Trong kiến trúc ITS, **bản đồ số (Digital Map)** đóng vai trò lớp nền dữ liệu không gian: nó chuyển thế giới thực thành mạng lưới nút–cạnh có thuộc tính, cho phép định vị, tìm đường, mô phỏng giao thông và hiển thị kết quả trực quan.

Các thành phần điển hình của một hệ thống ITS:

| Thành phần | Vai trò |
|---|---|
| Cảm biến / nguồn dữ liệu | Thu thập lưu lượng, tốc độ, sự cố, vị trí GPS |
| Bản đồ số / GIS | Biểu diễn mạng lưới đường, thuộc tính và vị trí |
| Bộ máy định tuyến | Tính tuyến đường tối ưu theo tiêu chí (khoảng cách, thời gian) |
| Mô phỏng giao thông | Mô hình hóa ùn tắc, đóng đường, sự cố |
| Giao diện người dùng | Hiển thị bản đồ, tuyến đường, thông tin và biểu đồ |
| Phân tích & đánh giá | So sánh thuật toán, đánh giá hiệu năng và hiệu quả |

---

## 2. Bản đồ số và các khái niệm nền tảng

### 2.1. Digital Map (Bản đồ số)

Bản đồ số là mô hình số hóa của không gian địa lý, lưu trữ các đối tượng như điểm (POI, nút giao), đường (cạnh), vùng (khu vực) cùng thuộc tính và quan hệ topo. Trong ITS, bản đồ số thường được biểu diễn dưới dạng **đồ thị có hướng, có trọng số**: nút là giao lộ/điểm dừng, cạnh là đoạn đường với các thuộc tính như chiều dài, tốc độ, số làn, trạng thái đóng/mở.

### 2.2. Raster và Vector

| Tiêu chí | Raster | Vector |
|---|---|---|
| Cách biểu diễn | Lưới điểm ảnh (pixel) | Đối tượng hình học: điểm, đường, đa giác |
| Ưu điểm | Đơn giản, phù hợp ảnh vệ tinh, bề mặt liên tục | Chính xác, co giãn không vỡ, dễ truy vấn thuộc tính |
| Nhược điểm | Nặng khi phóng to, khó chỉnh sửa từng đối tượng | Phức tạp khi mô hình bề mặt liên tục |
| Trong SmartRoute-ITS | Không dùng trực tiếp | Dùng SVG để vẽ nút/cạnh từ dữ liệu vector |

### 2.3. GIS (Geographic Information System)

GIS là hệ thống quản lý, phân tích và hiển thị dữ liệu địa lý có tham chiếu tọa độ. GIS cung cấp:

- Lưu trữ và truy vấn không gian (điểm gần nhất, đoạn đường nằm trong vùng...).
- Phân tích mạng lưới (tìm đường, vùng phục vụ, khoảng cách).
- Hiển thị nhiều lớp bản đồ (đường, giao thông, sự cố).

### 2.4. GPS (Global Positioning System)

GPS là hệ thống định vị toàn cầu dùng vệ tinh để xác định vị trí (kinh độ, vĩ độ, độ cao) và thời gian. Trong ITS, GPS cung cấp dữ liệu vị trí phương tiện theo thời gian thực, là đầu vào cho định vị, theo dõi lộ trình và ước lượng thời gian di chuyển.

### 2.5. Map Matching

Dữ liệu GPS thô có sai số và không nằm chính xác trên tim đường. **Map Matching** là quá trình ánh xạ chuỗi điểm GPS vào các cạnh/nút của mạng lưới đường trên bản đồ số, từ đó xác định phương tiện đang đi trên đoạn đường nào và theo hướng nào.

### 2.6. Geographic Coordinates (Tọa độ địa lý)

Tọa độ địa lý biểu diễn vị trí trên Trái Đất bằng kinh độ (longitude) và vĩ độ (latitude), thường dùng hệ WGS84. Trong mô phỏng SmartRoute-ITS, để đơn giản hóa, tọa độ được quy đổi thành mặt phẳng `(x, y)` với đơn vị km — đủ để minh họa cấu trúc topo và heuristic Euclid.

### 2.7. Road Network Topology (Topology mạng lưới đường)

Topology mô tả quan hệ kết nối giữa các đoạn đường và nút giao, bỏ qua hình học chính xác. Trong SmartRoute-ITS, topology được biểu diễn bằng:

- Tập đỉnh `NODES` (A–F).
- Tập cạnh có hướng `ROADS` (R01–R09) với `from`, `to`, `distanceKm`, `speedKmh`, `closed`.
- Danh sách kề và ma trận kề dựng từ dữ liệu trên.

---

## 3. So sánh các nền tảng bản đồ

| Nền tảng | Ưu điểm | Nhược điểm | Khả năng áp dụng cho SmartRoute-ITS |
|---|---|---|---|
| **Google Maps** | Dữ liệu toàn cầu, giao diện tốt, API định tuyến/geocoding mạnh | Cần API key, giới hạn chi phí/truy vấn, khó tùy biến thuật toán nội bộ | Tham khảo cách trình bày và trải nghiệm người dùng; không dùng trực tiếp trong mô phỏng |
| **OpenStreetMap (OSM)** | Mã nguồn mở, dữ liệu mở, cộng đồng lớn, miễn phí | Chất lượng dữ liệu không đồng đều, cần công cụ xử lý dữ liệu | Nguồn dữ liệu mở tham khảo cho bài toán mạng lưới thực tế |
| **Waze** | Dữ liệu giao thông cộng đồng theo thời gian thực, cảnh báo sự cố tốt | Phụ thuộc cộng đồng, ít mở cho nghiên cứu thuật toán | Tham khảo ý tưởng báo cáo sự cố và định tuyến động |
| **Mapbox** | SDK bản đồ/SVG/WebGL mạnh, tùy biến giao diện cao, có API định tuyến | Cần tài khoản/API key, giới hạn hạn mức miễn phí | Tham khảo cách trực quan hóa tuyến đường và bản đồ tương tác |

**Kết luận lựa chọn cho SmartRoute-ITS:** Dự án là mô phỏng học thuật chạy hoàn toàn phía trình duyệt bằng HTML/CSS/JavaScript và SVG, không phụ thuộc API ngoài. Do đó nhóm dùng dữ liệu mạng lưới giả lập nhỏ (`data/network.js`) và tự vẽ bản đồ bằng SVG để minh họa thuật toán.

---

## 4. Ứng dụng của ITS và bản đồ số

| Ứng dụng | Mô tả | Liên hệ trong SmartRoute-ITS |
|---|---|---|
| **Traffic Surveillance** | Quan trắc lưu lượng, tốc độ, mật độ giao thông qua cảm biến/camera | Ghi nhận trạng thái `closed`, `speedKmh` của từng đường |
| **Traffic Congestion** | Phát hiện và mô phỏng ùn tắc | Kịch bản giảm tốc độ/tăng trọng số thời gian trên một số đoạn |
| **Traffic Incident Management** | Quản lý sự cố, đóng đường, điều hướng tránh | Kịch bản `closed: true` và tự động tìm lại tuyến đường |
| **Dynamic Routing** | Tìm đường lại khi điều kiện giao thông thay đổi | Khi người dùng đổi kịch bản/đóng đường, chạy lại thuật toán |
| **Travel Time Estimation** | Ước lượng thời gian di chuyển | Công thức `travelMinutes = 60 × distanceKm / speedKmh` |
| **Route Optimization** | Tối ưu tuyến theo khoảng cách hoặc thời gian | So sánh BFS, Dijkstra, A* theo tiêu chí `distance` và `time` |

---

## 5. Liên hệ với SmartRoute-ITS

SmartRoute-ITS mô phỏng bài toán tìm đường trên mạng lưới giao thông nhỏ gồm **6 nút A–F** và **9 đường một chiều R01–R09**:

- Trọng số theo **khoảng cách**: `distanceKm` (km).
- Trọng số theo **thời gian**: `travelMinutes = 60 × distanceKm / speedKmh` (phút).
- Các thuật toán được mô phỏng: **BFS** (duyệt theo bề rộng), **Dijkstra** (đường ngắn nhất theo trọng số), **A\*** (tối ưu với heuristic Euclid).
- Kết quả kỳ vọng cho `A → F`:
  - BFS theo thứ tự cạnh mẫu: `A-B-D-F` — 11 km, 15 phút.
  - Dijkstra/A* theo khoảng cách: `A-C-B-D-F` — 10 km, 14 phút.
  - Dijkstra/A* theo thời gian: `A-C-E-F` — 12 km, 13 phút.
- Khi có kịch bản giao thông (đóng đường, ùn tắc), trọng số thay đổi và hệ thống thực hiện **dynamic routing** để tìm lại tuyến đường tối ưu.

Vai trò của P1 trong phần nghiên cứu này là tổng hợp bối cảnh ITS, xác định yêu cầu hệ thống, thiết kế kiến trúc tích hợp các module P2–P6 và chuẩn bị kế hoạch thực nghiệm/so sánh thuật toán.

---

## 6. Tài liệu tham khảo

- Giáo trình Hệ thống Giao thông Thông minh – TS. Văn Hồng Tấn.
- Lecture 00 – Tổng quan học phần ITS.
- Lecture 02 – Hệ thống quan trắc giao thông.
- Lecture 03 – Quản lý sự cố giao thông.
- Lecture 04 – Tín hiệu đèn thông minh và mô phỏng giao thông.
- Lecture 05 – Hệ thống giao thông công cộng thông minh.
- Traffic Detector Handbook, Third Edition, Volume I (2006).
- Traffic Detector Handbook, Third Edition, Volume II (2006).
- OpenStreetMap Wiki. https://wiki.openstreetmap.org
- Tài liệu tham khảo trong `README.md` mục 13 của repo SmartRoute-ITS.
