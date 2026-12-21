# Hệ thống quản lý thi sát hạch

Nền tảng fullstack dùng chung một codebase, tổ chức theo Modular Monolith với Next.js App Router, TypeScript strict, Tailwind CSS, shadcn/ui, PostgreSQL và Prisma ORM.

**Đội triển khai VPS xem [DEPLOY.md](DEPLOY.md)** để cài mới từ Git, tạo ADMIN, kiểm tra HTTPS và sao lưu. Các lệnh npm và Compose mặc định phía dưới dành cho máy phát triển.

Ứng dụng quản lý tài khoản, danh mục, câu hỏi, phòng thi, thí sinh và kết quả. Cấu trúc dữ liệu được định nghĩa trong [Prisma schema](prisma/schema.prisma).

## Xác thực và phân quyền

- Auth.js (`next-auth`) Credentials Provider, JWT Session Strategy, không dùng bảng session.
- Đăng nhập tại `/login` để truy cập khu vực quản trị.
- JWT và cookie phiên có thời hạn 8 giờ. Cookie là HttpOnly, SameSite=Lax và chỉ bật Secure ở production.
- Trang và API được bảo vệ đọc lại `is_active` cùng vai trò từ Database. Proxy chỉ là lớp chuyển hướng bổ sung cho `/admin`, không thay thế kiểm tra phía Server.
- `/api/auth/me` trả thông tin tài khoản an toàn khi đã đăng nhập, HTTP 401 khi chưa đăng nhập hoặc tài khoản bị vô hiệu hóa.
- `/api/auth/admin` kiểm tra quyền ADMIN tối thiểu: HTTP 401 nếu chưa xác thực, 403 nếu không đủ quyền.
- Quản lý tài khoản được tách thành trang tổng quan, tạo và chỉnh sửa riêng; người dùng có trang hồ sơ cá nhân riêng với số điện thoại không bắt buộc.
- Quản trị viên có thể tự đổi mật khẩu tại `/admin/account/password`; thao tác yêu cầu mật khẩu hiện tại và mật khẩu mới được băm bằng bcrypt. Mỗi lần tự đổi hoặc quản trị viên đặt lại mật khẩu tài khoản khác sẽ thu hồi mọi phiên đăng nhập của tài khoản đó; người tự đổi cần đăng nhập lại. Sau lần triển khai bổ sung cơ chế này, các phiên đã tạo từ phiên bản cũ cũng sẽ cần đăng nhập lại.
- Đặt lại mật khẩu tài khoản khác được thực hiện tại trang riêng từ màn hình chỉnh sửa tài khoản. Quản trị viên phải nhập mật khẩu hiện tại của chính mình, mật khẩu mới và xác nhận; thao tác không thực hiện được nếu thiếu xác minh này.
- OFFICER không có quyền `manage_users` và `manage_questions`. Với quyền phòng thi, ADMIN được toàn quyền; OFFICER chỉ được phép trên phòng có `created_by` trùng tài khoản của mình. Schema hiện chưa có dữ liệu phân công riêng để xác định phòng được phân công ngoài `created_by`.

### Tạo tài khoản ADMIN

Cấu hình `AUTH_SECRET` và `NEXTAUTH_URL` trong `.env`. Secret cần ít nhất 32 ký tự ngẫu nhiên; có thể tạo bằng `openssl rand -base64 32`.

Chạy script với thông tin tài khoản được cung cấp qua biến môi trường:

```bash
export ADMIN_USERNAME="admin"
export ADMIN_PASSWORD="replace-with-a-strong-password"
export ADMIN_FULL_NAME="Quản trị viên"
npm run auth:bootstrap-admin
unset ADMIN_PASSWORD
```

Thay toàn bộ giá trị mẫu bằng thông tin thật, không dùng mật khẩu mẫu cho tài khoản thật. Script băm mật khẩu bằng bcrypt cost 12, không ghi mật khẩu ra log, không đổi mật khẩu hoặc tạo trùng nếu username đã tồn tại. Có thể dùng `unset ADMIN_USERNAME ADMIN_FULL_NAME` sau khi hoàn tất.

### Giới hạn đăng nhập thất bại

Một cặp IP/username bị chặn 15 phút sau 5 lần thất bại; lần thành công sẽ xóa bộ đếm. Phiên development dùng Map trong bộ nhớ, có giới hạn dung lượng theo dõi và được reset khi tiến trình khởi động lại.

Cơ chế này không dùng chung được giữa nhiều instance. Trước khi triển khai production, cần cấu hình rate limit tương đương tại reverse proxy/WAF hoặc một dịch vụ chuyên dụng dùng chung, đồng thời đảm bảo proxy ghi đúng IP client.

## Yêu cầu môi trường

- Node.js 24 LTS và npm.
- Docker Engine, Docker CLI và Docker Compose v2.
- Cổng `3000` cho Next.js và `5432` cho PostgreSQL (có thể đổi qua biến môi trường).

## Khởi động development

### 1. Tạo cấu hình môi trường

```bash
cp .env.example .env
```

Thay `replace_with_local_password` bằng mật khẩu chỉ dùng cho môi trường local. Giá trị trong `DATABASE_URL` phải khớp với `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` và `POSTGRES_PORT`.

Không commit `.env` hoặc thông tin kết nối thật.

### 2. Cài dependencies và tạo Prisma Client

```bash
npm install
```

Script `postinstall` tự chạy `prisma generate`. Nếu cần tạo lại Client:

```bash
npx prisma generate
```

### 3. Khởi động PostgreSQL

```bash
docker compose up -d --wait postgres
docker compose ps
```

Áp dụng các migration đã có vào PostgreSQL development:

```bash
npx prisma migrate dev
npx prisma migrate status
```

Không chạy migration trên production bằng lệnh development này.

Kiểm tra kết nối bằng Prisma:

```bash
npm run db:check
```

Thành công khi nhận được `Script executed successfully.` Lệnh chỉ chạy `SELECT 1`, không tạo bảng hay thay đổi dữ liệu.

### 4. Khởi động ứng dụng

```bash
npm run dev
```

Mở [http://localhost:3000](http://localhost:3000).

### 5. Dừng môi trường

Dừng container PostgreSQL:

```bash
docker compose stop
```

Xóa container và network nhưng giữ volume dữ liệu:

```bash
docker compose down
```

Không dùng `docker compose down -v` nếu cần giữ dữ liệu local.

## Kiểm tra chất lượng

```bash
npm run lint
npm run typecheck
npm run format:check
npm run build
```

## Tự động cập nhật trạng thái phòng thi

Next.js Node.js server đồng bộ trạng thái phòng mỗi 15 giây: chuyển phòng đang
mở sang đang thi khi tới giờ bắt đầu, và đóng mọi phòng chưa đóng khi tới giờ
kết thúc. Việc đồng bộ cũng chạy khi server khởi động lại. Tính năng này cần
ứng dụng chạy trên tiến trình Node.js liên tục; môi trường serverless cần cấu
hình cron/job bên ngoài.

Tự động format mã nguồn:

```bash
npm run format
```

Kiểm tra cấu hình Prisma:

```bash
npx prisma validate
```

## Biến môi trường

- `POSTGRES_DB`: tên Database local.
- `POSTGRES_USER`: user PostgreSQL local.
- `POSTGRES_PASSWORD`: mật khẩu PostgreSQL local, không dùng giá trị mẫu cho môi trường thật.
- `POSTGRES_PORT`: cổng PostgreSQL được publish trên máy host.
- `DATABASE_URL`: chuỗi kết nối dùng bởi Prisma CLI và server Next.js.
- `AUTH_SECRET`: secret tối thiểu 32 ký tự dùng mã hóa JWT của Auth.js.
- `NEXTAUTH_URL`: URL public của ứng dụng, dùng cho Auth.js callback.
- `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `ADMIN_FULL_NAME`: chỉ cung cấp khi chạy script tạo ADMIN; không lưu thông tin thật vào Git.

`.env.example` chỉ chứa giá trị minh họa. Mọi môi trường khác phải dùng secret riêng và không commit secret vào repository.

## Cấu trúc chính

```text
.
├── prisma/
│   ├── migrations/          # Migration khởi tạo và SQL nâng cao đã kiểm soát
│   ├── check-connection.sql # Truy vấn SELECT 1
│   └── schema.prisma        # 7 model nghiệp vụ và 3 enum
├── public/
├── src/
│   ├── app/
│   │   ├── (admin)/         # Route group cho giao diện quản trị
│   │   ├── (exam)/          # Route group cho giao diện thí sinh
│   │   ├── api/             # API Route Handlers
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   ├── shared/
│   │   └── ui/              # shadcn/ui
│   ├── generated/prisma/    # Prisma Client được tạo tự động
│   ├── hooks/
│   ├── lib/
│   │   ├── prisma.ts        # Prisma Client dùng phía server
│   │   └── utils.ts
│   ├── modules/             # Nghiệp vụ theo module
│   └── types/
├── .env.example
├── compose.yaml
├── components.json
├── eslint.config.mjs
├── next.config.ts
├── prisma.config.ts
└── tsconfig.json
```

## Nguyên tắc tổ chức

- Route Handlers chỉ điều phối request/response; nghiệp vụ và truy vấn Database đặt trong module server.
- Ưu tiên Server Components; chỉ dùng Client Components khi cần tương tác trình duyệt.
- Không import Prisma Client vào Client Components.
- Dùng shadcn/ui và Lucide React cho giao diện; shadcn/ui lấy cấu hình từ `components.json`.
- TypeScript `strict` đã bật. ESLint, Prettier và plugin format Tailwind CSS được cấu hình sẵn.

### Ảnh minh họa câu hỏi

Trong biểu mẫu câu hỏi và phương án, chọn **Ảnh minh họa → Tải ảnh từ máy**. Ảnh được lưu ngay khi tải lên và dùng chung theo nội dung. Nút **Lưu câu hỏi** ghi đường dẫn ảnh vào PostgreSQL. Hủy biểu mẫu có thể để lại tệp chưa được dùng.

Khi phát triển, ảnh nằm trong `.data/question-images/`. Khi triển khai, đặt `QUESTION_IMAGE_DIR=/var/lib/cccd/question-images` cho tiến trình Next.js và cấp quyền đọc, ghi thư mục này cho tài khoản chạy ứng dụng. Nếu chạy Next.js trong Docker, mount một volume cố định vào đường dẫn đó. Các instance phục vụ cùng ứng dụng cần dùng chung thư mục ảnh.

Nếu chuyển dữ liệu từ máy phát triển, sao chép cả nội dung thư mục ảnh sang `QUESTION_IMAGE_DIR` cùng với việc chuyển PostgreSQL. Sao lưu cả hai khi vận hành. Nếu dùng Nginx, đặt `client_max_body_size 5m;` cho ứng dụng để nhận được ảnh tới 4 MB.
