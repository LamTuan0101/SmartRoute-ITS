# Contributing to SmartRoute-ITS

## Workflow

1. Tạo nhánh riêng theo mã Task Jira: `KSBDSVTTTD-<số>-<ten-chuc-nang>` (chữ thường, gạch nối).
2. Mỗi commit phải có mã Task Jira ở đầu: `KSBDSVTTTD-<số>: <mô tả ngắn gọn>`.
3. Giữ thay đổi gọn, đúng phạm vi task và cập nhật tài liệu tương ứng.
4. Chạy kiểm thử trước khi mở PR:
   - `node tests/integration-tests.js`
   - Mở ứng dụng bằng HTTP server (Live Server / `python -m http.server 8000`) và kiểm tra trên trình duyệt.
5. Mở Pull Request theo mẫu `.github/pull_request_template.md`, ghi rõ Task Jira và kết quả kiểm thử.
6. Cập nhật trạng thái Jira (`To Do` → `In Progress` → `Done`), đính link PR/commit và báo cáo cá nhân `.docx` khi hoàn tất.

## Quy ước đặt tên & trích dẫn

- File JavaScript/CSS/HTML: chữ thường, gạch nối, đặt đúng thư mục như `README.md` mục 8.
- Tài liệu Markdown: `docs/<nhom>/<ten-tai-lieu>.md`; báo cáo Word `.docx` đặt trong `docs/report/` theo mẫu `KSBDSVTTTD-<số>_P<x>_<TenNgan>.docx`.
- Mọi nhận xét tham khảo từ giáo trình, bài giảng hoặc nền tảng bản đồ phải ghi rõ nguồn (đồng bộ `README.md` mục 13).

## Interface contract & fallback

- Interface giữa các module P1–P6 được mô tả tại `docs/diagrams/architecture.md`.
- Không phá vỡ các export hiện có (`NODES`, `ROADS`, `network`, `Graph`, `bfs`, `dijkstra`, `astar`, `zeroHeuristic`, `TrafficSimulation`, `SimulationController`, `Comparison`, `initializeMap`, các hàm điều khiển trong `js/app.js`).
- Khi module P2–P6 còn stub, `js/p1-fallback.js` cung cấp adapter dự phòng của P1 để ứng dụng vẫn chạy được; khi module thật được triển khai, `js/app.js` tự động ưu tiên module thật.
