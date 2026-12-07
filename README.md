# Vilican Import AI Assistant

Full-stack prototype (**React + Python FastAPI + LLM REST API**) built for **Task A: Import AI Assistant for Vilican**.

## Repository Structure
- `SUBMISSION.md` — Complete HR assignment submission covering Solution Outline, Data Plan, Build Plan, Prototype overview, and Prompt Design.
- `docs/` — Individual deliverables (`1_Solution_Outline.md`, `2_Data_Plan.md`, `3_Build_Plan.md`, `4_Prompt_Design.md`).
- `backend/` — Python FastAPI backend (`httpx` LLM REST client for OpenAI & Gemini REST APIs, RAG over Vilican internal docs + Indian HSN tariff records, deterministic Indian Customs duty calculator, and `pytest` suite).
- `frontend/` — React + Vite web application.

---

## Quick Start (Local Development)

### 1. Run Python FastAPI Backend
```powershell
cd "d:\AI Assistant\backend"
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```
*(Optional)* Copy `backend/.env.example` to `backend/.env` and add an `LLM_API_KEY` or `GEMINI_API_KEY` (or leave `LLM_PROVIDER=demo` for immediate zero-key Grounded Demo mode; you can also configure your LLM REST API key directly inside the React UI's **LLM REST Settings** modal).

### 2. Run React Frontend
In a second terminal:
```powershell
cd "d:\AI Assistant\frontend"
npm run dev
```
Open **http://localhost:5173** in your browser.

### 3. Run Automated Backend Tests
```powershell
cd "d:\AI Assistant\backend"
.\.venv\Scripts\python.exe -m pytest
```
