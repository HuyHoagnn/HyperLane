const nodemailer = require('nodemailer');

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

const getMailConfig = () => {
    const senderEmail =
        process.env.BREVO_SENDER_EMAIL?.trim() ||
        process.env.SMTP_USER?.trim() ||
        process.env.CONTACT_RECEIVER_EMAIL?.trim();
    const receiver =
        process.env.CONTACT_RECEIVER_EMAIL?.trim() ||
        senderEmail;

    if (!senderEmail || !receiver) return null;
    return {
        senderName: 'HyperLane Studio',
        senderEmail,
        from: `"HyperLane Studio" <${senderEmail}>`,
        receiver
    };
};

const sendEmail = async ({ to, subject, html, replyTo }) => {
    const cfg = getMailConfig();
    if (!cfg || !to) return false;

    // 1. Prefer Brevo HTTP API over HTTPS (port 443 - works on Render Free!)
    const brevoKey = process.env.BREVO_API_KEY?.trim();
    if (brevoKey) {
        const response = await fetch('https://api.brevo.com/v3/smtp/email', {
            method: 'POST',
            headers: {
                'api-key': brevoKey,
                'Content-Type': 'application/json',
                Accept: 'application/json'
            },
            body: JSON.stringify({
                sender: { name: cfg.senderName, email: cfg.senderEmail },
                to: [{ email: to }],
                ...(replyTo ? { replyTo: { email: replyTo } } : {}),
                subject,
                htmlContent: html
            })
        });
        if (!response.ok) {
            const errText = await response.text().catch(() => '');
            throw new Error(`Brevo API ${response.status}: ${errText}`);
        }
        return true;
    }

    // 2. Fallback to SMTP (works locally / paid servers)
    const transporter = createTransporter();
    if (!transporter) return false;

    await transporter.sendMail({
        from: cfg.from,
        to,
        ...(replyTo ? { replyTo } : {}),
        subject,
        html
    });
    return true;
};

module.exports = { createTransporter, escapeHtml, getMailConfig, sendEmail };
