const prisma = require('../config/db');
const cloudinary = require('../config/storage');

function categorize(mime, name) {
  const ext = name.includes('.') ? name.split('.').pop().toLowerCase() : '';
  if (mime.startsWith('image/')) return 'Image';
  if (mime.startsWith('video/')) return 'Video';
  if (mime.startsWith('audio/')) return 'Audio';
  if (['pdf', 'doc', 'docx', 'txt', 'xlsx', 'pptx'].includes(ext)) return 'Document';
  return 'Other';
}

function uploadToCloudinary(buffer, folder = 'cloudfs') {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: 'auto' },
      (err, result) => (err ? reject(err) : resolve(result))
    );
    stream.end(buffer);
  });
}

async function uploadFile(req, res, next) {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const size = Number(req.file.size);
    const quota = Number(req.user.storageQuota);
    const used = Number(req.user.storageUsed);

    if (used + size > quota) {
      return res.status(413).json({ error: 'Storage quota exceeded' });
    }

    const result = await uploadToCloudinary(req.file.buffer);
    const category = categorize(req.file.mimetype, req.file.originalname);

    const file = await prisma.file.create({
      data: {
        userId: req.user.id,
        name: req.file.originalname,
        mimeType: req.file.mimetype,
        size,
        category,
        storageKey: result.public_id,
        url: result.secure_url,
      },
    });

    await prisma.user.update({
      where: { id: req.user.id },
      data: { storageUsed: { increment: size } },
    });

    res.status(201).json({
      file: {
        id: file.id,
        name: file.name,
        size: Number(file.size),
        category: file.category,
        mimeType: file.mimeType,
        url: file.url,
        createdAt: file.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function listFiles(req, res, next) {
  try {
    const { search, category } = req.query;
    const where = { userId: req.user.id };
    if (category && category !== 'all') where.category = category;
    if (search) where.name = { contains: search, mode: 'insensitive' };

    const files = await prisma.file.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    res.json({
      files: files.map((f) => ({
        id: f.id,
        name: f.name,
        size: Number(f.size),
        category: f.category,
        mimeType: f.mimeType,
        url: f.url,
        createdAt: f.createdAt,
      })),
    });
  } catch (err) {
    next(err);
  }
}

async function deleteFile(req, res, next) {
  try {
    const { id } = req.params;
    const file = await prisma.file.findFirst({
      where: { id, userId: req.user.id },
    });
    if (!file) return res.status(404).json({ error: 'File not found' });

    try {
      await cloudinary.uploader.destroy(file.storageKey, { resource_type: 'auto' });
    } catch (e) {
      console.warn('Cloudinary destroy failed:', e.message);
    }

    await prisma.file.delete({ where: { id } });
    const newUsed = Math.max(0, Number(req.user.storageUsed) - Number(file.size));
    await prisma.user.update({
      where: { id: req.user.id },
      data: { storageUsed: newUsed },
    });

    res.json({ message: 'Deleted' });
  } catch (err) {
    next(err);
  }
}

async function storageStats(req, res, next) {
  try {
    const files = await prisma.file.findMany({
      where: { userId: req.user.id },
      select: { size: true, category: true },
    });

    const breakdown = { Document: 0, Image: 0, Video: 0, Audio: 0, Other: 0 };
    let total = 0;
    for (const f of files) {
      const s = Number(f.size);
      total += s;
      breakdown[f.category] = (breakdown[f.category] || 0) + s;
    }

    res.json({
      used: total,
      quota: Number(req.user.storageQuota),
      breakdown,
      fileCount: files.length,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { uploadFile, listFiles, deleteFile, storageStats };