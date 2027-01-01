# Nghiên cứu ITS, ATIS/ATMS và bản đồ số trong SmartRoute-ITS

> **Người thực hiện:** P1 — Nguyễn Ngọc Lâm Tuấn (Team Leader, ITS, System Integration)  
> **Dự án:** SmartRoute-ITS — Khảo sát bản đồ số và thuật toán tìm đường trong Hệ thống Giao thông Thông minh (ITS)  
> **Cập nhật:** 01/01/2027 (hoàn thiện Chương 1 & vai trò ATIS)

## Mục lục

1. [Tổng quan về ITS, ATIS và ATMS](#1-tổng-quan-về-its-atis-và-atms)
2. [Bản đồ số và các khái niệm nền tảng](#2-bản-đồ-số-và-các-khái-niệm-nền-tảng)
3. [So sánh các nền tảng bản đồ](#3-so-sánh-các-nền-tảng-bản-đồ)
4. [Ứng dụng của ITS và bản đồ số](#4-ứng-dụng-của-its-và-bản-đồ-số)
5. [Liên hệ với SmartRoute-ITS](#5-liên-hệ-với-smartroute-its)
6. [Câu hỏi nghiên cứu và tiêu chí so sánh](#6-câu-hỏi-nghiên-cứu-và-tiêu-chí-so-sánh)
7. [Câu hỏi vấn đáp chuẩn bị báo cáo](#7-câu-hỏi-vấn-đáp-chuẩn-bị-báo-cáo)
8. [Tài liệu tham khảo](#8-tài-liệu-tham-khảo)

---

## 1. Tổng quan về ITS, ATIS và ATMS

**Intelligent Transportation Systems (ITS) — Hệ thống Giao thông Thông minh** là tổng hợp các công nghệ truyền thông, điều khiển, điện tử và khoa học dữ liệu được ứng dụng vào mạng lưới giao thông nhằm:

- Giảm ùn tắc và tai nạn.
- Tăng hiệu quả khai thác hạ tầng hiện có.
- Cải thiện trải nghiệm di chuyển của người tham gia giao thông.
- Cung cấp thông tin thời gian thực cho cơ quan quản lý và người dùng.

Trong kiến trúc ITS hiện đại (theo Lecture 00 và Giáo trình Hệ thống Giao thông Thông minh — TS. Văn Hồng Tấn, trang 1–6), hệ thống thường chia thành các nhánh chức năng chính:

| Nhánh chức năng | Tên đầy đủ | Mục tiêu chính | Liên hệ bài toán SmartRoute-ITS |
|---|---|---|---|
| **ATMS** | Advanced Traffic Management System | Quan trắc, điều phối luồng giao thông, phát hiện sự cố, điều khiển đèn tín hiệu, đóng/mở làn | Mô phỏng trạng thái giao thông (tốc độ, đóng đường), cập nhật trọng số động và tự động tìm lại tuyến (Dynamic Routing) |
| **ATIS** | Advanced Traveler Information System | Cung cấp thông tin lộ trình, thời gian dự kiến, tình trạng ùn tắc cho người tham gia giao thông để ra quyết định | Hiển thị tuyến đường đề xuất, so sánh tuyến theo khoảng cách/thời gian, cảnh báo đường đóng/ùn tắc trên bản đồ số |
| **AVCS / CVO** | Advanced Vehicle Control & Commercial Vehicle Operations | Điều khiển phương tiện, giám sát đội xe | Tham khảo nền tảng định vị GPS, Map Matching |

**Vai trò của hệ thống dẫn đường (Route Guidance) trong ATIS:**
- Chuyển dữ liệu thời gian thực từ ATMS (tốc độ từng đoạn, sự cố, đóng đường) thành thông tin có thể hành động cho tài xế.
- Tính toán tuyến tối ưu theo tiêu chí người dùng chọn (ngắn nhất theo khoảng cách hoặc nhanh nhất theo thời gian).
- Trực quan hóa tuyến đường, thời gian dự kiến và phương án thay thế trên bản đồ số; khi dữ liệu giao thông thay đổi, hệ thống cần tính lại tuyến (dynamic routing).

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
- Các thuật toán được mô phỏng: **BFS** (duyệt theo bề rộng — chỉ tối ưu số cạnh), **Dijkstra** (đường ngắn nhất theo trọng số), **A\*** (tối ưu với heuristic Euclid admissible).
- Kết quả kỳ vọng cho `A → F`:
  - BFS theo thứ tự cạnh mẫu: `A-B-D-F` — 11 km, 15 phút.
  - Dijkstra/A* theo khoảng cách: `A-C-B-D-F` — 10 km, 14 phút.
  - Dijkstra/A* theo thời gian: `A-C-E-F` — 12 km, 13 phút.
- Khi có kịch bản giao thông (đóng đường, ùn tắc), trọng số thay đổi và hệ thống thực hiện **dynamic routing** để tìm lại tuyến đường tối ưu; nếu đang mô phỏng từng bước mà dữ liệu thay đổi, lượt cũ bị hủy và bảng kết quả/bản đồ cập nhật đồng bộ.

Vai trò của P1 trong phần nghiên cứu này là tổng hợp bối cảnh ITS/ATIS/ATMS, xác định yêu cầu hệ thống, thiết kế kiến trúc tích hợp các module P2–P6 và chuẩn bị kế hoạch thực nghiệm/so sánh thuật toán.

---

## 6. Câu hỏi nghiên cứu và tiêu chí so sánh

### Câu hỏi nghiên cứu
1. Bản đồ số biểu diễn mạng lưới giao thông như thế nào và đóng vai trò gì trong ATIS/ATMS?
2. Trên cùng mạng lưới có hướng, BFS, Dijkstra và A* khác nhau ra sao về nguyên lý tối ưu, số đỉnh duyệt và thời gian thực thi?
3. Khi giao thông thay đổi (ùn tắc giảm tốc độ hoặc đóng đường), trọng số và tuyến đề xuất thay đổi thế nào theo từng tiêu chí?

### Tiêu chí so sánh
- **Tính đúng đắn:** tuyến tối ưu theo khoảng cách (km) và theo thời gian (phút) đối chiếu bảng kỳ vọng `README.md` mục 12.
- **Hiệu năng:** thời gian thực thi (`elapsedMs`) và số đỉnh đã duyệt (`visitedCount`).
- **Chất lượng tuyến:** tổng khoảng cách (`distanceKm`), tổng thời gian (`timeMin`), số cạnh.
- **Khả năng thích ứng:** kết quả khi chạy các kịch bản `S0–S4` (bình thường, đóng R04, ùn tắc R02, kết hợp, mất kết nối).

---

## 7. Câu hỏi vấn đáp chuẩn bị báo cáo

**Câu 1: ATIS khác ATMS ở điểm nào?**  
ATMS tập trung vào phía quản lý hạ tầng (quan trắc, điều tiết luồng, xử lý sự cố, tín hiệu đèn), còn ATIS cung cấp thông tin cho người tham gia giao thông để lựa chọn lộ trình và thời điểm đi lại. Trong SmartRoute-ITS, trạng thái đường (đóng/giảm tốc) đóng vai trò dữ liệu ATMS, còn tuyến đường đề xuất và thời gian dự kiến là đầu ra ATIS.

**Câu 2: Vì sao BFS không đảm bảo tối ưu khoảng cách hay thời gian?**  
BFS duyệt theo số cạnh (bề rộng), coi mọi cạnh có chi phí bằng nhau. Do đó đường BFS tìm được tối ưu về số cạnh nhưng có thể dài hơn (`A-B-D-F` dài 11 km, 15 phút so với `A-C-B-D-F` 10 km và `A-C-E-F` 13 phút).

**Câu 3: Điều kiện để heuristic của A* là admissible là gì?**  
Heuristic `h(n)` không được đánh giá cao hơn chi phí thực tối ưu từ `n` đến đích. Với dữ liệu mẫu, tọa độ `(x, y)` được chọn sao cho với mọi đường R01–R09: `euclidKm(from, to) <= distanceKm`; heuristic thời gian dùng `60 * euclidKm / MAX_SPEED_KMH` với `MAX_SPEED_KMH = 60`, đã kiểm chứng bằng test trên mọi cặp nút.

**Câu 4: Khi đóng đường R04 (B→D), kết quả tìm đường thay đổi ra sao?**  
R04 bị loại khỏi danh sách kề. Theo tiêu chí khoảng cách, tuyến `A-C-B-D-F` không còn khả dụng; Dijkstra/A* tìm tuyến thay thế (ví dụ `A-C-E-F` 12 km hoặc `A-C-D-F` 12 km tùy thứ tự cạnh) và cập nhật lại bảng kết quả, bản đồ mà không cần tải lại trang.

**Câu 5: Tại sao cần dynamic routing và hủy lượt mô phỏng cũ khi dữ liệu thay đổi giữa chừng?**  
Trong giao thông thực tế, điều kiện đường có thể thay đổi bất ngờ (sự cố, ùn tắc). Nếu đang phát từng bước theo tuyến cũ mà dữ liệu thay đổi, tiếp tục phát sẽ hiển thị thông tin sai; vì vậy hệ thống phải hủy lượt phát cũ, làm mới bản đồ và chạy lại tìm đường theo trạng thái mới.

---

## 8. Tài liệu tham khảo

- Giáo trình Hệ thống Giao thông Thông minh – TS. Văn Hồng Tấn (trang 1–6: tổng quan ITS, ATIS, ATMS).
- Lecture 00 – Tổng quan học phần ITS.
- Lecture 02 – Hệ thống quan trắc giao thông.
- Lecture 03 – Quản lý sự cố giao thông.
- Lecture 04 – Tín hiệu đèn thông minh và mô phỏng giao thông.
- Lecture 05 – Hệ thống giao thông công cộng thông minh.
- Traffic Detector Handbook, Third Edition, Volume I (2006).
- Traffic Detector Handbook, Third Edition, Volume II (2006).
- OpenStreetMap Wiki. https://wiki.openstreetmap.org
- Tài liệu tham khảo trong `README.md` mục 13 của repo SmartRoute-ITS.
