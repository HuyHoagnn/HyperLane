const { Review, Product } = require('../models');
const { createTransporter, escapeHtml, getMailConfig } = require('../utils/mailer');

exports.getReviews = async (req, res, next) => {
    try {
        const rawProductId = req.query.productId;
        if (rawProductId !== undefined && rawProductId !== '') {
            const productId = Number(rawProductId);
            if (!Number.isInteger(productId) || productId <= 0) {
                return res.status(400).json({ message: 'productId không hợp lệ' });
            }
            const reviews = await Review.findAll({
                where: { productId },
                attributes: ['id', 'productId', 'userName', 'rating', 'comment', 'createdAt'],
                order: [['createdAt', 'DESC']],
                limit: 50
            });
            const totalReviews = reviews.length;
            const averageRating = totalReviews
                ? Number((reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) / totalReviews).toFixed(1))
                : 0;
            return res.json({ reviews, averageRating, totalReviews });
        }

        const reviews = await Review.findAll({
            attributes: ['id', 'productId', 'userName', 'rating', 'comment', 'createdAt'],
            order: [['createdAt', 'DESC']],
            limit: 30
        });
        res.json(reviews);
    } catch (error) {
        next(error);
    }
};

exports.createReview = async (req, res, next) => {
    try {
        const rating = Number(req.body.rating);
        const comment = String(req.body.comment || '').trim();
        const rawProductId = req.body.productId;
        const productId = rawProductId !== undefined && rawProductId !== null && rawProductId !== ''
            ? Number(rawProductId)
            : null;

        if (productId !== null && (!Number.isInteger(productId) || productId <= 0)) {
            return res.status(400).json({ message: 'productId không hợp lệ' });
        }
        if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
            return res.status(400).json({ message: 'Số sao phải từ 1 đến 5' });
        }
        if (comment.length < 5 || comment.length > 500) {
            return res.status(400).json({ message: 'Bình luận phải dài từ 5 đến 500 ký tự' });
        }

        const review = await Review.create({
            userId: req.user.id,
            productId,
            userName: req.user.name || req.user.username || 'Khách hàng',
            rating,
            comment
        });

        res.status(201).json(review);

        // Send background email notification to shop owner (non-blocking)
        const transporter = createTransporter();
        const mailCfg = getMailConfig();
        if (transporter && mailCfg) {
            void (async () => {
                try {
                    let targetLabel = 'Đánh giá chung cửa hàng';
                    if (productId) {
                        const prod = await Product.findByPk(productId, { attributes: ['name', 'slug'] });
                        if (prod) targetLabel = `Sản phẩm: ${prod.name}`;
                    }
                    const stars = '★'.repeat(rating) + '☆'.repeat(5 - rating);
                    await transporter.sendMail({
                        from: mailCfg.from,
                        to: mailCfg.receiver,
                        subject: `[HyperLane Đánh giá ${rating}★] ${review.userName} vừa gửi đánh giá mới`,
                        html: `
                            <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #171717; max-width: 600px;">
                                <p style="letter-spacing: 0.25em; font-size: 12px; color: #737373;">HYPERLANE REVIEWS</p>
                                <h2 style="margin: 8px 0 12px;">Đánh giá mới từ ${escapeHtml(review.userName)}</h2>
                                <p><strong>Mục:</strong> ${escapeHtml(targetLabel)}</p>
                                <p><strong>Đánh giá:</strong> <span style="color: #d97706; font-size: 16px;">${stars}</span> (${rating}/5)</p>
                                <div style="background: #f5f5f5; padding: 14px 16px; border-radius: 8px; margin: 14px 0;">
                                    <p style="margin: 0; white-space: pre-line;">${escapeHtml(comment)}</p>
                                </div>
                            </div>
                        `
                    });
                } catch (mailError) {
                    console.error('Lỗi gửi email thông báo đánh giá:', mailError.message);
                }
            })();
        }
    } catch (error) {
        next(error);
    }
};
