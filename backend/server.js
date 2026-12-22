require('dotenv').config();

const cors = require('cors');
const express = require('express');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const MySQLStore = require('express-mysql-session')(session);
const path = require('path');

const app = express();
app.set('trust proxy', 1);
const productsRouter = require('./routes/productRoutes.js')
const categoryRouter = require ('./routes/categoryRoutes.js')
const authRouter = require('./routes/authRoutes.js');
const requestLoggerMiddleware = require('./middlewares/requestLogger.js');
const errorHandlerMiddleware = require('./middlewares/errorHandle.js')
const db = require('./models/index.js');
const PORT = process.env.PORT || 3001;
const userRouter = require('./routes/userRoutes.js');
const reviewRouter = require('./routes/reviewRoutes.js');
const paymentRouter = require('./routes/paymentRoutes.js');
const orderRouter = require('./routes/orderRoutes.js');
const chatRouter = require('./routes/chatRoutes.js');
const wishlistRouter = require('./routes/wishlistRoutes.js');
const { handleWebhook } = require('./controllers/stripeController.js');

app.use(cookieParser()); // Sử dụng cookie-parser để phân tích cookie


// Cấu hình và tạo session 
const dbConfig = {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE,
    ...(process.env.DB_SSL === 'true' ? { ssl: { rejectUnauthorized: false } } : {}),
    clearExpired: true,
    checkExpirationInterval: 900000,
    expiration: 86400000,
    createDatabaseTable: true
};

const sessionStore = new MySQLStore(dbConfig);
const sessionSecret = process.env.SESSION_SECRET;
if (!sessionSecret && process.env.NODE_ENV === 'production') {
    throw new Error('SESSION_SECRET environment variable is required in production');
}

// Cấu hình session middleware
app.use(session({
    secret: sessionSecret || 'dev-only-session-secret',
    resave: false,
    saveUninitialized: false,
    store: sessionStore,
    cookie: {
        maxAge: 86400000,
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict'
    }
}));

const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:3000')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }
        return callback(new Error('Not allowed by CORS'));
    },
    credentials: true
})); // Giới hạn CORS theo FRONTEND_URL và cho phép gửi cookie/session

app.use(requestLoggerMiddleware);
app.use(express.static(path.join(__dirname, 'public'))); // Định nghĩa thư mục public để phục vụ các tệp tĩnh
app.use(helmet()); // Sử dụng Helmet để bảo vệ ứng dụng khỏi một số lỗ hổng bảo mật phổ biến
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 phút
    max: 300, // Cho phép các request đọc dữ liệu và thao tác mua hàng thông thường
    message: 'Quá nhiều yêu cầu từ IP này, vui lòng thử lại sau 15 phút',
    standardHeaders: true, // Gửi thông tin giới hạn trong header `RateLimit-*`
    legacyHeaders: false, // Không gửi thông tin giới hạn trong header `X-RateLimit-*`
    skip: (req) =>
        req.method === 'GET' &&
        (req.path === '/api/products' ||
            req.path.startsWith('/api/products/') ||
            req.path === '/api/categories' ||
            req.path.startsWith('/api/categories/'))
});
app.post('/api/payments/stripe/webhook', express.raw({ type: 'application/json' }), handleWebhook);
app.use(limiter);
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    message: { message: 'Quá nhiều lần thử đăng nhập, vui lòng thử lại sau 15 phút.' },
    standardHeaders: true,
    legacyHeaders: false
});
const chatLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 30,
    message: { message: 'Bạn đang gửi tin nhắn quá nhanh, vui lòng thử lại sau ít phút.' },
    standardHeaders: true,
    legacyHeaders: false
});
app.use('/api/auth/login', authLimiter);
app.use('/api/chat', chatLimiter);
app.use(express.json())

app.use('/uploads', express.static(path.join(__dirname, 'public')));
app.use('/api/users', userRouter);
app.use('/api/auth', authRouter);
app.get('/', (req, res) => { // Định nghĩa route GET '/'
    res.send('Chào mừng đến với Express API!'); // Gửi response "Chào mừng..."
});


app.use('/api/categories', categoryRouter);
app.use('/api',productsRouter); 
app.use('/api/reviews', reviewRouter);
app.use('/api/payments', paymentRouter);
app.use('/api/orders', orderRouter);
app.use('/api/chat', chatRouter);
app.use('/api/wishlist', wishlistRouter);
app.post('/api/contact', (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    if (!name || !email || !message) {
        return res.status(400).json({ message: 'Vui lòng nhập đầy đủ họ tên, email và nội dung liên hệ.' });
    }
    return res.status(201).json({
        message: 'Cảm ơn bạn đã liên hệ! Đội ngũ HyperLane đã tiếp nhận và sẽ phản hồi sớm nhất.'
    });
});
app.use(errorHandlerMiddleware);

db.sequelize.authenticate()
.then(() => {
    console.log('Kết nối cơ sở dữ liệu thành công!');
    return db.sequelize.query(
        'ALTER TABLE users ADD COLUMN address VARCHAR(255) NULL'
    ).catch((error) => {
        if (error.original?.errno !== 1060 && error.parent?.errno !== 1060) {
            throw error;
        }
    });
})
.then(() => db.sequelize.query(
    'ALTER TABLE products ADD COLUMN hidden TINYINT(1) NOT NULL DEFAULT 0'
).catch((error) => {
    if (error.original?.errno !== 1060 && error.parent?.errno !== 1060) {
        throw error;
    }
}))
.then(() => db.sequelize.query(
    'ALTER TABLE variants ADD COLUMN image TEXT NULL'
).catch((error) => {
    if (error.original?.errno !== 1060 && error.parent?.errno !== 1060) {
        throw error;
    }
}))
.then(() => db.Review.sync())
.then(() => db.sequelize.query(
    'ALTER TABLE reviews ADD COLUMN productId INT NULL'
).catch((error) => {
    if (error.original?.errno !== 1060 && error.parent?.errno !== 1060) {
        throw error;
    }
}))
.then(() => db.Wishlist.sync())
.then(() => db.DiscountAmount.sync())
.then(() => db.Order.sync())
.then(() => db.OrderItem.sync())
.then(() => db.sequelize.query(
    'ALTER TABLE order_items ADD COLUMN thumbnail TEXT NULL'
).catch((error) => {
    if (error.original?.errno !== 1060 && error.parent?.errno !== 1060) {
        throw error;
    }
}))
.then(() => Promise.all([
    db.DiscountAmount.findOrCreate({ where: { code: 'SAVE20' }, defaults: { percentage: 20 } }),
    db.DiscountAmount.findOrCreate({ where: { code: 'SAVE30' }, defaults: { percentage: 30 } }),
    db.DiscountAmount.findOrCreate({ where: { code: 'SAVE50' }, defaults: { percentage: 50 } })
]))
    .then(() => {
        app.listen(PORT, () => {
            console.log(`Server Express đang lắng nghe tại http://localhost:${PORT}`);
        });
    })
    .catch(err => {
        console.error('Không thể khởi động server vì database chưa sẵn sàng:', err);
    });