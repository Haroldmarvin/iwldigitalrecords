# IWL Digital Records System
### Integrity Watch Liberia — Internal Media & Records Management

---

## 📁 Folder Structure

```
iwl-digital-records/
├── controllers/
│   ├── authController.js       # Login, register, get user
│   ├── fileController.js       # Upload, get, delete files
│   └── dashboardController.js  # Stats & recent activity
├── middleware/
│   └── auth.js                 # JWT token protection
├── models/
│   ├── User.js                 # User schema
│   └── File.js                 # File schema
├── routes/
│   ├── auth.js                 # /api/auth/*
│   ├── files.js                # /api/files/*
│   └── dashboard.js            # /api/dashboard/*
├── public/
│   ├── css/                    # Custom CSS (optional)
│   ├── js/                     # Custom JS (optional)
│   └── uploads/                # Uploaded files stored here
├── views/
│   ├── login.html              # Login page
│   ├── dashboard.html          # Dashboard
│   ├── library.html            # File library
│   └── upload.html             # Upload page
├── server.js                   # Entry point
├── seed.js                     # Create first admin user
├── package.json
├── .env
└── README.md
```

---

## 🚀 Setup Instructions

### Step 1 — Install Dependencies
```bash
npm install
```

### Step 2 — Configure Environment
Edit `.env` file (already pre-configured):
```
PORT=3000
MONGO_URI=mongodb://localhost:27017/iwl_records_db
JWT_SECRET=iwl_super_secret_key_2026
JWT_EXPIRE=7d
```

### Step 3 — Make sure MongoDB is running
MongoDB should already be running locally on port 27017.
You can verify in MongoDB Compass — it should show `iwl_records_db` after you start the app.

### Step 4 — Create Admin Account
```bash
node seed.js
```
This creates:
- **Email:** admin@iwl.org
- **Password:** iwl@2026

### Step 5 — Start the Server
```bash
# Production
npm start

# Development (auto-restart on changes)
npm run dev
```

### Step 6 — Open in Browser
```
http://localhost:3000
```

---

## 🔐 API Endpoints

| Method | Route | Description | Auth |
|--------|-------|-------------|------|
| POST | /api/auth/register | Register new user | ❌ |
| POST | /api/auth/login | Login | ❌ |
| GET | /api/auth/me | Get current user | ✅ |
| GET | /api/files | Get all files (with filters) | ✅ |
| POST | /api/files/upload | Upload a file | ✅ |
| GET | /api/files/:id | Get single file | ✅ |
| DELETE | /api/files/:id | Delete file | ✅ |
| GET | /api/dashboard/stats | Dashboard stats | ✅ |

---

## 🎨 Features

- ✅ Premium login page with animated background
- ✅ JWT authentication
- ✅ Dashboard with live stats & recent activity
- ✅ File library with search, filter, tabs
- ✅ Drag & drop file upload
- ✅ Toast notifications
- ✅ Fully responsive (mobile + tablet + desktop)
- ✅ Auto-detect file category on upload

---

## ⚠️ Notes

- Uploaded files are stored in `public/uploads/` folder
- For production, consider using Cloudinary for cloud storage
- Change the JWT_SECRET in `.env` before going live
- Change the default admin password after first login