<p align="center"><img src="docs/images/banner.svg" alt="BIBBLE - AI creative companion" width="100%"></p>

<p align="center">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-6-3178C6?style=for-the-badge&logo=typescript&logoColor=white">
  <img alt="FastAPI" src="https://img.shields.io/badge/FastAPI-Python-009688?style=for-the-badge&logo=fastapi&logoColor=white">
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-Auth_+_DB-3FCF8E?style=for-the-badge&logo=supabase&logoColor=black">
</p>

<p align="center">
  <b>Think freely. Create deeply. Refine intelligently.</b><br>
  <a href="https://bibble-plum.vercel.app"><b>Live app</b></a> ·
  <a href="#-features">Features</a> ·
  <a href="#-run-locally">Run locally</a> ·
  <a href="#-api">API</a> ·
  <a href="#-roadmap">Roadmap</a>
</p>

BIBBLE is a creative companion that helps turn unfinished thoughts into stories, poems,
songs and screenplays, with **Bengali, English and Banglish** at its heart.

<p align="center"><img src="docs/images/dashboard.jpg" alt="BIBBLE dashboard" width="90%"></p>

## ✨ Features

| | |
|---|---|
| 💬 **AI Companion** | Streaming chat with saved, renameable conversations |
| ✍️ **Writing Studio** | Creative documents with autosave |
| 📁 **Projects** | Create, edit and delete story, poetry, song and screenplay projects |
| 🧩 **Templates** | Four guided starting points |
| 🪄 **Creative tools** | Refine writing, rewrite, translate, explain metaphors |
| 🔀 **Model failover** | Picks a model order by task and falls back if one fails |
| 🔐 **Accounts** | Sign-up, login and profile through Supabase |
| 🐣 **Mascots** | Characters that react on the login screen |

## 📸 Screens

<p align="center"><img src="docs/images/login.jpg" alt="Login screen with mascots" width="90%"></p>

| AI Companion | Templates |
|---|---|
| ![AI Companion workspace](docs/images/companion.jpg) | ![Creative templates](docs/images/templates.jpg) |

<sub>Screenshots show the local app with sample account and project data.</sub>

## 🧠 Architecture

```mermaid
flowchart LR
    U["👤 Browser"] --> F["React + TypeScript<br/>Vercel"]
    F -- "HTTPS / streaming" --> B["FastAPI<br/>Render"]
    B --> S[("Supabase<br/>Auth + PostgreSQL")]
    B --> G["Google Gemini API"]
    B --> O["OpenRouter"]
```

### How a model is chosen

| Request | First choice, then fallbacks |
|---|---|
| Poetry, lyrics and general creative requests | ERNIE → Nemotron → Gemini |
| Stories and worldbuilding | Nemotron → ERNIE → Gemini |
| Light edits such as grammar or shortening | Gemini → ERNIE → Nemotron |

Model IDs are set at the top of [`backend/app/ai_service.py`](backend/app/ai_service.py).

## 🚀 Run locally

**Requirements:** Git, Node.js (current LTS), Python 3.10+, a Supabase project, and Gemini and OpenRouter API keys.

```powershell
git clone https://github.com/debankurmallick-4i7i/BIBBLE.git
cd BIBBLE
```

**1. Backend**

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env      # then fill in your keys
uvicorn app.main:app --reload
```

API: `http://localhost:8000` · Docs: `http://localhost:8000/docs`

**2. Frontend** (second terminal, from the project root)

```powershell
cd frontend
npm install
Copy-Item .env.example .env.local
npm run dev
```

Open `http://localhost:5173`.

> [!NOTE]
> The database schema is not included in this repository, so your Supabase project needs matching tables and Row Level Security policies.

### Environment variables

| File | Variable | Purpose |
|---|---|---|
| `backend/.env` | `SUPABASE_URL`, `SUPABASE_KEY` | Database and authentication |
| `backend/.env` | `SUPABASE_SERVICE_ROLE_KEY` | Privileged server-side access |
| `backend/.env` | `GEMINI_API_KEY`, `OPENROUTER_API_KEY` | AI providers |
| `backend/.env` | `APP_ENV`, `FRONTEND_ORIGIN` | Application settings and password-reset redirect origin |
| `backend/.env` | `AI_GENERATION_PER_MINUTE_LIMIT`, `AI_GENERATION_PER_DAY_LIMIT` | Per-user AI generation limits (defaults: 5/minute, 50/day) |
| `frontend/.env.local` | `VITE_API_BASE_URL` | Backend address |

> [!WARNING]
> Never commit real `.env` files. Anything prefixed `VITE_` is visible in the browser, so never put keys there. Rotate any key that gets exposed.

The generation limiter is in-memory and uses fixed UTC minute/day windows. Limits reset when the backend restarts and are not shared across multiple backend instances. It is a basic per-process guard, not a distributed rate limiter.

For password recovery, set `FRONTEND_ORIGIN` on the backend to the deployed frontend origin and add `<FRONTEND_ORIGIN>/?password-reset=1` to Supabase Auth's allowed redirect URLs. The example uses `http://localhost:5173` for local development; production must use the deployed HTTPS origin.

Allowed frontend origins are listed in the CORS settings in `backend/app/main.py`; add yours when deploying elsewhere.

## 🔌 API

| Route | Purpose |
|---|---|
| `GET /api/health` | Health check |
| `POST /api/auth/register`, `/api/auth/login`, `/api/auth/refresh` | Accounts and session refresh |
| `POST /api/auth/password-reset/request`, `/api/auth/password-reset/complete` | Password recovery |
| `GET` `PATCH /api/auth/me` | Profile |
| `/api/projects` | Project create, read, update, delete |
| `/api/conversations` | Conversations and messages |
| `POST /api/conversations/{id}/generate` | Streamed AI reply |
| `/api/documents` | Document create, read, update, delete |

## 🌍 Deployment

| | Frontend (Vercel) | Backend (Render) |
|---|---|---|
| Root directory | `frontend` | `backend` |
| Build | `npm run build` | `pip install -r requirements.txt` |
| Output / start | `dist` | `uvicorn app.main:app --host 0.0.0.0 --port $PORT` |
| URL | [bibble-plum.vercel.app](https://bibble-plum.vercel.app) | [bibble-backend.onrender.com](https://bibble-backend.onrender.com) |

On Render's free tier, the first request after a quiet period can be slow.

## 🗂️ Project structure

```
BIBBLE/
├── frontend/src/
│   ├── pages/          # Dashboard, AIWorkspace, MyProjects, Templates
│   ├── components/     # mascots, sidebar, clock
│   └── services/api.ts # API client
└── backend/app/
    ├── main.py         # routes and auth
    └── ai_service.py   # model routing and streaming
```

## 🗺️ Roadmap

- [x] Authentication, AI chat and production deployment
- [x] Projects, templates and autosaving documents
- [ ] Better responsiveness and accessibility
- [ ] Character, theme and scene development tools
- [ ] Document upload and analysis
- [ ] Project memory and version history
- [ ] Research with citations
- [ ] Collaboration, usage plans and clearly labelled sponsorships

## 💡 Principles

**You stay in control.** BIBBLE assists, preserves your voice and respects your privacy.
Your creative work is not advertising material.

## 🤝 Contributing

Describe your idea first, work on a feature branch, test locally and open a pull request.

## 👤 Author

**Debankur Mallick** · [@debankurmallick-4i7i](https://github.com/debankurmallick-4i7i)

## 📄 License

No open-source license has been selected yet. Please do not assume permission to reuse or distribute this code.

<sub>Third-party services and trademarks belong to their respective owners.</sub>
