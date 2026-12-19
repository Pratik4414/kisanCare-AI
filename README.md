# KisanCare AI

Multilingual farmer advisory web application (**team project**, approximately 3–4 members) combining a React + Vite frontend with an Express + Gemini API backend.

## Overview

KisanCare AI provides crop and farming guidance interfaces in multiple languages (English, Hindi, and Marathi), along with a dashboard, query workflow, profile view, and an optional Gemini-powered advisory chat server.

## Tech Stack

- **Frontend:** React 18, Vite 5, React Router 6, Lucide React, CSS
- **Backend (`backend/`):** Node.js (ESM), Express 5, CORS, Dotenv, Google Gemini REST API (`gemini-2.5-flash-lite`)

## Folder Structure

```text
kisanCare-AI/
├── backend/
│   ├── .env.example       # Environment variable template
│   ├── package.json       # Express server config (ESM)
│   └── server.js          # /health and /chat API endpoints
├── src/
│   ├── components/        # Reusable UI, chatbot, query interface, route guards
│   ├── context/           # AuthContext (demo localStorage auth) & TranslationContext
│   ├── engine/            # Advisory rules, crop profiles/history, weather simulation
│   ├── hooks/             # Custom React hooks
│   └── pages/             # Homepage, Login, Register, Dashboard, Profile
├── index.html
├── package.json
└── vite.config.js
```

## Setup & Local Development

### Prerequisites
- Node.js 20+
- npm
- A Google Gemini API key (only needed for the live `/chat` endpoint)

### 1. Frontend

```bash
git clone https://github.com/Pratik4414/kisanCare-AI.git
cd kisanCare-AI
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

### 2. Backend (`backend/`)

```bash
cd backend
npm install
cp .env.example .env   # Windows PowerShell: Copy-Item .env.example .env
# Edit .env and add your GEMINI_API_KEY
npm start
```

Syntax check:

```bash
npm run check
```

## Environment Variables (`backend/.env`)

```ini
GEMINI_API_KEY=your_gemini_api_key
PORT=5000
CORS_ORIGIN=http://localhost:5173
```

Never commit `backend/.env`.

## API Endpoints

- `GET /` — Basic server status text
- `GET /health` — JSON health check (`{ "status": "ok" }`)
- `POST /chat` — Accepts `{ "message": "...", "sessionId": "optional" }` and returns `{ "reply": "..." }` from Gemini with agriculture-only system instructions and bounded per-session history.

## Contributors & Attribution

This repository is a **collaborative team project** (~3–4 members) uploaded in a single commit, so Git commit history does not break down individual authorship across features. Please credit all team members explicitly when presenting this project.

## Limitations & Prototype Notes

- **Demo Authentication Only:** `src/context/AuthContext.jsx` stores user records in browser `localStorage` with plaintext password comparison. Do **not** treat this as production authentication.
- **Hardcoded Local Chat URL & Duplicate Variants:** The legacy `KisanChatbot.jsx` (used by the unrouted `EnhancedDashboard.jsx`) hardcodes `http://localhost:5000/chat`, while `App.jsx` currently renders `FullyTranslatedDashboard` and `FloatingChatbot`. Backup/variant files (`src/App-backup.jsx`, `src/pages/EnhancedDashboard.jsx`, `src/components/QueryInterfaceTranslated.jsx`) are still present.
- **Unused Backend Packages:** `@google/genai` and `axios` are listed in `backend/package.json` while `server.js` uses built-in `fetch`.
- **In-Memory Sessions:** Session history is kept in a bounded in-memory `Map` and resets on server restart.
- No automated frontend or backend test suite exists yet.

## Future Improvements

- Replace `localStorage` auth with real backend authentication (hashed passwords + JWT/sessions).
- Remove unused backup/variant files and unused backend packages during lockfile cleanup.
- Move the frontend chatbot API base URL to `import.meta.env.VITE_API_URL`.
- Add unit and API integration tests.
