const { Product, Category, Variant, Size, Color, sequelize } = require('../models');
const { getCache, setCache, invalidateCache } = require('../utils/cache');

const productIncludeOptions = [
    {
        model: Category,
        as: 'category'
    },
    {
        model: Variant,
        as: 'variants',
        include: [
            {
                model: Size,
                as: 'size'
            },
            {
                model: Color,
                as: 'color'
            }
        ]
    }
];

const syncVariants = async (product, variants, transaction) => {
    if (!Array.isArray(variants)) return;

    const submittedIds = [];
    for (const item of variants) {
        const sizeName = typeof item.size === 'object' ? item.size?.name : item.size;
        const colorName = typeof item.color === 'object' ? item.color?.name : item.color;
        if (!sizeName || !colorName || !Number.isFinite(Number(item.price))) {
            throw new Error('Mỗi biến thể phải có size, màu và giá hợp lệ');
        }

        const [size] = await Size.findOrCreate({
            where: { name: String(sizeName).trim() },
            defaults: { name: String(sizeName).trim() },
            transaction
        });
        const [color] = await Color.findOrCreate({
            where: { name: String(colorName).trim() },
            defaults: { name: String(colorName).trim() },
            transaction
        });
        const values = {
            productId: product.id,
            sizeId: size.id,
            colorId: color.id,
            price: Math.max(0, Number(item.price)),
            stock: Math.max(0, Number(item.stock || 0)),
            image: typeof item.image === 'string' && item.image.trim() ? item.image.trim() : null
        };

        if (item.id) {
            const existing = await Variant.findOne({
                where: { id: item.id, productId: product.id },
                transaction
            });
            if (existing) {
                await existing.update(values, { transaction });
                submittedIds.push(existing.id);
                continue;
            }
        }

        const created = await Variant.create(values, { transaction });
        submittedIds.push(created.id);
    }

    const obsoleteVariants = await Variant.findAll({
        where: {
            productId: product.id,
            id: { [require('sequelize').Op.notIn]: submittedIds.length ? submittedIds : [0] }
        },
        transaction
    });
    for (const variant of obsoleteVariants) {
        try {
            await variant.destroy({ transaction });
        } catch (err) {
            if (err.name === 'SequelizeForeignKeyConstraintError') {
                await variant.update({ stock: 0 }, { transaction });
            } else {
                throw err;
            }
        }
    }
};

const getAllProducts = async (req, res, next) => {
    try {
        let products;
        if (!req.includeHidden) {
            products = getCache('products:public');
        }
        if (!products) {
            products = await Product.findAll({
                where: req.includeHidden ? undefined : { hidden: false },
                order: [['createdAt', 'DESC'], ['id', 'DESC']],
                include: productIncludeOptions
            });
            if (!req.includeHidden) {
                setCache('products:public', products, 60 * 1000);
            }
        }

        const {
            q,
            category,
            size,
            color,
            minPrice,
            maxPrice,
            inStock,
            sort,
            page,
            limit,
            paginated
        } = req.query || {};

        const hasFilters = Boolean(
            q || (category && category !== 'all') || (size && size !== 'all') ||
            (color && color !== 'all') || minPrice !== undefined || maxPrice !== undefined ||
            inStock === 'true' || sort || page || limit || paginated === 'true'
        );

        if (!hasFilters) {
            return res.json(products);
        }

        const normText = (v) => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
        const searchTerm = normText(q);
        const categoryFilter = category && category !== 'all' ? String(category).trim().toLowerCase() : '';
        const sizeFilter = size && size !== 'all' ? normText(size) : '';
        const colorFilter = color && color !== 'all' ? normText(color) : '';
        const minP = minPrice !== undefined && minPrice !== '' ? Number(minPrice) : null;
        const maxP = maxPrice !== undefined && maxPrice !== '' ? Number(maxPrice) : null;
        const onlyInStock = inStock === 'true';

        let filtered = products.filter((product) => {
            if (searchTerm) {
                const hay = normText(`${product.name} ${product.description || ''} ${product.category?.name || ''}`);
                if (!hay.includes(searchTerm)) return false;
            }
            if (categoryFilter) {
                const catId = String(product.categoryId || product.category?.id || '').toLowerCase();
                const catSlug = String(product.category?.slug || '').toLowerCase();
                if (catId !== categoryFilter && catSlug !== categoryFilter) return false;
            }

            const variants = product.variants || [];
            if (onlyInStock) {
                const totalStock = variants.reduce((sum, v) => sum + Math.max(0, Number(v.stock || 0)), 0);
                if (totalStock <= 0) return false;
            }

            if (sizeFilter || colorFilter || Number.isFinite(minP) || Number.isFinite(maxP)) {
                const matchedVariant = variants.some((v) => {
                    const vSize = normText(v.size?.name || v.size);
                    const vColor = normText(v.color?.name || v.color);
                    const vPrice = Number(v.price || 0);
                    if (sizeFilter && vSize !== sizeFilter) return false;
                    if (colorFilter && vColor !== colorFilter) return false;
                    if (Number.isFinite(minP) && vPrice < minP) return false;
                    if (Number.isFinite(maxP) && vPrice > maxP) return false;
                    if (onlyInStock && Number(v.stock || 0) <= 0) return false;
                    return true;
                });
                if (!matchedVariant) return false;
            }
            return true;
        });

        const getMinPrice = (p) => {
            const prices = (p.variants || []).map((v) => Number(v.price)).filter((n) => Number.isFinite(n));
            return prices.length ? Math.min(...prices) : 0;
        };

        if (sort === 'price-asc' || sort === 'price_asc') {
            filtered = [...filtered].sort((a, b) => getMinPrice(a) - getMinPrice(b));
        } else if (sort === 'price-desc' || sort === 'price_desc') {
            filtered = [...filtered].sort((a, b) => getMinPrice(b) - getMinPrice(a));
        } else if (sort === 'name') {
            filtered = [...filtered].sort((a, b) => String(a.name).localeCompare(String(b.name), 'vi'));
        }

        if (paginated === 'true' || page !== undefined) {
            const pageNum = Math.max(1, Number(page) || 1);
            const limitNum = Math.min(48, Math.max(1, Number(limit) || 8));
            const total = filtered.length;
            const totalPages = Math.max(1, Math.ceil(total / limitNum));
            const start = (pageNum - 1) * limitNum;
            const items = filtered.slice(start, start + limitNum);
            return res.json({ items, total, page: pageNum, limit: limitNum, totalPages });
        }

        return res.json(filtered);
    } catch (error) {
        next(error);
    }
};

const uploadProductImage = async (req, res, next) => {
    try {
        if (!req.file || !req.file.processedFileName) {
            return res.status(400).json({ message: 'Vui lòng chọn file ảnh hợp lệ để tải lên' });
        }
        return res.status(201).json({
            url: `/images/${req.file.processedFileName}`,
            fileName: req.file.processedFileName
        });
    } catch (error) {
        next(error);
    }
};

const getProductOptions = async (req, res, next) => {
    try {
        const [sizes, colors] = await Promise.all([
            Size.findAll({ attributes: ['id', 'name'], order: [['name', 'ASC']] }),
            Color.findAll({ attributes: ['id', 'name'], order: [['name', 'ASC']] })
        ]);

        res.json({ sizes, colors });
    } catch (error) {
        next(error);
    }
};

const getProductById = async (req, res, next) => {
    try {
        const product = await Product.findByPk(req.params.id, {
            include: productIncludeOptions
        });
        if (!product) {
            return res.status(404).send('Không tìm thấy sản phẩm');
        }
        res.json(product);
    } catch (error) {
        next(error);
    }
};

const getRelatedProductsBySlug = async (req, res, next) => {
    try {
        const product = await Product.findOne({
            where: { slug: req.params.slug, hidden: false },
            include: productIncludeOptions
        });
        if (!product) {
            return res.status(404).send('Không tìm thấy sản phẩm');
        }
        const relatedProducts = await Product.findAll({
            where: {
                categoryId: product.categoryId,
                id: { [require('sequelize').Op.ne]: product.id },
                hidden: false
            },
            include: productIncludeOptions
        });
        res.json(relatedProducts);
    } catch (error) {
        next(error);
    }
};

const getProductBySlug = async (req, res, next) => {
    try {
        const product = await Product.findOne({
            where: { slug: req.params.slug, hidden: false },
            include: productIncludeOptions
        });
        if (!product) {
            return res.status(404).send('Không tìm thấy sản phẩm');
        }
        res.json(product);
    } catch (error) {
        next(error);
    }
};

const createProduct = async (req, res, next) => {
    const transaction = await sequelize.transaction();
    try {
        const { name, slug, description, categoryId, thumbnail, images, specs, hot, hidden, variants } = req.body;
        const newProduct = await Product.create(
            { name, slug, description, categoryId, thumbnail, images, specs, hot, hidden: Boolean(hidden) },
            { transaction }
        );

        await syncVariants(newProduct, variants, transaction);
        await transaction.commit();
        invalidateCache('products:');

        const createdProduct = await Product.findByPk(newProduct.id, {
            include: productIncludeOptions
        });

        res.status(201).json(createdProduct);
    } catch (error) {
        await transaction.rollback();
        next(error);
    }
};

const updateProduct = async (req, res, next) => {
    const transaction = await sequelize.transaction();
    try {
        const { name, slug, description, categoryId, thumbnail, images, specs, hot, hidden, variants } = req.body;
        const product = await Product.findByPk(req.params.id, { transaction });

        if (!product) {
            await transaction.rollback();
            return res.status(404).json({ message: 'Không tìm thấy sản phẩm để cập nhật' });
        }

        await product.update(
            { name, slug, description, categoryId, thumbnail, images, specs, hot, hidden },
            { transaction }
        );

        await syncVariants(product, variants, transaction);
        await transaction.commit();
        invalidateCache('products:');

        const updatedProduct = await Product.findByPk(req.params.id, {
            include: productIncludeOptions
        });
        res.json(updatedProduct);
    } catch (error) {
        await transaction.rollback();
        next(error);
    }
};

module.exports = {
    getAllProducts,
    getProductOptions,
    getProductById,
    createProduct,
    getRelatedProductsBySlug,
    getProductBySlug,
    updateProduct,
    uploadProductImage,
};
