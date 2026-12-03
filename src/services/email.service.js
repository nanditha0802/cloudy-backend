const axios = require('axios');

async function sendOtpEmail(to, otp) {
  if (!process.env.BREVO_API_KEY) {
    console.log(`\n\n📧 [DEV] OTP for ${to}: ${otp}\n\n`);
    return;
  }

  try {
    await axios.post('https://api.brevo.com/v3/smtp/email', {
      sender: { 
        name: 'CloudFS', 
        email: 'your-verified-email@gmail.com' // <-- Change this to the email you used for Brevo
      },
      to: [{ email: to }],
      subject: 'Your CloudFS verification code',
      htmlContent: `
        <div style="font-family:sans-serif;max-width:480px;margin:auto;padding:24px">
          <h2 style="color:#0369a1">CloudFS Verification</h2>
          <p>Your 6-digit code is:</p>
          <div style="font-size:32px;font-weight:bold;letter-spacing:8px;color:#0ea5e9;padding:16px;background:#e0f2fe;border-radius:8px;text-align:center">${otp}</div>
        </div>`
    }, {
      headers: {
        'accept': 'application/json',
        'api-key': process.env.BREVO_API_KEY,
        'content-type': 'application/json'
      }
    });
    console.log('OTP sent successfully via Brevo!');
  } catch (error) {
    console.error('Brevo API Error:', error.response ? error.response.data : error.message);
    throw new Error('Failed to send email');
  }
}

module.exports = { sendOtpEmail };