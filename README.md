# HyperLane — Website Thương Mại Điện Tử Thời Trang

**HyperLane** là nền tảng thương mại điện tử thời trang full-stack hiện đại được xây dựng với **Next.js 16 (App Router)**, **Express 5**, **MySQL (Sequelize ORM)**, tích hợp thanh toán trực tuyến **Stripe** (kèm Webhook), và **Trợ lý AI Gemini** tư vấn sản phẩm theo dữ liệu tồn kho thực tế.

---

## Công nghệ sử dụng

| Tầng | Công nghệ |
| :--- | :--- |
| **Frontend** | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Redux Toolkit, Yup, Jose, JWT Decode, Lucide React |
| **Backend** | Node.js, Express 5, Sequelize ORM, MySQL2, JWT, Express Session (`express-mysql-session`), Bcrypt, Multer, Sharp, Helmet, CORS, Express Rate Limit, Express Validator |
| **Thanh toán & AI** | Stripe Checkout API + Webhook, Google Gemini AI (`@google/genai`) |
| **Cơ sở dữ liệu** | MySQL (`database/hyperlaneDB.sql`) |

---

## Tính năng nổi bật

### 1. Dành cho Khách hàng (Storefront)
- **Trang chủ Editorial**: Banner slider, giá trị thương hiệu, sản phẩm nổi bật, câu chuyện thương hiệu, bộ sưu tập theo danh mục (điều hướng trực tiếp kèm bộ lọc), đánh giá khách hàng.
- **Thẻ sản phẩm (ProductCard) chuẩn thời trang**:
  - Tự động chuyển sang **ảnh thứ 2 khi hover**.
  - **Chấm chọn màu (Color Swatches)** ngay trên thẻ sản phẩm.
  - **Quick-Add chọn nhanh Size** khi hover, hiển thị rõ size còn hàng / hết hàng và nhãn *Nổi bật / Sắp hết / Hết hàng*.
- **Duyệt & tìm kiếm sản phẩm (`/sanpham`, `/sanpham/[slug]`)**:
  - Tìm kiếm tức thì trên Header, lọc ở **Backend** theo danh mục, **Size**, **Màu sắc**, mức giá, **Chỉ hiện còn hàng**, sắp xếp và phân trang server-side (đồng bộ query lên URL + skeleton loading).
  - Trang chi tiết sản phẩm đầy đủ gallery ảnh + **Lightbox phóng to toàn màn hình**, **chấm chọn màu**, **Size Guide Modal** (bảng quy đổi + gợi ý size theo chiều cao/cân nặng), nút **Mua ngay**, thanh Thêm giỏ dính đáy trên mobile, **Đánh giá theo từng sản phẩm** (điểm trung bình, biểu đồ sao, form gửi đánh giá) và **SEO `generateMetadata`** (OpenGraph).
- **Danh sách Yêu thích — Wishlist (`/wishlist`)**:
  - Lưu sản phẩm yêu thích trên cả tài khoản đăng nhập (MySQL `/api/wishlist`) lẫn khách vãng lai (`localStorage`), tích hợp nút trái tim trên `ProductCard`, trang chi tiết và icon badge trên Header.
- **Guest Cart & Mini-Cart Drawer trượt ngang**:
  - Hỗ trợ **khách chưa đăng nhập thêm vào giỏ hàng** (`cart_guest`) và **tự động gộp giỏ hàng** khi đăng nhập.
  - Ngăn kéo **Mini-Cart trượt từ cạnh phải** với **thanh tiến trình Freeship** (Miễn phí vận chuyển cho đơn từ `500.000₫`, phí tiêu chuẩn `30.000₫`).
  - Tự động đồng bộ tồn kho thực tế từ backend.
- **Thanh toán đa phương thức (`/checkout`, `/confirm-checkout`)**:
  - Hỗ trợ **Thanh toán khi nhận hàng (COD)** và **Thanh toán online qua Stripe** (tính phí ship riêng qua `shipping_options`, xác nhận đơn qua Webhook & session confirm).
  - Áp dụng mã giảm giá kiểm tra hạn dùng và tính giá minh bạch từ backend (`/api/orders/quote`).
- **Tài khoản & Đơn hàng (`/profile`, `/login`, `/register`)**:
  - Đăng ký, đăng nhập (JWT + Cookie), cập nhật hồ sơ, đổi mật khẩu (có validator bảo mật), upload & tối ưu ảnh đại diện bằng `Sharp`.
  - Xem lịch sử đơn hàng, theo dõi tiến trình giao hàng 5 bước và hủy đơn hàng (tự động hoàn lại tồn kho).
- **Trợ lý AI HyperLane (`ChatWidget`)**:
  - Tích hợp Google Gemini AI tư vấn sản phẩm, báo giá, kiểm tra tồn kho thực tế từ MySQL và gắn link trực tiếp tới trang sản phẩm.
- **Giao diện & Trang hỗ trợ đầy đủ**: Hỗ trợ Dark / Light mode, thiết kế responsive, đầy đủ các trang Chính sách (`/policy/privacy`, `/policy/refund`, `/policy/shipping`, `/policy/terms`), Hỗ trợ (`/help`, `/guide`, `/payment`), cùng trang `404` & `Error` chuẩn phong cách thương hiệu.

### 2. Dành cho Quản trị viên (`/admin`)
- **Bảo vệ phân quyền 2 lớp**: Kiểm tra JWT & role `admin` tại Next.js Middleware ([middleware.ts](frontend/middleware.ts)) và Backend (`authenticateToken`, `authorizeRole`).
- **Dashboard tổng quan (`/admin`)**: Thống kê doanh thu tổng, biểu đồ doanh thu theo tháng, tổng tồn kho, cảnh báo sản phẩm sắp hết hàng và đơn hàng gần đây.
- **Quản lý Sản phẩm (`/admin/products`)**: Thêm, sửa, ẩn/hiện sản phẩm (kể cả sản phẩm đang ẩn), **upload ảnh sản phẩm trực tiếp từ máy** (tối ưu JPEG bằng `Sharp`), quản lý biến thể size/màu/giá/tồn kho an toàn với dữ liệu đơn hàng cũ.
- **Quản lý Danh mục (`/admin/categories`)**: Tạo, sửa, xóa danh mục kèm tự động tạo slug.
- **Quản lý Đơn hàng (`/admin/orders`)**: Theo dõi và cập nhật trạng thái đơn hàng theo tiến trình (`pending → confirmed → shipping → delivering → completed`).

---

## Cấu trúc thư mục

```text
HyperLane/
├── backend/
│   ├── config/          # Cấu hình kết nối Sequelize / MySQL
│   ├── controllers/     # Logic nghiệp vụ (auth, product, category, order, stripe, review, chat)
│   ├── middlewares/     # JWT auth, role guard, upload (Multer), resize ảnh (Sharp), logger, error handler
│   ├── models/          # Sequelize models & associations
│   ├── routes/          # Định tuyến REST API
│   ├── validators/      # Validation rules (express-validator)
│   └── server.js        # Entry point Express server
├── database/
│   └── hyperlaneDB.sql  # Script khởi tạo schema & dữ liệu mẫu MySQL
└── frontend/
    ├── app/
    │   ├── admin/       # Khu vực quản trị (Dashboard, Products, Categories, Orders)
    │   ├── cart/        # Trang giỏ hàng
    │   ├── checkout/    # Trang thanh toán
    │   ├── components/  # Header, Footer, MiniCartDrawer, ProductsCard, ChatWidget, BannerSlider...
    │   ├── context/     # ThemeContext, ToastContext
    │   ├── profile/     # Hồ sơ người dùng & lịch sử đơn hàng
    │   ├── sanpham/     # Danh sách sản phẩm & chi tiết sản phẩm [slug]
    │   ├── store/       # Redux Toolkit store, cartSlice, CartPersistence
    │   └── types/       # TypeScript types dùng chung
    ├── middleware.ts    # Bảo vệ route /admin bằng JWT (jose)
    └── utils/           # Hàm tiện ích (formatPrice...)
```

---

## Hướng dẫn cài đặt & chạy local

### Yêu cầu môi trường
- **Node.js** `>= 18`
- **MySQL** `>= 8.0`

### 1. Khởi tạo cơ sở dữ liệu
Import file `database/hyperlaneDB.sql` vào MySQL server của bạn.

### 2. Cấu hình & chạy Backend
```bash
cd backend
npm install
```

Tạo file `backend/.env`:
```env
PORT=3001
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USERNAME=root
DB_PASSWORD=your_mysql_password
DB_DATABASE=hyperlane_db

JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=7d
SESSION_SECRET=your_session_secret

FRONTEND_URL=http://localhost:3000

STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
```

Khởi động Backend (mặc định chạy tại `http://localhost:3001`):
```bash
npm start
```

### 3. Cấu hình & chạy Frontend
```bash
cd frontend
npm install
```

Tạo file `frontend/.env`:
```env
NEXT_PUBLIC_API_BASE=http://localhost:3001
JWT_SECRET=your_jwt_secret
```
> Lưu ý: `JWT_SECRET` ở Frontend cần khớp với `JWT_SECRET` ở Backend để `middleware.ts` xác thực cookie hợp lệ.

Khởi động Frontend (mặc định chạy tại `http://localhost:3000`):
```bash
npm run dev
```

---

## Các nhóm API chính

| Nhóm | Endpoint tiêu biểu |
| :--- | :--- |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `PATCH /api/auth/me`, `PATCH /api/auth/change-password`, `PATCH /api/auth/update-my-avatar` |
| **Sản phẩm** | `GET /api/products` (hỗ trợ lọc `q`, `category`, `size`, `color`, `minPrice`, `maxPrice`, `inStock`, `sort`, `page`, `limit`), `GET /api/products/admin`, `GET /api/products/options`, `GET /api/products/slug/:slug`, `GET /api/products/related/:slug`, `POST /api/products/upload-image`, `POST /api/products`, `PUT /api/products/:id` |
| **Danh mục** | `GET /api/categories`, `POST /api/categories`, `PUT /api/categories/:id`, `DELETE /api/categories/:id` |
| **Đơn hàng** | `POST /api/orders/quote`, `POST /api/orders`, `GET /api/orders/mine`, `PATCH /api/orders/:id/cancel`, `GET /api/orders/admin`, `PATCH /api/orders/:id/status`, `GET /api/orders/admin/revenue` |
| **Thanh toán Stripe** | `POST /api/payments/stripe/create-checkout-session`, `GET /api/payments/stripe/confirm`, `POST /api/payments/stripe/webhook` |
| **Wishlist & Khác** | `GET /api/wishlist`, `POST /api/wishlist/toggle`, `GET/POST /api/reviews` (hỗ trợ `?productId=`), `POST /api/chat`, `POST /api/contact` |

---

## Kiểm tra build, lint & test

```bash
# Backend tests
cd backend
npm test

# Frontend lint & production build
cd ../frontend
npm run lint
npm run build
```

---

## License
Dự án phục vụ mục đích học tập và xây dựng portfolio.
