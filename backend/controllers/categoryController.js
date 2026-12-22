const { Category, Product } = require('../models');
const { getCache, setCache, invalidateCache } = require('../utils/cache');

const makeSlug = (value) => value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const getAllCategories = async (req, res, next) => {
    try {
        const cached = getCache('categories:all');
        if (cached) return res.json(cached);

        const categories = await Category.findAll({
            order: [['name', 'ASC']],
            include: [{
                model: Product,
                as: 'products',
                attributes: ['id', 'name', 'slug', 'categoryId'],
                required: false
            }]
        });
        setCache('categories:all', categories, 60 * 1000);
        res.json(categories);
    } catch (error) {
        next(error);
    }
};

const getCategoryById = async (req, res, next) => {
    try {
        const category = await Category.findByPk(req.params.id, {
            include: [{
                model: Product,
                as: 'products',
                attributes: ['id', 'name', 'slug', 'categoryId'],
                required: false
            }]
        });
        if (!category) {
            return res.status(404).send('Không tìm thấy danh mục');
        }
        res.json(category);
    } catch (error) {
        next(error);
    }
};

const createCategory = async (req, res, next) => {
    try {
        const { name, slug } = req.body;
        const newCategory = await Category.create({
            name,
            slug: slug || makeSlug(name)
        });
        invalidateCache('categories:');
        invalidateCache('products:');
        res.status(201).json(newCategory);
    } catch (error) {
        if (error.name === 'SequelizeUniqueConstraintError') {
            return res.status(409).json({
                message: 'Tên danh mục hoặc slug đã tồn tại',
                param: 'name',
                location: 'body'
            });
        }
        next(error);
    }
};

const updateCategory = async (req, res, next) => {
    try {
        const updates = {};
        if (typeof req.body?.name === 'string' && req.body.name.trim()) {
            updates.name = req.body.name.trim();
        }
        if (typeof req.body?.slug === 'string' && req.body.slug.trim()) {
            updates.slug = req.body.slug.trim();
        } else if (updates.name) {
            updates.slug = makeSlug(updates.name);
        }
        const [updatedRows] = await Category.update(updates, {
            where: { id: req.params.id }
        });

        if (updatedRows === 0) {
            return res.status(404).send('Không tìm thấy danh mục để cập nhật');
        }

        const updatedCategory = await Category.findByPk(req.params.id);
        invalidateCache('categories:');
        invalidateCache('products:');
        res.json(updatedCategory);
    } catch (error) {
        next(error);
    }
};

const deleteCategory = async (req, res, next) => {
    try {
        const deletedRows = await Category.destroy({
            where: { id: req.params.id }
        });
        if (deletedRows === 0) {
            return res.status(404).json({ message: 'Ko tìm thấy danh mục để xóa' });
        }
        invalidateCache('categories:');
        invalidateCache('products:');
        res.status(204).send();
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getAllCategories,
    getCategoryById,
    createCategory,
    updateCategory,
    deleteCategory
};
