# CourseVault — Academic Resource Library

A full-stack academic resource management system built for colleges and universities. Faculty can upload study materials (notes, PDFs, slides, videos, lab material) and students can search, browse, rate, and ask doubts — all from their browser.

---

## 🚀 Quick Start

### 1. Prerequisites
- **Node.js** v18 or later: https://nodejs.org
- No database setup needed — uses SQLite (file-based, bundled)

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment (optional)
```bash
cp .env.example .env
# Edit .env to set SESSION_SECRET (required in production)
```

### 4. Run the Development Server
```bash
npm run dev
```

This starts both the backend API (port 4000) and the frontend UI (port 5180):
- **UI**: http://localhost:5180
- **API**: http://localhost:4000

---

## 🔑 Demo Credentials

| Role    | Email                          | Password          |
|---------|--------------------------------|-------------------|
| Admin   | admin@coursevault.local        | CourseVault@123   |
| Staff   | staff@coursevault.local        | CourseVault@123   |
| Student | student@coursevault.local      | CourseVault@123   |

> **Admin** can create/manage all users and courses.
> **Staff (Faculty)** can upload resources and answer student doubts.
> **Students** can search, save, rate, and ask questions.

---

## 📚 Features

- **Multi-format In-Browser Viewer**: PDFs, slide presentations, notes, and videos all viewable without downloading
- **Fast Full-Text Search**: Custom inverted-index search engine with relevance ranking
- **Role-Based Access**: Admin, Staff (Faculty), and Student roles with granular permissions
- **Doubt Chat**: Students can ask per-resource questions and get replies from faculty
- **Resource Versioning**: Every edit saves a version history
- **Admin Dashboard**: Manage users, courses, departments, reports, and search index
- **User Management**: Admin can edit user name, role, department, and semester

---

## 🗂️ Project Structure

```
├── backend/
│   ├── index.js          — Express API server
│   ├── db.js             — SQLite database setup & schema
│   ├── search-core.js    — Tokenizer & indexer
│   ├── indexer.js        — Background index worker
│   └── query-handler.js  — Background search worker
├── frontend/
│   ├── App.jsx           — Main React application
│   ├── AuthScreen.jsx    — Login / password-reset screen
│   ├── style.css         — Core styles
│   └── extended.css      — Extended component styles
├── data/                 — SQLite database & search index
├── uploads/              — Uploaded files
├── scripts/              — Utility & seed scripts
├── dev.js                — Runs backend + frontend together
├── vite.config.js        — Frontend build config
└── .env.example          — Environment variable template
```

---

## 🌐 GitHub Hosting / Deployment

1. **Clone the repo** and run `npm install`
2. Copy `.env.example` to `.env` and set a strong `SESSION_SECRET`
3. Set `NODE_ENV=production` in your `.env`
4. Build the frontend: `npm run build`
5. Start the server: `npm start` (runs only the backend which serves the built `dist/`)

> The built `dist/` folder is served as static files by the backend. No separate frontend server needed in production.

---

## 📖 Documentation

- [API.md](API.md) — HTTP endpoint reference
- [REQUIREMENTS.md](REQUIREMENTS.md) — Functional requirements
- [WORKFLOW.md](WORKFLOW.md) — System workflow
- [ENGINE_DESIGN.md](ENGINE_DESIGN.md) — Search engine internals
