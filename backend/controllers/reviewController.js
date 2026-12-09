const { Review } = require('../models');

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
    } catch (error) {
        next(error);
    }
};
