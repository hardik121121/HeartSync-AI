# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

### Backend (`backend/`)
```bash
npm install       # Install dependencies
npm run dev       # Start with nodemon (auto-reload)
npm start         # Start production server
```

### Frontend (`frontend/`)
```bash
npm install       # Install dependencies
npm start         # Dev server at http://localhost:3000
npm run build     # Production build
npm test          # Run tests
```

### Environment Setup
Copy `backend/.env.example` to `backend/.env` and fill in:
- `MONGODB_URI` — MongoDB connection string (default: `mongodb://localhost:27017/heartsync`)
- `JWT_SECRET` — any long random string
- `HF_API_KEY` — Hugging Face API key (free tier works)
- `PORT` — defaults to 4000

The frontend proxies API requests to `http://localhost:4000` (configured in `frontend/package.json`).

## Architecture

This is a MERN-style mental wellness chat app with an AI companion that performs emotion detection and empathetic response generation.

### Request Flow
```
React Frontend (port 3000)
  → Express Backend (port 4000)
      → MongoDB (persistence)
      → Hugging Face API (emotion classification + chat generation)
```

### Backend (`backend/`)
- **server.js** — Express setup, MongoDB connection, CORS (restricted to localhost:3000), mounts routes
- **authRoutes.js** — `/api/auth/register` and `/api/auth/login`; bcrypt password hashing, JWT issuance (7-day expiry)
- **chatRoutes.js** — `/api/chat/message` and `/api/chat/history`; orchestrates the AI pipeline
- **aiService.js** — The AI pipeline (in order): crisis detection → moderation → emotion classification → reply generation
  - Emotion model: `j-hartmann/emotion-english-distilroberta-base`
  - Chat model: `Qwen/Qwen2.5-72B-Instruct` via Hugging Face router (OpenAI-compatible)
- **middleware.js** — JWT verification for protected routes
- **models.js** — Mongoose schemas: `User` (credentials) and `Message` (chat history with emotion metadata)

### Frontend (`frontend/src/`)
- **App.js** — Top-level routing: shows `LoginPage` if unauthenticated, `ChatPage` if authenticated
- **useAuth.js** — Custom hook managing auth state from localStorage
- **api.js** — All HTTP calls to the backend (login, register, sendMessage, getHistory)
- **components/LoginPage.jsx** — Register/login form
- **components/ChatPage.jsx** — Chat UI with emotion badges, typing indicator, quick-prompt chips
- **index.css** — Design system via CSS custom properties (colors, typography, spacing, shadows)

### Design Tokens (index.css)
- Fonts: DM Sans (body), Fraunces (headings) via Google Fonts
- Primary accent: Rose (`#e8604c`)
- Emotion colors: Teal, Amber, Blue mapped to emotion categories

### API Endpoints
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/auth/register` | — | Register (name, email, password) |
| POST | `/api/auth/login` | — | Login → JWT |
| GET | `/api/chat/history` | JWT | Last 50 messages |
| POST | `/api/chat/message` | JWT | Send message, get AI reply |
| GET | `/api/health` | — | Health check |

All protected routes require `Authorization: Bearer <token>` header.
