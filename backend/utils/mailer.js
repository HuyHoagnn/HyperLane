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
    const user = process.env.SMTP_USER?.trim();
    if (!user) return null;
    return {
        from: `"HyperLane Studio" <${user}>`,
        receiver: process.env.CONTACT_RECEIVER_EMAIL?.trim() || user
    };
};

module.exports = { createTransporter, escapeHtml, getMailConfig };
