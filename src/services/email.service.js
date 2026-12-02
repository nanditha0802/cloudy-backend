const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 587),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

async function sendOtpEmail(to, otp) {
  if (!process.env.SMTP_USER) {
    console.log(`\n\n📧 [DEV] OTP for ${to}: ${otp}\n\n`);
    return;
  }
  await transporter.sendMail({
    from: `"CloudFS" <${process.env.SMTP_USER}>`,
    to,
    subject: 'Your CloudFS verification code',
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:auto;padding:24px">
        <h2 style="color:#0369a1">CloudFS Verification</h2>
        <p>Your 6-digit code is:</p>
        <div style="font-size:32px;font-weight:bold;letter-spacing:8px;color:#0ea5e9;padding:16px;background:#e0f2fe;border-radius:8px;text-align:center">${otp}</div>
      </div>`,
  });
}

module.exports = { sendOtpEmail };