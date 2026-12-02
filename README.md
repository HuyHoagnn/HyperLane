# HyperLane — Website Thương Mại Điện Tử Thời Trang

HyperLane là nền tảng mua sắm thời trang trực tuyến full-stack được xây dựng với **Next.js 16**, **Express 5**, **MySQL (Sequelize)**, tích hợp thanh toán **Stripe** và **Chatbot AI Gemini** tư vấn sản phẩm theo dữ liệu tồn kho thực tế.

---

## Công nghệ sử dụng

- **Frontend**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Redux Toolkit, Yup, Jose, Lucide React
- **Backend**: Node.js, Express 5, Sequelize ORM, MySQL2, JWT, Express Session (`express-mysql-session`), Bcrypt, Multer, Sharp, Helmet, Express Rate Limit
- **Thanh toán & AI**: Stripe API + Webhook, Google Gemini AI (`@google/genai`)

---

## Tính năng chính

### Dành cho Khách hàng
- **Trang chủ & Danh mục sản phẩm**: Hiển thị sản phẩm nổi bật, tìm kiếm, lọc theo danh mục/mức giá, sắp xếp và phân trang (`/sanpham`, `/sanpham/[slug]`).
- **Biến thể sản phẩm**: Hỗ trợ chọn size, màu sắc, kiểm tra tồn kho theo từng biến thể.
- **Giỏ hàng thông minh**: Lưu trữ và đồng bộ giỏ hàng qua Redux Toolkit + `localStorage` theo từng tài khoản.
- **Thanh toán đa phương thức**: Hỗ trợ thanh toán khi nhận hàng (COD) và thanh toán trực tuyến qua **Stripe** (kèm xác nhận Webhook).
- **Tài khoản & Đánh giá**: Đăng ký, đăng nhập (JWT + Session), cập nhật thông tin cá nhân (`/profile`) và gửi đánh giá sản phẩm.
- **Chatbot AI Gemini**: Trợ lý ảo góc màn hình (`HyperLane AI`) tư vấn sản phẩm, giá bán, tồn kho thực tế từ MySQL và gắn link điều hướng trực tiếp tới trang chi tiết sản phẩm.
- **Giao diện**: Hỗ trợ chuyển đổi Dark / Light mode, thiết kế responsive.

### Dành cho Quản trị viên (`/admin`)
- **Bảo vệ phân quyền**: Kiểm tra JWT ở Next.js Middleware (`middleware.ts`) và xác thực vai trò `admin` ở Backend (`authenticateToken`, `authorizeRole`).
- **Dashboard thống kê**: Theo dõi doanh thu tổng, doanh thu theo tháng, số lượng tồn kho, cảnh báo sản phẩm sắp hết hàng và trạng thái đơn hàng.
- **Quản lý Sản phẩm, Danh mục & Đơn hàng**: Thêm/sửa/ẩn sản phẩm (kèm upload & tối ưu ảnh bằng Sharp), quản lý danh mục và cập nhật trạng thái đơn hàng.

---

## Cấu trúc thư mục

```text
finalProject/
├── backend/          # Express API, Sequelize models, controllers, routes, middlewares
├── database/         # File SQL khởi tạo cơ sở dữ liệu (hyperlaneDB.sql)
└── frontend/         # Ứng dụng Next.js (App Router, Redux store, components)
```

---

## Hướng dẫn cài đặt & chạy local

### 1. Cơ sở dữ liệu
Import file `database/hyperlaneDB.sql` vào MySQL.

### 2. Backend
```bash
cd backend
npm install
# Cấu hình file .env (DB_HOST, DB_PORT, DB_USERNAME, DB_PASSWORD, DB_DATABASE, JWT_SECRET, SESSION_SECRET, STRIPE_SECRET_KEY, GEMINI_API_KEY, FRONTEND_URL)
npm start
```
Backend mặc định chạy tại `http://localhost:3001`.

### 3. Frontend
```bash
cd frontend
npm install
# Cấu hình file .env (NEXT_PUBLIC_API_BASE=http://localhost:3001, JWT_SECRET)
npm run dev
```
Frontend mặc định chạy tại `http://localhost:3000`.
