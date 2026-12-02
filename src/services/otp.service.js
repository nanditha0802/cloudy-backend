const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const prisma = require('../config/db');
const { sendOtpEmail } = require('./email.service');

function generateOtp() {
  return String(crypto.randomInt(100000, 999999));
}

async function createAndSendOtp(email) {
  const code = generateOtp();
  const codeHash = await bcrypt.hash(code, 10);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  await prisma.otpCode.updateMany({
    where: { email, used: false },
    data: { used: true },
  });

  await prisma.otpCode.create({ data: { email, codeHash, expiresAt } });
  await sendOtpEmail(email, code);
  return true;
}

async function verifyOtp(email, code) {
  const otp = await prisma.otpCode.findFirst({
    where: { email, used: false, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: 'desc' },
  });
  if (!otp) return false;

  const ok = await bcrypt.compare(code, otp.codeHash);
  if (!ok) return false;

  await prisma.otpCode.update({ where: { id: otp.id }, data: { used: true } });
  return true;
}

module.exports = { createAndSendOtp, verifyOtp };