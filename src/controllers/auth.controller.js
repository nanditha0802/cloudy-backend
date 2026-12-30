const bcrypt = require('bcryptjs');
const { z } = require('zod');
const prisma = require('../config/db');
const { signToken } = require('../utils/jwt');
const { createAndSendOtp, verifyOtp } = require('../services/otp.service');

const emailField = z.string().trim().toLowerCase().email();

const registerSchema = z.object({
  name: z.string().trim().min(2),
  email: emailField,
  password: z.string().min(6),
});

const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1),
});

async function register(req, res, next) {
  try {
    const { name, email, password } = registerSchema.parse(req.body);

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) return res.status(409).json({ error: 'Email already registered' });

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({ data: { name, email, passwordHash } });

    res.status(201).json({
      message: 'Account created. Please log in.',
      user: { id: user.id, name: user.name, email: user.email },
    });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.issues[0].message });
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      console.log(`[AUTH] Login failed: no user found for ${email}`);
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      console.log(`[AUTH] Login failed: wrong password for ${email}`);
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    if (user.mfaEnabled) {
      await createAndSendOtp(email);
      return res.json({ requiresOtp: true, email });
    }

    const token = signToken({ id: user.id });
    res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.issues[0].message });
    next(err);
  }
}

async function verifyLoginOtp(req, res, next) {
  try {
    const schema = z.object({ email: emailField, otp: z.string().trim().length(6) });
    const { email, otp } = schema.parse(req.body);

    const ok = await verifyOtp(email, otp);
    if (!ok) return res.status(401).json({ error: 'Invalid or expired OTP' });

    const user = await prisma.user.findUnique({ where: { email } });
    const token = signToken({ id: user.id });
    res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.issues[0].message });
    next(err);
  }
}

async function resendOtp(req, res, next) {
  try {
    const schema = z.object({ email: emailField });
    const { email } = schema.parse(req.body);

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return res.status(404).json({ error: 'Account not found' });
    if (!user.mfaEnabled) return res.status(400).json({ error: 'MFA is not enabled for this account' });

    await createAndSendOtp(email);
    res.json({ message: 'OTP resent successfully' });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.issues[0].message });
    next(err);
  }
}

async function me(req, res) {
  const { id, name, email, storageQuota, storageUsed, createdAt, mfaEnabled } = req.user;
  res.json({
    user: {
      id,
      name,
      email,
      storageQuota: Number(storageQuota),
      storageUsed: Number(storageUsed),
      createdAt,
      mfaEnabled,
    },
  });
}

module.exports = { register, login, verifyLoginOtp, resendOtp, me };
