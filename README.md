# HyperLane — Website Thương Mại Điện Tử Thời Trang

**HyperLane** là nền tảng thương mại điện tử thời trang full-stack hiện đại được xây dựng với **Next.js 16 (App Router, Turbopack)**, **Express 5**, **MySQL (Sequelize ORM)**, tích hợp thanh toán trực tuyến **Stripe** (kèm Webhook), **Trợ lý AI Gemini** tư vấn sản phẩm theo tồn kho thực tế và gửi thông báo email qua **Brevo HTTP API**.

- **Production Frontend (Vercel):** https://hyper-lane-o6fe.vercel.app
- **Production Backend (Render):** https://hyperlane.onrender.com
- **Database:** Aiven Cloud MySQL 8 (SSL Required)

---

## Công nghệ sử dụng

| Tầng | Công nghệ |
| :--- | :--- |
| **Frontend** | Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4, `Be Vietnam Pro` (Google Fonts hỗ trợ đầy đủ tiếng Việt), Redux Toolkit, Yup, Jose, JWT Decode, Lucide React |
| **Backend** | Node.js, Express 5, Sequelize ORM, MySQL2, JWT, Express Session (`express-mysql-session`), Bcrypt, Multer, Sharp, Helmet, CORS, Express Rate Limit, Express Validator, In-memory TTL Cache |
| **Thanh toán, Email & AI** | Stripe Checkout API + Webhook, Brevo Transactional Email API (fallback Nodemailer SMTP), Google Gemini AI (`@google/genai`) |
| **Cơ sở dữ liệu** | MySQL 8 (`database/hyperlaneDB.sql` & các script cập nhật ảnh/biến thể màu) |

---

## Tính năng nổi bật

### 1. Dành cho Khách hàng (Storefront)
- **Trang chủ Editorial**: Banner slider, giá trị thương hiệu, sản phẩm nổi bật, câu chuyện thương hiệu, bộ sưu tập theo danh mục (điều hướng trực tiếp kèm bộ lọc), đánh giá khách hàng.
- **Thẻ sản phẩm (`ProductCard`) chuẩn thời trang**:
  - Tự động chuyển ảnh khi hover và **đổi ảnh theo màu** khi nhấn chấm chọn màu (Color Swatches).
  - **Quick-Add chọn nhanh Size** ngay trên thẻ, hiển thị rõ size còn hàng / hết hàng và nhãn *Nổi bật / Sắp hết / Hết hàng*.
- **Duyệt & tìm kiếm sản phẩm (`/sanpham`, `/sanpham/[slug]`)**:
  - Tìm kiếm tức thì trên Header, lọc phía **Backend** theo danh mục, **Size**, **Màu sắc**, khoảng giá, **Chỉ hiện còn hàng**, sắp xếp và phân trang server-side (đồng bộ query lên URL + skeleton loading).
  - Trang chi tiết sản phẩm có gallery ảnh + **Lightbox phóng to toàn màn hình**, **chấm chọn màu tự động đổi ảnh biến thể tương ứng**, **Size Guide Modal** (bảng quy đổi + gợi ý size theo chiều cao/cân nặng), nút **Mua ngay**, thanh thao tác dính đáy trên mobile, **Đánh giá sản phẩm** (điểm trung bình, phân bổ sao, form gửi đánh giá kèm thông báo email chạy nền không chặn người dùng) và **SEO `generateMetadata`** (OpenGraph).
- **Danh sách Yêu thích — Wishlist (`/wishlist`)**:
  - Đồng bộ trên MySQL (`/api/wishlist`) với tài khoản đã đăng nhập và `localStorage` với khách vãng lai.
- **Guest Cart & Mini-Cart Drawer trượt ngang**:
  - Hỗ trợ khách chưa đăng nhập thêm vào giỏ hàng (`cart_guest`) và **tự động gộp giỏ hàng** khi đăng nhập.
  - Ngăn kéo **Mini-Cart trượt từ cạnh phải** có **thanh tiến trình Freeship** (miễn phí vận chuyển cho đơn từ `500.000₫`, phí tiêu chuẩn `30.000₫`) và đồng bộ tồn kho thực tế.
- **Thanh toán đa phương thức (`/checkout`, `/confirm-checkout`)**:
  - Hỗ trợ **Thanh toán khi nhận hàng (COD)** và **Stripe Checkout** (tách phí ship qua `shipping_options`, xác nhận đơn an toàn qua Webhook & session confirm, hỗ trợ đa `FRONTEND_URL` trên production).
  - Áp dụng mã giảm giá kiểm tra hạn dùng và tính báo giá minh bạch từ backend (`/api/orders/quote`).
- **Tài khoản & Đơn hàng (`/profile`, `/login`, `/register`)**:
  - Đăng ký, đăng nhập (JWT + Cookie), cập nhật hồ sơ, đổi mật khẩu (kèm rule bảo mật), upload & tối ưu ảnh đại diện bằng `Sharp`.
  - Xem lịch sử đơn hàng, theo dõi tiến trình 5 bước, xem lý do hủy đơn (nếu có) và tự hủy đơn hàng ở trạng thái chờ (tự động hoàn lại tồn kho).
- **Liên hệ (`/contact`)**:
  - Lưu tin nhắn trực tiếp vào MySQL (`contacts`) và gửi email thông báo tức thì cho quản trị viên + email xác nhận cho khách hàng chạy nền (non-blocking) qua Brevo API.
- **Trợ lý AI HyperLane (`ChatWidget`)**:
  - Tích hợp Google Gemini AI tư vấn sản phẩm, báo giá, kiểm tra tồn kho thực tế từ MySQL và gắn thẻ link sản phẩm trực tiếp trong khung chat.
- **Trải nghiệm Mobile & Giao diện**:
  - Tối ưu responsive toàn trang cho màn hình điện thoại (font `Be Vietnam Pro` không vỡ dấu iOS, `100dvh` drawer, safe-area padding), hỗ trợ Dark / Light mode và đầy đủ trang Chính sách (`/policy/*`), Hỗ trợ (`/help`, `/guide`, `/payment`), `404` & `Error`.

### 2. Dành cho Quản trị viên (`/admin`)
- **Bảo vệ phân quyền 2 lớp**: Kiểm tra JWT & role `admin` tại Next.js Proxy ([proxy.ts](frontend/proxy.ts)) và Backend (`authenticateToken`, `authorizeRole`).
- **Dashboard tổng quan (`/admin`)**: Lời chào động theo khung giờ, nút thao tác nhanh (Xử lý đơn hàng kèm badge số đơn chờ, Thêm sản phẩm, Liên hệ), KPI tổng doanh thu / đơn hàng / tồn kho / sản phẩm, biểu đồ doanh thu 8 tháng, danh sách sản phẩm sắp hết hàng và đơn hàng gần đây.
- **Quản lý Sản phẩm (`/admin/products`, `/create`, `/edit/[id]`)**:
  - Giao diện bảng trên Desktop & dạng **Card tối ưu cho Mobile**.
  - Thêm/sửa/ẩn/hiện sản phẩm, upload ảnh trực tiếp (tối ưu JPEG bằng `Sharp`), quản lý biến thể size/màu/giá/tồn kho/ảnh riêng theo màu.
- **Quản lý Danh mục (`/admin/categories`)**: Tạo, sửa, xóa danh mục kèm tự động tạo slug.
- **Quản lý Đơn hàng (`/admin/orders`)**:
  - KPI vận hành, lọc theo trạng thái / phương thức thanh toán / tìm kiếm, xuất file **CSV**, ngăn kéo chi tiết đơn hàng + in phiếu đơn.
  - Chuyển trạng thái 1 chạm (`pending → confirmed → shipping → delivering → completed`).
  - **Từ chối / Hủy đơn hàng kèm lý do bắt buộc** (chọn nhanh lý do mẫu hoặc nhập tùy chỉnh), tự động hoàn lại tồn kho sản phẩm trong transaction.
- **Quản lý Liên hệ (`/admin/contacts`)**: Xem, lọc và đánh dấu trạng thái xử lý tin nhắn khách hàng gửi từ trang `/contact`.

---

## Cấu trúc thư mục

```text
HyperLane/
├── backend/
│   ├── config/          # Cấu hình kết nối Sequelize / MySQL (dev & production SSL)
│   ├── controllers/     # Logic nghiệp vụ (auth, product, category, order, stripe, review, wishlist, contact, chat)
│   ├── middlewares/     # JWT auth, role guard, upload (Multer), resize ảnh (Sharp), logger, error handler
│   ├── models/          # Sequelize models & associations
│   ├── routes/          # Định tuyến REST API
│   ├── tests/           # Unit & smoke tests (node:test)
│   ├── utils/           # cache.js (TTL cache), mailer.js (Brevo API + SMTP fallback)
│   ├── validators/      # Validation rules (express-validator)
│   └── server.js        # Entry point Express server
├── database/
│   ├── hyperlaneDB.sql              # Schema & dữ liệu mẫu MySQL gốc
│   ├── update_men_images.sql        # Script cập nhật ảnh thời trang nam
│   └── update_variants_color_images.sql # Chuẩn hóa size S-XL & ảnh riêng theo màu
└── frontend/
    ├── app/
    │   ├── admin/       # Khu vực quản trị (Dashboard, Products, Categories, Orders, Contacts)
    │   ├── cart/        # Trang giỏ hàng
    │   ├── checkout/    # Trang thanh toán & confirm-checkout
    │   ├── components/  # Header, Footer, MiniCartDrawer, ProductsCard, ChatWidget, BannerSlider...
    │   ├── contact/     # Trang liên hệ
    │   ├── context/     # ThemeContext, ToastContext, WishlistContext
    │   ├── profile/     # Hồ sơ người dùng & lịch sử đơn hàng
    │   ├── sanpham/     # Danh sách sản phẩm & chi tiết sản phẩm [slug]
    │   ├── store/       # Redux Toolkit store, cartSlice, CartPersistence
    │   ├── wishlist/    # Trang sản phẩm yêu thích
    │   └── types/       # TypeScript types dùng chung
    ├── proxy.ts         # Bảo vệ route /admin bằng JWT (jose)
    └── utils/           # Hàm tiện ích (formatPrice...)
```

---

## Hướng dẫn cài đặt & chạy local

### Yêu cầu môi trường
- **Node.js** `>= 20`
- **MySQL** `>= 8.0`

### 1. Khởi tạo cơ sở dữ liệu
Import `database/hyperlaneDB.sql` vào MySQL server của bạn (có thể chạy thêm `database/update_variants_color_images.sql` để đồng bộ ảnh theo màu biến thể).

### 2. Cấu hình & chạy Backend
```bash
cd backend
npm install
```

Tạo file `backend/.env`:
```env
PORT=3001
NODE_ENV=development

DB_HOST=127.0.0.1
DB_PORT=3306
DB_USERNAME=root
DB_PASSWORD=your_mysql_password
DB_DATABASE=fashion_shop
DB_SSL=false

JWT_SECRET=your_jwt_secret
ACCESS_TOKEN_SECRET=your_jwt_secret
JWT_EXPIRES_IN=7d
SESSION_SECRET=your_session_secret

FRONTEND_URL=http://localhost:3000

STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash

# Gửi email qua Brevo HTTP API (khuyên dùng trên Render/cloud)
BREVO_API_KEY=xkeysib-...
MAIL_FROM=your_verified_sender@gmail.com
CONTACT_RECEIVER_EMAIL=admin@gmail.com
```

Khởi động Backend (mặc định `http://localhost:3001`):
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
> Lưu ý: `JWT_SECRET` ở Frontend cần khớp với `JWT_SECRET` ở Backend để `proxy.ts` xác thực cookie hợp lệ.

Khởi động Frontend (mặc định `http://localhost:3000`):
```bash
npm run dev
```

---

## Các nhóm API chính

| Nhóm | Endpoint tiêu biểu |
| :--- | :--- |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `PATCH /api/auth/me`, `PATCH /api/auth/change-password`, `PATCH /api/auth/update-my-avatar` |
| **Sản phẩm** | `GET /api/products` (lọc `q`, `category`, `size`, `color`, `minPrice`, `maxPrice`, `inStock`, `sort`, `page`, `limit`), `GET /api/products/admin`, `GET /api/products/options`, `GET /api/products/slug/:slug`, `GET /api/products/related/:slug`, `POST /api/products/upload-image`, `POST /api/products`, `PUT /api/products/:id`, `PATCH /api/products/:id/toggle-active` |
| **Danh mục** | `GET /api/categories`, `POST /api/categories`, `PUT /api/categories/:id`, `DELETE /api/categories/:id` |
| **Đơn hàng** | `POST /api/orders/quote`, `POST /api/orders`, `GET /api/orders/mine`, `PATCH /api/orders/:id/cancel`, `GET /api/orders/admin`, `PATCH /api/orders/:id/status`, `PATCH /api/orders/admin/:id/cancel`, `GET /api/orders/admin/revenue` |
| **Thanh toán Stripe** | `POST /api/payments/stripe/create-checkout-session`, `GET /api/payments/stripe/confirm`, `POST /api/payments/stripe/webhook` |
| **Wishlist, Review, Contact & AI** | `GET /api/wishlist`, `POST /api/wishlist/toggle`, `GET/POST /api/reviews` (`?productId=`), `POST /api/contact`, `GET/PATCH/DELETE /api/contact/admin`, `POST /api/chat` |

---

## Kiểm tra build, lint & test

```bash
# Backend unit & module smoke tests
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
