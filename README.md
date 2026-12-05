# MINEVERSE AI — Powered by TerraDiff

> **Sustainability Decision-Support Platform:** Cross-check self-reported mining inspection PDFs against Sentinel-2 satellite change detection and simulate long-term land restoration.

## Architecture
- **Frontend (`frontend/`)**: React + Vite + TypeScript, Tailwind CSS, `react-leaflet`, Recharts, Lucide React
- **Backend (`backend/`)**: Python + FastAPI + Uvicorn
- **TerraDiff (`backend/terradiff/`)**: NumPy (NDVI, NDWI, NDBI), Tifffile, Pillow (accessible patterned overlays)
- **Mineverse AI (`backend/mineverse/`)**: PyMuPDF (`fitz`) + Google Gemini (`gemini-2.5-flash`) with cached fallback
- **Database & Auth**: Supabase (email login, `analyses` table, `analytics_events` table) with local demo fallback

---

## Local Setup

### 1. Environment Variables
Copy `.env.example` to `backend/.env` and `frontend/.env` and fill in your keys (or leave blank to run in offline/demo fallback mode):
- `GEMINI_API_KEY` (optional for demo; falls back to cached verification if omitted)
- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `VITE_SUPABASE_ANON_KEY` (optional; "Try Demo" works without Supabase)

### 2. Run Backend (FastAPI)
```bash
cd mineverse-ai/backend
python -m venv .venv
.venv\Scripts\activate      # Windows
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```
On startup, `ensure_seeded_assets()` automatically generates cached `.tif` Sentinel-2 bands, PNG overlays, and sample inspection PDFs.

### 3. Run Frontend (React + Vite)
```bash
cd mineverse-ai/frontend
npm install
npm run dev
```
Open `http://localhost:5173` and click **Try Demo (No Signup)**.

---

## API Endpoints
- `GET /sites` — 3 preloaded mining sites with cached metrics
- `GET /change-map/{site_id}` — TerraDiff before/after images, patterned overlays, and legend
- `POST /analyze-report` — Upload PDF (max 10 MB) or run seeded sample PDF via Gemini 2.5 Flash
- `POST /simulate` — Land restoration projection vs. do-nothing baseline (`ESTIMATE`)
- `GET /history` — Saved compliance analyses
- `POST /analytics` — Log key user events

## Hosting
- **Frontend**: Deploy `frontend/` to **Vercel** (`VITE_API_BASE_URL` pointing to Render URL).
- **Backend**: Deploy `backend/` to **Render** (`uvicorn main:app --host 0.0.0.0 --port $PORT`).
- **Supabase**: Run `supabase_schema.sql` in the Supabase SQL Editor.
