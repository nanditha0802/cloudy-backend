const { z } = require('zod');
const prisma = require('../config/db');

async function createShare(req, res, next) {
  try {
    const schema = z.object({
      fileId: z.string().uuid(),
      email: z.string().email(),
      permission: z.enum(['view', 'download']),
    });
    const { fileId, email, permission } = schema.parse(req.body);

    const file = await prisma.file.findFirst({
      where: { id: fileId, userId: req.user.id },
    });
    if (!file) return res.status(404).json({ error: 'File not found' });

    const target = await prisma.user.findUnique({ where: { email } });

    const share = await prisma.share.create({
      data: {
        fileId,
        sharedById: req.user.id,
        sharedWithEmail: email,
        sharedWithId: target?.id || null,
        permission,
      },
    });

    res.status(201).json({ share: { id: share.id } });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.issues[0].message });
    next(err);
  }
}

async function receivedShares(req, res, next) {
  try {
    const shares = await prisma.share.findMany({
      where: {
        OR: [
          { sharedWithId: req.user.id },
          { sharedWithEmail: req.user.email },
        ],
      },
      include: {
        file: true,
        sharedBy: { select: { name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({
      shares: shares.map((s) => ({
        id: s.id,
        permission: s.permission,
        createdAt: s.createdAt,
        sharedBy: s.sharedBy,
        file: {
          id: s.file.id,
          name: s.file.name,
          size: Number(s.file.size),
          category: s.file.category,
          url: s.file.url,
        },
      })),
    });
  } catch (err) {
    next(err);
  }
}

async function sentShares(req, res, next) {
  try {
    const shares = await prisma.share.findMany({
      where: { sharedById: req.user.id },
      include: {
        file: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({
      shares: shares.map((s) => ({
        id: s.id,
        sharedWithEmail: s.sharedWithEmail,
        permission: s.permission,
        createdAt: s.createdAt,
        file: {
          id: s.file.id,
          name: s.file.name,
          size: Number(s.file.size),
          category: s.file.category,
          url: s.file.url,
        },
      })),
    });
  } catch (err) {
    next(err);
  }
}

async function deleteShare(req, res, next) {
  try {
    const { id } = req.params;
    const share = await prisma.share.findFirst({
      where: { id, sharedById: req.user.id },
    });
    if (!share) return res.status(404).json({ error: 'Share not found' });
    await prisma.share.delete({ where: { id } });
    res.json({ message: 'Share revoked' });
  } catch (err) {
    next(err);
  }
}

module.exports = { createShare, receivedShares, sentShares, deleteShare };
