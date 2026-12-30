const axios = require('axios');
const nodemailer = require('nodemailer');

function buildOtpHtml(otp) {
  return `
    <div style="font-family:sans-serif;max-width:480px;margin:auto;padding:24px">
      <h2 style="color:#0369a1">CloudFS Verification</h2>
      <p>Your 6-digit code is:</p>
      <div style="font-size:32px;font-weight:bold;letter-spacing:8px;color:#0ea5e9;padding:16px;background:#e0f2fe;border-radius:8px;text-align:center">${otp}</div>
      <p style="font-size:12px;color:#64748b;margin-top:16px">This code expires in 10 minutes.</p>
    </div>`;
}

async function sendOtpEmail(to, otp) {
  const html = buildOtpHtml(otp);

  // 1. Use Brevo API if configured
  if (process.env.BREVO_API_KEY) {
    const senderEmail = process.env.BREVO_SENDER_EMAIL || process.env.SMTP_USER;
    const senderName = process.env.BREVO_SENDER_NAME || 'CloudFS';

    try {
      await axios.post('https://api.brevo.com/v3/smtp/email', {
        sender: { name: senderName, email: senderEmail },
        to: [{ email: to }],
        subject: 'Your CloudFS verification code',
        htmlContent: html,
      }, {
        headers: {
          accept: 'application/json',
          'api-key': process.env.BREVO_API_KEY,
          'content-type': 'application/json',
        },
      });
      console.log(`OTP sent via Brevo to ${to}`);
      return;
    } catch (error) {
      console.error('Brevo API Error:', error.response ? error.response.data : error.message);
      throw new Error('Failed to send OTP email via Brevo');
    }
  }

  // 2. Use SMTP (e.g. Gmail App Password) via Nodemailer
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    try {
      const port = Number(process.env.SMTP_PORT || 587);
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure: port === 465,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS.replace(/\s+/g, ''),
        },
      });

      await transporter.sendMail({
        from: `"CloudFS" <${process.env.SMTP_USER}>`,
        to,
        subject: 'Your CloudFS verification code',
        html,
      });
      console.log(`OTP sent via SMTP to ${to}`);
      return;
    } catch (error) {
      console.error('SMTP Error:', error.message);
      throw new Error('Failed to send OTP email: ' + error.message);
    }
  }

  throw new Error('Email service is not configured (set SMTP_* or BREVO_API_KEY in .env)');
}

module.exports = { sendOtpEmail };
