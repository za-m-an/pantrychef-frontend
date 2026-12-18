# PantryChef

**Plan meals from what is already in your kitchen.**

- **Live Production App (Vercel)**: https://pantrychef-pied.vercel.app
- **Live GraphRAG AI Backend (Render Docker)**: https://pantrychef-ai-backend-n6nx.onrender.com
- **Frontend GitHub Repo**: https://github.com/za-m-an/pantrychef-frontend
- **AI Backend GitHub Repo**: https://github.com/za-m-an/pantrychef-ai-backend

## Demo Admin Login
- **URL**: https://pantrychef-pied.vercel.app/admin
- **Password**: `admin`

## Architecture
- **Frontend & Serverless API (`frontend/`)**: Next.js 16 (App Router), TypeScript, Tailwind CSS, Drizzle ORM + `@neondatabase/serverless`, Better Auth schema, deployed on Vercel.
- **Culinary GraphRAG AI Backend (`ai-backend/`)**: Python 3.12 + FastAPI + NetworkX Culinary Knowledge Graph (`kg_nodes`, `kg_edges`) + 5-provider dynamic LLM router (**Google Gemini, Anthropic, DeepSeek, OpenRouter, OpenAI**) with keys & active model stored in Neon DB, deployed via Docker on Render.
- **Database (`database/`)**: Neon PostgreSQL with Drizzle ORM.

## Environment Variables
### Frontend (`frontend/.env.local`)
- `DATABASE_URL`
- `AI_BACKEND_URL`
- `AI_SERVICE_SECRET`
- `ADMIN_SESSION_SECRET`

### AI Backend (`ai-backend/.env`)
- `DATABASE_URL`
- `AI_SERVICE_SECRET`
