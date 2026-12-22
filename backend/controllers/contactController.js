const nodemailer = require('nodemailer');
const { ContactMessage } = require('../models');

const createTransporter = () => {
    const user = process.env.SMTP_USER?.trim();
    const pass = process.env.SMTP_PASS?.trim();
    if (!user || !pass) return null;

    const host = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
    const port = Number(process.env.SMTP_PORT) || 587;
    const secure = process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : port === 465;

    return nodemailer.createTransport({
        host,
        port,
        secure,
        connectionTimeout: 8000,
        greetingTimeout: 8000,
        socketTimeout: 10000,
        auth: { user, pass }
    });
};

const escapeHtml = (value) =>
    String(value || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

exports.createContact = async (req, res, next) => {
    try {
        const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
        const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
        const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
        const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';

        if (!name || !email || !message) {
            return res.status(400).json({ message: 'Vui lòng nhập đầy đủ họ tên, email và nội dung liên hệ.' });
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return res.status(400).json({ message: 'Địa chỉ email không hợp lệ.' });
        }

        const saved = await ContactMessage.create({
            name: name.slice(0, 150),
            email: email.slice(0, 150),
            phone: phone ? phone.slice(0, 40) : null,
            message: message.slice(0, 3000),
            status: 'new'
        });

        const transporter = createTransporter();
        if (transporter) {
            const receiver = process.env.CONTACT_RECEIVER_EMAIL?.trim() || process.env.SMTP_USER.trim();
            const fromHeader = `"HyperLane Studio" <${process.env.SMTP_USER.trim()}>`;

            // Send emails in background so the HTTP response never hangs if SMTP is slow/blocked
            void (async () => {
                try {
                    await transporter.sendMail({
                        from: fromHeader,
                        to: receiver,
                        replyTo: email,
                        subject: `[HyperLane Liên hệ #${saved.id}] Tin nhắn mới từ ${name}`,
                        html: `
                            <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #171717; max-width: 600px;">
                                <h2 style="margin: 0 0 12px;">Tin nhắn liên hệ mới từ website HyperLane</h2>
                                <p><strong>Họ và tên:</strong> ${escapeHtml(name)}</p>
                                <p><strong>Email:</strong> ${escapeHtml(email)}</p>
                                <p><strong>Số điện thoại:</strong> ${escapeHtml(phone || 'Không cung cấp')}</p>
                                <hr style="border: none; border-top: 1px solid #e5e5e5; margin: 16px 0;" />
                                <p style="white-space: pre-line;">${escapeHtml(message)}</p>
                                <hr style="border: none; border-top: 1px solid #e5e5e5; margin: 16px 0;" />
                                <p style="font-size: 12px; color: #737373;">Bạn có thể bấm Trả lời (Reply) trực tiếp email này để phản hồi khách hàng.</p>
                            </div>
                        `
                    });

                    await transporter.sendMail({
                        from: fromHeader,
                        to: email,
                        subject: 'HyperLane đã nhận được tin nhắn của bạn',
                        html: `
                            <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #171717; max-width: 600px;">
                                <p style="letter-spacing: 0.25em; font-size: 12px; color: #737373;">HYPERLANE</p>
                                <h2 style="font-weight: 400; margin: 8px 0 16px;">Cảm ơn ${escapeHtml(name)} đã liên hệ!</h2>
                                <p>Đội ngũ chăm sóc khách hàng của HyperLane đã tiếp nhận tin nhắn của bạn và sẽ phản hồi trong thời gian sớm nhất (Thứ 2 – Thứ 7, 08:30 – 17:30).</p>
                                <div style="background: #f5f5f5; padding: 14px 16px; border-radius: 8px; margin: 16px 0;">
                                    <p style="margin: 0 0 6px; font-size: 12px; color: #737373;">Nội dung bạn đã gửi:</p>
                                    <p style="margin: 0; white-space: pre-line;">${escapeHtml(message)}</p>
                                </div>
                                <p style="font-size: 13px; color: #525252;">Hotline hỗ trợ nhanh: <strong>0333 604 993</strong></p>
                            </div>
                        `
                    });
                    console.log(`Đã gửi email liên hệ #${saved.id} thành công.`);
                } catch (mailError) {
                    console.error('Lỗi gửi email liên hệ (tin nhắn vẫn đã được lưu DB):', mailError.message);
                }
            })();
        }

        return res.status(201).json({
            id: saved.id,
            message: 'Cảm ơn bạn đã liên hệ! Đội ngũ HyperLane đã tiếp nhận và sẽ phản hồi sớm nhất.'
        });
    } catch (error) {
        return next(error);
    }
};

exports.listContacts = async (req, res, next) => {
    try {
        const items = await ContactMessage.findAll({
            order: [['createdAt', 'DESC']]
        });
        return res.json(items);
    } catch (error) {
        return next(error);
    }
};

exports.updateContactStatus = async (req, res, next) => {
    try {
        const status = req.body?.status;
        if (!['new', 'read', 'replied'].includes(status)) {
            return res.status(400).json({ message: 'Trạng thái không hợp lệ' });
        }
        const item = await ContactMessage.findByPk(req.params.id);
        if (!item) {
            return res.status(404).json({ message: 'Không tìm thấy tin nhắn liên hệ' });
        }
        await item.update({ status });
        return res.json(item);
    } catch (error) {
        return next(error);
    }
};

exports.deleteContact = async (req, res, next) => {
    try {
        const deleted = await ContactMessage.destroy({ where: { id: req.params.id } });
        if (!deleted) {
            return res.status(404).json({ message: 'Không tìm thấy tin nhắn để xóa' });
        }
        return res.status(204).send();
    } catch (error) {
        return next(error);
    }
};
