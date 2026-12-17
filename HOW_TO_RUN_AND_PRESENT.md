# CourseVault — Project Presentation & Run Guide

## 1. Quick Start (Run the Application)

### Prerequisites
- Node.js (version 20+ recommended)

### Steps
1. Open terminal inside the extracted project folder (`CourseVault/`).
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start both the backend server and frontend client:
   ```bash
   npm run dev
   ```
4. Open your browser at the Vite URL shown in terminal:
   `http://localhost:5180` (or `http://localhost:5173`)

### Demo Credentials
All demo accounts use password: `CourseVault123!`
- **Student Account:** `student@coursevault.local` (Search, filter, rate, bookmark, ask doubts)
- **Staff Account:** `staff@coursevault.local` (Upload resources, answer student doubts)
- **Admin Account:** `admin@coursevault.local` (User management, department/course settings, system logs)

---

## 2. How to View the SQL Database

The live relational database is located at:
`data/coursevault.sqlite`

It contains **15 normalized relational tables**:
- `users`
- `departments`
- `courses`
- `resources`
- `ratings`
- `messages`
- `notifications`
- `notification_preferences`
- `reports`
- `resource_versions`
- `search_history`
- `saved_resources`
- `reset_tokens`
- `audit_logs`
- `activity_logs`

### Option A: Using DB Browser for SQLite (Recommended for SQLite)
1. Download **DB Browser for SQLite** (free from https://sqlitebrowser.org).
2. Open DB Browser and click **"Open Database"**.
3. Select `data/coursevault.sqlite`.
4. Browse tables in **Database Structure**, view records in **Browse Data**, or execute custom queries in **Execute SQL**.

### Option B: Using Oracle SQL Developer
If your guide requires showing tables in **Oracle SQL Developer**:
1. Open Oracle SQL Developer and connect to your local connection (`xe_local`).
2. Open `data/coursevault_oracle.sql`.
3. Press **F5** (Run Script).
4. Refresh the **Tables** tree on the left to see all project tables and view columns/rows.

### Option C: Using VS Code SQLite Viewer
1. In VS Code, install the extension **"SQLite Viewer"**.
2. Click `data/coursevault.sqlite` in the VS Code file explorer.
3. Tables and rows will render directly in the editor tab.

---

## 3. Project Structure
- `backend/` — Express REST API, IPC worker orchestration, SQLite database access (`db.js`).
- `frontend/` — React 18 single-page application with responsive skeuomorphic UI.
- `data/` — SQLite database file, search index snapshot, upload files, and exported SQL scripts.
- `scripts/` — Benchmark, test, and database backup/restore scripts.
- `docs/` — System architecture design, API documentation, and review slides.
