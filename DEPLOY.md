# Cài mới CCCD trên một VPS

Bản cài tạo PostgreSQL 18 trống, chạy Prisma migrations và phục vụ Next.js qua Caddy. Docker Compose tạo ADMIN đầu tiên khi bảng người dùng trống. Mã nguồn không kèm mật khẩu dạng rõ, đề thi, ảnh tải lên hay dữ liệu thí sinh từ máy phát triển.

## Trước khi chạy

- Dùng Linux có Bash, Git, OpenSSL, curl, Docker Engine với BuildKit và plugin Docker Compose hỗ trợ `up --wait`. Kiểm tra bằng `docker info` và `docker compose version`. Node.js và PostgreSQL chạy trong Docker.
- Cấp quyền đọc repo cho máy triển khai. Máy cần tải được image Docker, gói Debian, npm, Prisma và Google Fonts khi build.
- Trỏ DNS A về IP VPS. Nếu có AAAA, kiểm tra cả IPv6. Dành TCP 80 và 443 cho Caddy, UDP 443 tùy chọn cho HTTP/3. Nếu có proxy đang chiếm cổng, cần thống nhất cách kết nối trước khi chạy. Đăng nhập production dùng cookie Secure và cần HTTPS.
- Dùng một project `cccd-production` trên máy. Kiểm tra `docker compose ls -a` và `docker volume ls` để tránh dùng nhầm dữ liệu cũ. Thực hiện trong shell không có biến môi trường trùng tên với cấu hình production hoặc `COMPOSE_PROJECT_NAME`.

## Cài lần đầu

Thay URL Git và tên miền mẫu bằng giá trị thật. Chạy từng lệnh và dừng nếu có lỗi.

```bash
git clone 'URL_REPO' cccd
cd cccd
bash scripts/production.sh init thi.example.org
docker compose --env-file .env.production up -d --build --wait
```

- `init` tạo `.env.production` quyền 600 với hai bí mật ngẫu nhiên riêng. Sao lưu file vào kho bí mật. Lệnh từ chối ghi đè. Khi cần sửa thủ công, xem `.env.production.example` và dùng mật khẩu database dạng hex để ghép URL.
- `.env.production` chứa `COMPOSE_FILE=compose.production.yaml` để chọn đúng cấu hình. Nếu dùng file môi trường cũ, thêm dòng này hoặc chỉ định `-f compose.production.yaml` trước `up`. Lệnh `docker compose up` thiếu `--env-file` dùng cấu hình phát triển.
- Compose build image, đợi PostgreSQL, chạy migrations rồi khởi động ứng dụng và Caddy. Nếu cần kiểm tra và nạp lại Caddyfile khi cấu hình proxy thay đổi, dùng `bash scripts/production.sh deploy` thay cho lệnh Compose.
- Container `migrate` chạy `scripts/first-admin.sql` sau migrations, trước khi ứng dụng khởi động. Đăng nhập tại `/login` bằng **admingats** (Quản trị viên) và mật khẩu tạm nhận riêng từ chủ dự án. Giới hạn truy cập trong lúc cài đặt và **đổi mật khẩu ngay** tại `/admin/account/password` trước khi cho phép truy cập rộng rãi. Các bản cài mới dùng chung mật khẩu ban đầu. Git chứa bản băm bcrypt. Nếu bảng users có bất kỳ dòng nào, kể cả tài khoản đã vô hiệu hóa hoặc xóa mềm, script bỏ qua. Nếu xóa sạch bảng rồi deploy lại, tài khoản mặc định sẽ được tạo lại.
- Khi cần tạo thêm ADMIN, chạy `bash scripts/production.sh admin`. Lệnh yêu cầu tên đăng nhập từ 3 ký tự (chữ Latin không dấu, số, dấu chấm, gạch dưới hoặc gạch ngang), họ tên và mật khẩu từ 12 ký tự. Mật khẩu ẩn khi gõ. Nếu tên đã tồn tại, script giữ nguyên tài khoản. Bàn giao mật khẩu qua kênh riêng.

## Nghiệm thu và chẩn đoán

```bash
docker compose --env-file .env.production ps -a
docker compose --env-file .env.production logs --tail=100 migrate app caddy
curl -fsS -o /dev/null -w '%{http_code}\n' https://thi.example.org/login
```

Mong đợi `postgres` và `app` healthy, `migrate` kết thúc mã 0, `caddy` đang chạy và trang đăng nhập trả 200. Caddy có thể cần thời gian cấp chứng chỉ. Đăng nhập ADMIN, kiểm tra danh sách phòng thi và tải mẫu Excel. Trang `/thi` dành cho thí sinh.

- Nếu HTTPS lỗi, kiểm tra DNS, firewall, cổng và log Caddy. Trạng thái container chưa xác nhận chứng chỉ.
- Nếu app unhealthy, kiểm tra log migration, kết nối database và quyền ghi của UID 1001 trên volume ảnh. `/api/health` trả 204 nội bộ và bị chặn ở Caddy.
- Nếu build lỗi, kiểm tra dung lượng đĩa, RAM và kết nối tải gói/phông chữ. Sửa nguyên nhân rồi chạy lại `deploy`. Giữ nguyên file môi trường.
- Bộ đếm đăng nhập sai hiện nằm trong bộ nhớ tiến trình. Cấu hình giới hạn đăng nhập tại WAF/proxy và kiểm tra IP nguồn trước khi mở rộng truy cập. Caddyfile đi kèm chưa có giới hạn này.

## Cập nhật và sao lưu

Chọn thời gian ngoài kỳ thi vì ứng dụng và proxy có thể gián đoạn. Tạm ngừng nhập dữ liệu, ghi lại commit đang chạy rồi sao lưu khi app và PostgreSQL còn hoạt động.

```bash
git rev-parse HEAD
bash scripts/production.sh backup
git pull --ff-only
docker compose --env-file .env.production up -d --build --wait
```

Lưu cả `database.dump` và `images.tar.gz` trong cùng thư mục con của `backups/` sang nơi lưu trữ riêng có kiểm soát truy cập. Lệnh kiểm tra danh mục hai tệp. Thử khôi phục định kỳ trên máy tách biệt. Không chạy `down -v`, xóa volume hoặc tạo lại secret khi cập nhật. Nếu cần quay lui, kiểm tra tương thích schema trước khi chạy commit cũ.

## Phục hồi trên máy mới

Chỉ dùng khi cần phục hồi bản sao lưu. Checkout đúng phiên bản, khôi phục `.env.production` với quyền 600 và dùng database cùng volume ảnh trống. Cách ly truy cập cho tới khi kiểm tra xong. Thay đường dẫn bên dưới bằng thư mục backup thực.

```bash
bash scripts/restore-production-data.sh backups/THU_MUC/database.dump
bash scripts/production.sh exec -T app sh -ec 'tar -xzf - -C "$QUESTION_IMAGE_DIR"' < backups/THU_MUC/images.tar.gz
```

Script từ chối nhập vào database đã có bảng. Nếu nhập thành công nhưng build sau đó lỗi, sửa lỗi rồi chạy `deploy` và khôi phục ảnh. Tài khoản được phục hồi cùng database.
