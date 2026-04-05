const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const jwt = require('jsonwebtoken');
const FinancialDoc = require('../models/FinancialDoc');

// ── Auth middleware ──
function protect(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer '))
    return res.status(401).json({ success: false, message: 'Unauthorized' });
  try {
    const decoded = jwt.verify(auth.split(' ')[1], process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    res.status(401).json({ success: false, message: 'Token invalid' });
  }
}

// ── Multer storage ──
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // Ensure the path is absolute and correct relative to the root
    const dir = path.join(process.cwd(), 'uploads', 'financial');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${path.extname(file.originalname)}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 }, // 100MB
});

// ── API Endpoints ──

// POST /api/vault/verify-pin
router.post('/verify-pin', protect, (req, res) => {
  const { pin } = req.body;
  const correctPin = process.env.VAULT_PIN || '1234';
  if (pin === correctPin) {
    res.json({ success: true });
  } else {
    res.status(403).json({ success: false, message: 'Incorrect PIN' });
  }
});

// POST /api/vault/upload
router.post('/upload', protect, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
        return res.status(400).json({ success: false, message: 'No file uploaded' });
    }

    // MAP FIELDS: UI labels often differ from DB fields
    // Based on your UI screenshot:
    const { 
        title, 
        projectTitle, 
        subProject, // This matches common frontend naming
        category, 
        period, 
        description 
    } = req.body;

    const fileUrl = `/uploads/financial/${req.file.filename}`;

    const doc = await FinancialDoc.create({
      title: title || 'Untitled',
      projectTitle: projectTitle || 'General',
      subCategory: subProject || req.body.subCategory || '', // Fallback for both names
      category: category || 'Uncategorized',
      description: description || '',
      period: period || '',
      fileName: req.file.originalname,
      fileUrl,
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
      uploadedBy: req.user.id,
      uploadedByName: req.user.name || 'Admin',
    });

    res.status(201).json({ success: true, doc });
  } catch (e) {
    console.error("Upload Error Details:", e.message);
    res.status(500).json({ success: false, message: 'Server error during upload' });
  }
});

// GET /api/vault
router.get('/', protect, async (req, res) => {
  try {
    const filter = {};
    if (req.query.category && req.query.category !== 'all') filter.category = req.query.category;
    if (req.query.search) filter.title = { $regex: req.query.search, $options: 'i' };

    const docs = await FinancialDoc.find(filter).sort({ createdAt: -1 });

    const formatted = docs.map(d => ({
      _id: d._id,
      title: d.title,
      projectTitle: d.projectTitle,
      subCategory: d.subCategory,
      category: d.category,
      description: d.description,
      period: d.period,
      fileName: d.fileName,
      fileUrl: d.fileUrl,
      fileSize: d.fileSize,
      uploadedByName: d.uploadedByName,
      date: new Date(d.createdAt).toLocaleDateString('en-GB'),
      time: new Date(d.createdAt).toLocaleTimeString('en-US', { hour12: true, hour: '2-digit', minute: '2-digit' })
    }));

    res.json({ success: true, docs: formatted });
  } catch (e) {
    res.status(500).json({ success: false, message: 'Fetch failed' });
  }
});

// DELETE /api/vault/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    const doc = await FinancialDoc.findById(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: 'Not found' });

    // Use process.cwd() to ensure we find the file from the root
    const filePath = path.join(process.cwd(), doc.fileUrl);
    if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
    }

    await doc.deleteOne();
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ success: false, message: 'Delete failed' });
  }
});

module.exports = router;