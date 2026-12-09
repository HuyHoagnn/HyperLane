const { Wishlist, Product, Category, Variant, Size, Color } = require('../models');

const productInclude = [
    { model: Category, as: 'category' },
    {
        model: Variant,
        as: 'variants',
        include: [
            { model: Size, as: 'size' },
            { model: Color, as: 'color' }
        ]
    }
];

exports.getMyWishlist = async (req, res, next) => {
    try {
        const rows = await Wishlist.findAll({
            where: { userId: req.user.id },
            include: [{
                model: Product,
                as: 'product',
                where: { hidden: false },
                required: true,
                include: productInclude
            }],
            order: [['createdAt', 'DESC']]
        });
        const items = rows.map((row) => row.product);
        const productIds = items.map((product) => String(product.id));
        res.json({ productIds, items });
    } catch (error) {
        next(error);
    }
};

exports.toggleWishlist = async (req, res, next) => {
    try {
        const productId = Number(req.body?.productId);
        if (!Number.isInteger(productId) || productId <= 0) {
            return res.status(400).json({ message: 'productId không hợp lệ' });
        }

        const existing = await Wishlist.findOne({
            where: { userId: req.user.id, productId }
        });

        if (existing) {
            await existing.destroy();
            return res.json({ saved: false, productId: String(productId) });
        }

        const product = await Product.findOne({ where: { id: productId, hidden: false } });
        if (!product) {
            return res.status(404).json({ message: 'Không tìm thấy sản phẩm' });
        }

        await Wishlist.create({ userId: req.user.id, productId });
        return res.status(201).json({ saved: true, productId: String(productId) });
    } catch (error) {
        next(error);
    }
};
