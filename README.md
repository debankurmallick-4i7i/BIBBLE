# BIBBLE — AI Creative Companion

> **Think freely. Create deeply. Refine intelligently.**  
> A multilingual AI creative companion for brainstorming, writing, exploring ideas, and refining creative work.

**Product:** BIBBLE  
**Languages:** Bengali, English, and Banglish  
**Status:** Live web application — actively evolving  
**Live site:** https://bibble-plum.vercel.app  
**Backend API:** https://bibble-backend.onrender.com  
**Repository:** https://github.com/debankurmallick-4i7i/BIBBLE

---

## 1. What is BIBBLE?

BIBBLE is an AI-powered creative companion designed to help people turn unfinished thoughts, rough ideas, and creative impulses into meaningful work.

Rather than being limited to one-shot prompt-and-response generation, BIBBLE is envisioned as a companion for the creative process: helping users brainstorm, explore possibilities, write, refine, and think through ideas.

BIBBLE is being built with a multilingual-first approach, supporting natural creative work in **Bengali, English, and Banglish**.

The long-term vision includes both an approachable chat experience and a more focused creative workspace for longer projects.

---

## 2. Product experience

### AI Companion

BIBBLE's chat experience is intended to make creative exploration feel natural and approachable.

The broader product direction includes:

- Brainstorming from rough or incomplete ideas.
- Creative writing and ideation.
- Exploring different directions, tones, and approaches.
- Working naturally across Bengali, English, and Banglish.
- Iteratively refining ideas through conversation.

### Creative Workspace — long-term vision

The creative workspace is intended to support deeper and more structured work, including:

- Developing characters, themes, scenes, and story structure.
- Working with longer creative projects.
- Reviewing dialogue, pacing, continuity, and narrative structure.
- Researching writing and filmmaking techniques when useful.
- Offering alternatives while preserving the creator's control over their original work.

These capabilities represent the product vision; not every item is implemented yet.

---

## 3. Current project status

BIBBLE has moved beyond its original starter scaffold. The application is deployed and its live login and AI chat flow have been tested.

| Area | Current status |
|---|---|
| React frontend | Implemented and deployed |
| FastAPI backend | Implemented and deployed |
| Live frontend/backend connection | Working |
| User authentication | Implemented; live login tested |
| AI chat | Implemented; live chat tested |
| Supabase integration | Connected |
| Environment-based API configuration | Implemented |
| Production frontend deployment | Vercel |
| Production backend deployment | Render |
| Creative Studio / long-form workspace | Evolving |
| Advanced research and source-backed workflows | Future development / evolving |
| Document upload and deep document analysis | Future development / evolving |
| Project memory and version history | Future development / evolving |
| Subscription and sponsorship features | Future phase |

The feature table is intentionally conservative. Features are described as implemented only where they have been confirmed in the deployed application.

---

## 4. Technology stack

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | React, TypeScript, Vite | Web application interface |
| Backend | Python, FastAPI | API and server-side application logic |
| Database and authentication | Supabase, PostgreSQL | Authentication and persistent data |
| AI providers | Gemini and OpenRouter integrations | AI-powered functionality |
| Frontend hosting | Vercel | Production web deployment |
| Backend hosting | Render | Production API deployment |
| Version control | Git and GitHub | Source code and deployment workflow |

The frontend and backend are deployed separately. The frontend communicates with the backend through the configured API base URL. Backend secrets and provider credentials are kept server-side.

---

## 5. Architecture

```text
                    User / Browser
                          |
                          v
              React + TypeScript Frontend
                     (Vercel)
                          |
             HTTPS API requests
                          |
                          v
                 FastAPI Backend
                    (Render)
                   /    |     \
                  /     |      \
                 v      v       v
            Supabase  AI APIs  Application
           Auth/DB   Providers  Logic
```

### Deployment responsibilities

- **Vercel:** Builds and hosts the frontend.
- **Render:** Runs the FastAPI backend.
- **Supabase:** Provides authentication and database services.
- **AI providers:** Supply model inference through backend integrations.

The frontend does not contain private AI-provider keys or Supabase service-role credentials.

---

## 6. Repository structure

The repository contains separate frontend and backend applications.

```text
BIBBLE/
├── README.md
├── .gitignore
├── frontend/
│   ├── .env.example
│   ├── .env.local              # Local only; ignored by Git
│   ├── package.json
│   ├── index.html
│   └── src/
│       ├── App.tsx
│       ├── index.css
│       ├── main.tsx
│       ├── components/
│       └── services/
│            └── api.ts
└── backend/
    ├── .env.example
    ├── .env                   # Local only; ignored by Git
    ├── requirements.txt
    └── app/
        └── main.py
```

> This is a simplified, representative structure. The project contains additional components, styles, and modules that may evolve as development continues.

---

## 7. Running BIBBLE locally

### Prerequisites

Install:

- [Git](https://git-scm.com/downloads)
- [Node.js](https://nodejs.org/)
- [Python](https://www.python.org/downloads/)
- [Visual Studio Code](https://code.visualstudio.com/)

Check the installations in PowerShell:

```powershell
node --version
npm --version
py --version
git --version
```

### Clone the repository

```powershell
git clone https://github.com/debankurmallick-4i7i/BIBBLE.git
cd BIBBLE
```

### A. Start the frontend

```powershell
cd frontend
npm install
```

Create a local `.env.local` file in the `frontend` directory with:

```env
VITE_API_BASE_URL=http://localhost:8000
```

Start Vite:

```powershell
npm run dev
```

Open the local URL printed by Vite, normally:

```text
http://localhost:5173
```

### B. Start the backend

Open a second terminal in the repository's `backend` directory.

Create and activate a virtual environment:

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
```

Install the dependencies:

```powershell
pip install -r requirements.txt
```

Create the local environment file from the template:

```powershell
Copy-Item .env.example .env
```

Fill in the required values in `backend/.env` using your own service credentials. Then start the backend:

```powershell
uvicorn app.main:app --reload
```

The backend normally runs at:

```text
http://localhost:8000
```

API documentation is available at:

```text
http://localhost:8000/docs
```

Use the health endpoint to check whether the backend is responding:

```text
http://localhost:8000/api/health
```

---

## 8. Environment variables and secrets

BIBBLE uses environment variables to configure the frontend, backend, database, and AI-provider integrations.

### Frontend

```env
VITE_API_BASE_URL=http://localhost:8000
```

In production, this is configured to point to the deployed backend.

**Important:** Variables with the `VITE_` prefix are included in the frontend build and are visible to users in their browser. Only public configuration should be stored in frontend variables.

Never place the following in frontend variables:

- AI-provider API keys
- Supabase service-role keys
- Private tokens
- Passwords
- Other server-side secrets

### Backend

The backend environment file uses the following variable names:

```env
APP_ENV=development
FRONTEND_ORIGIN=http://localhost:5173

SUPABASE_URL=
SUPABASE_KEY=
SUPABASE_SERVICE_ROLE_KEY=

GEMINI_API_KEY=
OPENROUTER_API_KEY=
```

Use your own credentials and the current `.env.example` as the authoritative list of variables required by the checked-out code.

### Secret-handling rules

- Never commit `.env` or `.env.local` files.
- Never hard-code credentials in source code.
- Keep backend secrets in the backend environment or hosting provider's environment-variable settings.
- Do not share API keys in screenshots, issues, public repositories, or chat.
- Rotate a key immediately if it is accidentally exposed.

---

## 9. Deployment

BIBBLE is deployed as two separate services.

### Frontend — Vercel

The frontend is hosted on Vercel.

- **Production URL:** https://bibble-plum.vercel.app
- **Repository:** GitHub — BIBBLE
- **Root directory:** `frontend`
- **Build command:** `npm run build`
- **Output directory:** `dist`

### Backend — Render

The backend is hosted on Render.

- **Service:** `bibble-backend`
- **Backend URL:** https://bibble-backend.onrender.com
- **Root directory:** `backend`
- **Build command:** `pip install -r requirements.txt`
- **Start command:**

```bash
uvicorn app.main:app --host 0.0.0.0 --port $PORT
```

- **Health-check path:** `/api/health`

The Render free service may spin down after inactivity. The first request after an idle period can take longer while the service wakes up.

### Automatic deployments

The deployment services are connected to the GitHub repository.

The typical workflow is:

1. Make and test changes locally.
2. Commit the changes.
3. Push to the GitHub branch connected to deployment.
4. Vercel builds and deploys frontend changes.
5. Render builds and deploys backend changes.

A local development environment is not required for the production site to remain hosted.

---

## 10. Git and GitHub workflow

For a simple solo workflow using the `main` branch:

```powershell
git status
git add <files-you-intend-to-commit>
git commit -m "Describe your change"
git push origin main
```

Before committing, review the files that are staged:

```powershell
git status
```

Do not blindly stage everything if the repository contains local backups, environment files, credentials, generated files, or unrelated changes.

For larger features, use branches such as:

- `feature/creative-workspace`
- `feature/document-analysis`
- `feature/research-workflow`
- `fix/authentication`
- `fix/chat-interface`

Use Pull Requests to review and merge feature branches when collaborating.

---

## 11. Security and privacy

Security and privacy are important as BIBBLE evolves into a platform for creative work.

- Keep AI-provider keys on the backend.
- Never commit real environment files or credentials.
- Use Supabase Row Level Security where appropriate to protect user-owned data.
- Validate uploaded files and enforce size/type limits before processing.
- Treat uploaded documents and external web content as untrusted input.
- Scope project context and memory to the appropriate user/project.
- Preserve original writing when applying AI-assisted edits.
- Do not share private creative documents with sponsors or advertising partners.
- Clearly label sponsored content if sponsorship features are introduced.
- Review third-party AI-provider data handling and retention policies before sending sensitive or unpublished material.

---

## 12. Product principles

1. **Human creativity stays in control.** BIBBLE assists; the creator decides.
2. **Chat first, complexity later.** The experience should be welcoming and easy to understand.
3. **Multilingual by design.** Bengali, English, and Banglish are central to the product.
4. **Preserve the creator's voice.** Suggestions should improve work without erasing its originality.
5. **Research should be traceable.** When research-backed claims are presented, sources should be accessible.
6. **Respect privacy.** User work should not be treated as advertising material.
7. **Be transparent.** AI-generated content and sponsored recommendations should be clearly represented.
8. **Iterative creativity.** Good creative work often emerges through conversation, experimentation, and refinement.

---

## 13. Development roadmap

The project is actively evolving. The roadmap reflects the broader vision, not a promise that every feature is currently available.

### Foundation — Completed

- [x] React frontend foundation
- [x] FastAPI backend foundation
- [x] Frontend/backend integration
- [x] Supabase connection
- [x] Authentication flow
- [x] AI chat integration
- [x] Production frontend deployment
- [x] Production backend deployment
- [x] GitHub-connected deployment workflow

### Product experience — Ongoing

- [ ] Continue refining the Companion chat experience
- [ ] Improve UI responsiveness and accessibility
- [ ] Improve conversation handling and user experience
- [ ] Expand multilingual creative workflows

### Creative tools — Planned / evolving

- [ ] Dedicated creative-writing workflows
- [ ] Structured character, theme, and scene development
- [ ] Creative critique and revision workflows
- [ ] Document upload and analysis
- [ ] Project-specific context and memory
- [ ] Version history and reversible edits

### Research — Planned / evolving

- [ ] Context-aware research when useful
- [ ] Source links and citations
- [ ] Research summaries for creative projects
- [ ] Distinguish factual sources from AI interpretation

### Future product phases

- [ ] Collaboration features
- [ ] Usage limits and subscription options
- [ ] Transparent sponsorships for relevant creative tools
- [ ] Professional workflows for longer creative projects

---

## 14. Business model — future plans

The initial focus is on making BIBBLE useful and reliable.

Potential future options include:

- A free allowance for everyday creative use.
- Optional subscriptions for higher usage or advanced tools.
- Professional features for larger creative projects.
- Relevant, clearly labelled sponsorships for creative tools and services.

Sponsored placement must not be disguised as neutral advice or influence research results. BIBBLE's users' creative documents should not be sold or shared with sponsors.

Payment processing, subscription entitlements, and sponsorship features are future considerations and should not be assumed to be implemented.

---

## 15. Contributing

BIBBLE is an evolving student project.

Before starting a significant contribution:

1. Describe the proposed change or feature.
2. Identify the relevant files and scope.
3. Coordinate with other contributors.
4. Create a feature branch when appropriate.
5. Make focused commits.
6. Test locally.
7. Submit a Pull Request with a clear explanation and testing notes.

Avoid having multiple contributors modify the same files simultaneously without coordination.

---

## 16. License

No open-source license has currently been selected.

Until a license is added, do not assume that others have permission to reuse, distribute, modify, or commercially exploit this repository. A license should be chosen before inviting broad public contributions.

---

## 17. Acknowledgements

BIBBLE is an independent student project.

Third-party services, product names, APIs, frameworks, and trademarks belong to their respective owners. Their use is subject to their applicable terms and policies.

---

<p align="center">

**BIBBLE — Your imagination, with a creative partner.**

</p>
