# Task A Submission: Import AI Assistant for Vilican

**Submitted by:** Ritik  
**Role / Assignment:** Task A (Preferred) — Design & Build an "Import AI Assistant" for Vilican  
**Tech Stack:** React (Vite) Frontend + Python (FastAPI) Backend + Direct LLM REST API (`httpx`)

---

## Executive Summary
To reduce manual effort in pre-import HSN classification, duty estimation, and regulatory compliance checks at Vilican, I have designed the **Vilican Import AI Assistant** and built a **working full-stack prototype** (React + Python FastAPI + LLM REST API).

Every query returns all **5 required outputs** in a structured, audit-ready format:
1. **HSN Suggestions** (candidate 8-digit ITC-HS codes, confidence, classification rationale)
2. **Duty Structure** (BCD %, SWS 10% on BCD, AIDC, IGST %, effective total duty %, net cost after IGST ITC + live recalculation)
3. **Restrictions / Notes** (DGFT import policy + BIS CRS, WPC ETA, CDSCO, MNRE ALMM, CPCB EPR triggers)
4. **Key Documents** (interactive supplier document checklist including CAROTAR 2020 / COO when FTA applies)
5. **How to Verify** (exact verification steps + direct links to ICEGATE Trade Guide, DGFT, CBIC, BIS portals + retrieved Vilican internal SOPs)

---

## 1. One-Page Solution Outline
*(Full standalone version: `docs/1_Solution_Outline.md`)*

### Core Features
- **Plain-English Classification Engine:** Staff describe the item (or click common Vilican presets like Li-ion batteries, Wi-Fi/BLE IoT modules, industrial solenoid valves, LED drivers, bare PCBs, or medical monitors).
- **Grounded Retrieval + LLM REST Reasoning:** Backend retrieves matching Vilican SOPs/past clearance logs and Indian Customs tariff records before calling the LLM REST API (`OpenAI` or `Gemini` REST endpoints), preventing fabricated notifications.
- **Deterministic Duty Waterfall Calculator:** Python computes `Assessable Value (CIF) -> BCD -> SWS (10% of BCD) -> AIDC -> IGST Base -> IGST -> Net Cost after IGST Input Tax Credit`, with live rate overrides in the UI.
- **One-Click CHA Brief Export:** Copies a clean, formatted summary to clipboard for forwarding to Vilican's Customs House Agent (CHA) or Finance team.
- **Self-Updating Internal Precedent Log:** Staff can add new port clearance learnings (e.g., Nhava Sheva / Bengaluru ACC RMS queries) directly from the UI.

### How a Vilican Staff Member Uses It
1. **Pre-PO Check:** Enter product specs, origin country, end-use, and estimated CIF INR value (plus FTA toggle if claiming preferential origin).
2. **Assess Compliance & Cost:** Review suggested 8-digit HSNs, check BIS/WPC/CDSCO pre-shipment blockers, and verify landed cost.
3. **Portal Verification:** Follow the generated verification steps using the embedded ICEGATE / DGFT / CBIC / BIS portal links.
4. **Hand Off to CHA:** Tick off received supplier documents and click **Copy CHA Brief** to send to the customs broker.

---

## 2. Data Plan
*(Full standalone version: `docs/2_Data_Plan.md`)*

### Internal Data Sources
- **Vilican Import SOPs & Finance Valuation Policy** (`VIL-SOP-001`, `VIL-FIN-004`)
- **Past Shipment & Port RMS Clearance Logs** (e.g., Nhava Sheva Li-ion BIS/UN38.3 lessons, Bengaluru ACC Bare PCB vs. PCBA invoice-split precedent)
- **Approved SKU-to-HSN Master** (synced from Vilican ERP / CHA sign-off records)

### External Data Sources
- **CBIC Customs Tariff & Notifications** (Chapter schedules, BCD/SWS/AIDC rates, Notification 50/2017-Customs & 57/2017-Customs)
- **DGFT ITC-HS Import Policy** (Free / Restricted / Prohibited & chapter policy conditions)
- **ICEGATE Trade Guide & SWIFT** (live tariff lookup & PGA NOC triggers)
- **Regulatory QCO Portals** (BIS CRS, DoT WPC Saral Sanchar, CDSCO SUGAM, CPCB EPR)

### Update & Governance Cadence
- **Weekly & Budget-Day Sync:** Automated Python watcher checks CBIC Customs notifications and DGFT Public Notices; diffs enter a Compliance Lead approval queue before updating production tariff data.
- **Continuous Internal Loop:** Staff log port RMS queries via the UI's **Add Internal Precedent** form so institutional knowledge compounds across shipments.

---

## 3. Build Plan
*(Full standalone version: `docs/3_Build_Plan.md`)*

- **Frontend:** **React 18 + Vite** — fast, responsive enterprise desk UI with live duty recalculation, interactive checklists, history, and runtime LLM REST configuration.
- **Backend:** **Python FastAPI + Pydantic + `httpx`** — asynchronous REST API orchestrating knowledge retrieval, deterministic duty calculation, and pure HTTP REST calls to LLM providers (OpenAI `/v1/chat/completions` and Google Gemini `:generateContent`) with zero heavy SDK lock-in.
- **Why Custom React + Python + LLM REST API over Bubble / Make / Google Sheets:**
  - Keeps sensitive commercial invoice values & internal SOPs inside Vilican's controlled backend.
  - Guarantees 100% accurate Indian Customs duty waterfall math in Python (never delegated to LLM arithmetic).
  - Enforces strict JSON schema outputs via REST API parameters and allows swapping LLM providers (OpenAI, Gemini, or self-hosted Ollama/vLLM) via configuration.
  - Seamlessly scales from JSON/RAG prototype to PostgreSQL + `pgvector` across all 12,000+ ITC-HS codes.

---

## 4. Working Prototype
The complete working application is included in this repository (`backend/` and `frontend/`):
- Works **out-of-the-box** in **Grounded Demo Mode** (no API key needed to evaluate).
- Supports **live LLM REST API** calls (OpenAI-compatible REST or Google Gemini REST) either via `backend/.env` or directly in the UI's **LLM REST Settings** modal.
- Includes automated backend tests (`pytest`) verifying API endpoints, grounded classification, and duty waterfall calculations.

---

## 5. Prompt Design: 3 Example Prompts + Expected Output Format
*(Full standalone version: `docs/4_Prompt_Design.md`)*

### System Prompt & Strict JSON Output Format
The backend (`backend/app/llm_client.py`) sends a structured system prompt + retrieved Vilican SOPs/tariff records over REST (`httpx`) requiring valid JSON with: `query_summary`, `hsn_suggestions` (`hsn_code`, `description`, `confidence`, `rationale`), `primary_duty` (`primary_hsn`, `bcd_percent`, `sws_percent_on_bcd`, `aidc_percent`, `igst_percent`, `concessional_note`), `import_policy`, `restrictions_and_notes`, `key_documents`, `how_to_verify`, and `external_sources_cited`. Python then deterministically computes the exact INR duty waterfall (`calculated_sample`) and attaches `internal_references`.

### 3 Example Prompts & Expected Outputs
1. **Prompt 1 (Battery Compliance):** `"18650 Lithium-ion battery pack 3.7V 2600mAh for portable instruments"`, Origin: `China`, CIF: `₹2,50,000` -> Returns HSN `85076000` (`High`), `20%` BCD + `10%` SWS + `18%` IGST (`₹1,09,900` total duty / `43.96%` effective), BIS CRS `IS 16046` + CPCB Battery EPR + UN 38.3/DG flags, ICEGATE/BIS verification steps, and `VIL-LOG-2026-042`.
2. **Prompt 2 (Wireless IoT / WPC ETA):** `"Industrial Wi-Fi and Bluetooth 5.0 IoT gateway module 2.4GHz RF transceiver"`, Origin: `Taiwan`, CIF: `₹1,80,000` -> Returns HSN `85176290` (`High`), `₹79,128` total duty (`43.96%` effective), `Restricted / Conditionally Free` policy with mandatory WPC ETA (`Saral Sanchar`) + MTCTE checks, and `VIL-LOG-2026-058`.
3. **Prompt 3 (FTA / CAROTAR 2020):** `"Constant voltage 24V 100W LED driver SMPS power supply"`, Origin: `Vietnam`, CIF: `₹1,20,000`, `FTA Claimed = True` -> Returns HSN `85044090` (`High`), `15%` BCD + `10%` SWS + `18%` IGST (`₹44,964` total duty / `37.47%` effective), BIS CRS `IS 15885`, and automatically injects **CAROTAR 2020 Form I + Preferential Certificate of Origin (COO)** into the tariff note and document checklist.
