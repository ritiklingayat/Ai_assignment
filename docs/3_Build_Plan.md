# 3. Build Plan: Technology Stack & Architecture

## Selected Stack
- **Frontend:** **React 18 + Vite** (`lucide-react` icons, clean responsive enterprise UI)
- **Backend:** **Python 3.9+ with FastAPI + Pydantic + `httpx`**
- **AI / Reasoning Layer:** **Direct LLM REST API Integration** (supports OpenAI REST `/v1/chat/completions`, Google Gemini REST `:generateContent`, or any OpenAI-compatible REST endpoint, plus a zero-key Grounded Demo mode for immediate testing)
- **Knowledge Grounding & Duty Engine:** Lightweight JSON/RAG retrieval layer + deterministic Python Indian Customs duty waterfall calculator

---

## Why This Stack (vs. Bubble / Make / Google Sheets)?

| Criterion | React + Python FastAPI + LLM REST API (Chosen) | Bubble / Make / Google Sheets |
| :--- | :--- | :--- |
| **Deterministic Duty Math** | Python executes exact BCD -> SWS (10% on BCD) -> IGST waterfall math independently of the LLM, eliminating floating-point or AI arithmetic errors. | Spreadsheet formulas or Make routers become fragile for multi-component conditional cesses (AIDC, Health Cess, FTA overrides). |
| **Direct LLM REST Control** | Pure `httpx` REST calls enforce structured JSON output (`response_format` / `responseMimeType`), timeouts, retries, and provider portability (switch between OpenAI, Gemini, or self-hosted vLLM/Ollama with one `.env` change). | Low-code AI connectors often hide prompt/JSON schema controls and incur per-task automation fees at scale. |
| **Data Security & Compliance** | Internal Vilican SOPs, supplier BOMs, and shipment values stay inside Vilican's backend/VPC; API keys never expose to client bundles when configured via `.env`. | Third-party iPaaS tools (Make/Zapier) route sensitive commercial invoice data through external multi-tenant queues. |
| **Extensible Roadmap** | Ready to swap local JSON retrieval for `pgvector` / Qdrant embeddings, add SSO (OAuth2), or hook directly into Vilican's ERP/CHA email workflows. | Hits performance and schema ceilings quickly as tariff schedules grow to 12,000+ ITC-HS lines. |

---

## Architecture Flow

```text
[React UI]  --POST /api/classify-->  [FastAPI Backend]
                                          |
                     +--------------------+--------------------+
                     |                                         |
                     v                                         v
         [Knowledge Base Retrieval]               [Deterministic Duty Engine]
    (hsn_tariff_data.json + vilican_docs)      (CIF -> BCD -> SWS -> AIDC -> IGST)
                     |                                         ^
                     +--------> [LLM REST Client (httpx)] -----+
                              (OpenAI REST / Gemini REST / Demo)
```

## Production Rollout Phases
- **Phase 1 (Current Prototype - Week 1):** Working React + FastAPI app with seeded Chapter 39/84/85/90 HSN records, Vilican SOP precedents, live LLM REST API toggle, and interactive duty calculator.
- **Phase 2 (Weeks 2–3):** Ingest full 12,000+ Indian ITC-HS 8-digit schedule into PostgreSQL + `pgvector` for semantic + keyword hybrid search, plus PDF datasheet upload (BOM/spec extraction).
- **Phase 3 (Weeks 4–6):** Automated CBIC/DGFT notification scraper with Compliance approval queue, SSO login, and ERP Purchase Order webhook integration.
