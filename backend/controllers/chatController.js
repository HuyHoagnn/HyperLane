const { GoogleGenAI } = require('@google/genai');
const db = require('../models');

const buildCatalogData = async () => {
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
        return {
            summary: 'Hiện chưa có sản phẩm nào trong cửa hàng.',
            catalogItems: []
        };
    }

    const catalogItems = products.map((product) => {
        const variants = product.variants || [];
        const prices = variants.map((v) => Number(v.price)).filter((p) => !Number.isNaN(p));
        const minPrice = prices.length ? Math.min(...prices) : 0;
        const totalStock = variants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0);
        const categoryName = product.category?.name || 'Khác';
        return {
            id: product.id,
            name: product.name,
            slug: product.slug,
            thumbnail: product.thumbnail || '',
            price: minPrice,
            stock: totalStock,
            category: categoryName
        };
    });

    const summary = catalogItems
        .map((item) => `- ${item.name} | Danh mục: ${item.category} | Giá từ: ${item.price.toLocaleString('vi-VN')}đ | Tồn kho: ${item.stock} | Link: /sanpham/${item.slug}`)
        .join('\n');

    return { summary, catalogItems };
};

const extractRecommendedProducts = (reply, catalogItems) => {
    const matched = [];
    const seen = new Set();

    const slugRegex = /\/sanpham\/([a-zA-Z0-9-_]+)/g;
    let match;
    while ((match = slugRegex.exec(reply)) !== null) {
        const slug = match[1];
        const found = catalogItems.find((item) => item.slug === slug);
        if (found && !seen.has(found.id)) {
            seen.add(found.id);
            matched.push(found);
        }
    }

    if (matched.length === 0) {
        const lowerReply = reply.toLowerCase();
        for (const item of catalogItems) {
            if (item.name && lowerReply.includes(item.name.toLowerCase()) && !seen.has(item.id)) {
                seen.add(item.id);
                matched.push(item);
                if (matched.length >= 4) break;
            }
        }
    }

    return matched.slice(0, 4);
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
        const { summary: catalogSummary, catalogItems } = await buildCatalogData();
        const ai = new GoogleGenAI({ apiKey });

        const systemInstruction = [
            'Bạn là trợ lý tư vấn bán hàng thân thiện, tự nhiên và ngắn gọn của cửa hàng thời trang HyperLane.',
            'Luôn trả lời bằng tiếng Việt lịch sự, dễ đọc, không lặp lại nguyên văn dữ liệu thô.',
            'Chỉ tư vấn dựa trên danh sách sản phẩm thực tế bên dưới; không tự bịa ra sản phẩm hoặc giá không có trong danh sách.',
            'Khi nhắc đến sản phẩm, hãy gắn link Markdown chuẩn theo dạng: [Tên sản phẩm](/sanpham/slug) (giá từ ...đ). Không bọc dấu ** ra ngoài link.',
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
            model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
            contents,
            config: {
                systemInstruction,
                temperature: 0.6,
                maxOutputTokens: 500
            }
        });

        const reply = response.text?.trim() || 'Xin lỗi, tôi chưa thể trả lời câu hỏi này lúc này.';
        const products = extractRecommendedProducts(reply, catalogItems);
        return res.json({ reply, products });
    } catch (error) {
        console.error('Lỗi Gemini Chatbot:', error);
        return res.status(500).json({
            message: 'Không thể kết nối tới trợ lý AI lúc này. Vui lòng thử lại sau.'
        });
    }
};

module.exports = { chatWithGemini };
