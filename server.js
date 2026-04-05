const express = require('express');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

// Load environment variables
dotenv.config();

const app = express();
const BASE_DIR = __dirname;
const PORT = process.env.PORT || 3000;

// ── Ensure Required Directories Exist ──
const directories = [
  path.join(BASE_DIR, 'public', 'uploads'),
  path.join(BASE_DIR, 'uploads', 'financial')
];

directories.forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    console.log(`📁 Created directory: ${dir}`);
  }
});

// ── Middleware ──
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Static Files ──
// Serve frontend assets from public
app.use(express.static(path.join(BASE_DIR, 'public')));
// Serve uploaded files
app.use('/uploads', express.static(path.join(BASE_DIR, 'public', 'uploads')));
app.use('/uploads/financial', express.static(path.join(BASE_DIR, 'uploads', 'financial')));

// ── Helper: Send HTML Safely ──
function sendPage(res, filename) {
  const filePath = path.join(BASE_DIR, 'views', filename);
  if (!fs.existsSync(filePath)) {
    console.error('❌ File not found:', filePath);
    return res.status(404).send(`
      <div style="font-family:sans-serif; color:#dc2626; padding:40px; text-align:center;">
        <h2>❌ Page Not Found</h2>
        <p>The file <strong>${filename}</strong> is missing from the views folder.</p>
        <small style="color:#666;">Path: ${filePath}</small>
      </div>
    `);
  }
  res.sendFile(filePath);
}

// ── API Routes ──
app.use('/api/auth',      require('./routes/auth'));
app.use('/api/files',     require('./routes/files'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/vault',     require('./routes/vault'));
app.use('/api/invite', require('./routes/invite'));

// ── Frontend Page Routes ──
app.get('/',          (req, res) => sendPage(res, 'login.html'));
app.get('/login',     (req, res) => sendPage(res, 'login.html'));
app.get('/dashboard', (req, res) => sendPage(res, 'dashboard.html'));
app.get('/library',   (req, res) => sendPage(res, 'library.html'));
app.get('/upload',    (req, res) => sendPage(res, 'upload.html'));
app.get('/vault',     (req, res) => sendPage(res, 'vault.html'));
app.get('/staff',    (req, res) => sendPage(res, 'staff.html'));
app.get('/register', (req, res) => sendPage(res, 'register.html'));

// ── Error Handling ──
// 404 for unknown API/Route requests
app.use((req, res) => {
  res.status(404).json({ 
    success: false, 
    message: `Route not found: ${req.method} ${req.url}` 
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('❌ Server error:', err.stack);
  res.status(500).json({ 
    success: false, 
    message: 'Internal server error' 
  });
});

// ── Database Connection & Server Start ──
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('✅ MongoDB Connected successfully.');
    app.listen(PORT, () => {
      console.log('\n' + '━'.repeat(40));
      console.log('🚀 Digital Records System is LIVE');
      console.log(`🌐 Local: http://localhost:${PORT}`);
      console.log('━'.repeat(40) + '\n');
    });
  })
  .catch(err => {
    console.error('❌ MongoDB connection error:', err.message);
    process.exit(1);
  });