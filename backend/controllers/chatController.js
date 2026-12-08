const { GoogleGenAI } = require('@google/genai');
const db = require('../models');

const buildCatalogSummary = async () => {
    const products = await db.Product.findAll({
        where: { hidden: false },
        include: [
            { model: db.Category, as: 'category', attributes: ['name'] },
            { model: db.Variant, as: 'variants', attributes: ['price', 'stock'] }
        ],
        limit: 40,
        order: [['id', 'DESC']]
    });

    if (!products.length) {
        return 'Hiện chưa có sản phẩm nào trong cửa hàng.';
    }

    return products
        .map((product) => {
            const variants = product.variants || [];
            const prices = variants.map((v) => Number(v.price)).filter((p) => !Number.isNaN(p));
            const minPrice = prices.length ? Math.min(...prices) : 0;
            const totalStock = variants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0);
            const categoryName = product.category?.name || 'Khác';
            return `- ${product.name} | Danh mục: ${categoryName} | Giá từ: ${minPrice.toLocaleString('vi-VN')}đ | Tồn kho: ${totalStock} | Link: /sanpham/${product.slug}`;
        })
        .join('\n');
};

const chatWithGemini = async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        return res.status(500).json({ message: 'Chưa cấu hình GEMINI_API_KEY trên server.' });
    }

    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    if (!message) {
        return res.status(400).json({ message: 'Vui lòng nhập nội dung tin nhắn.' });
    }
    if (message.length > 1000) {
        return res.status(400).json({ message: 'Tin nhắn quá dài (tối đa 1000 ký tự).' });
    }

    const history = Array.isArray(req.body?.history) ? req.body.history.slice(-8) : [];

    try {
        const catalogSummary = await buildCatalogSummary();
        const ai = new GoogleGenAI({ apiKey });

        const systemInstruction = [
            'Bạn là trợ lý tư vấn bán hàng thân thiện, tự nhiên và ngắn gọn của cửa hàng thời trang HyperLane.',
            'Luôn trả lời bằng tiếng Việt lịch sự, dễ đọc, không lặp lại nguyên văn dữ liệu thô.',
            'Chỉ tư vấn dựa trên danh sách sản phẩm thực tế bên dưới; không tự bịa ra sản phẩm hoặc giá không có trong danh sách.',
            'Khi nhắc đến sản phẩm, hãy viết gọn gàng theo dạng: - **[Tên sản phẩm](/sanpham/slug)** (giá từ ...đ) và không dùng quá nhiều ký tự thừa.',
            'Danh sách sản phẩm hiện có:',
            catalogSummary
        ].join('\n');

        const contents = [
            ...history
                .filter((item) => item && typeof item.text === 'string' && (item.role === 'user' || item.role === 'model'))
                .map((item) => ({
                    role: item.role,
                    parts: [{ text: item.text.slice(0, 500) }]
                })),
            {
                role: 'user',
                parts: [{ text: message }]
            }
        ];

        const response = await ai.models.generateContent({
            model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
            contents,
            config: {
                systemInstruction,
                temperature: 0.6,
                maxOutputTokens: 500
            }
        });

        const reply = response.text?.trim() || 'Xin lỗi, tôi chưa thể trả lời câu hỏi này lúc này.';
        return res.json({ reply });
    } catch (error) {
        console.error('Lỗi Gemini Chatbot:', error);
        return res.status(500).json({
            message: 'Không thể kết nối tới trợ lý AI lúc này. Vui lòng thử lại sau.'
        });
    }
};

module.exports = { chatWithGemini };
