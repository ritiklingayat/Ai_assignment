# 1. One-Page Solution Outline: Vilican Import AI Assistant

## Problem Statement
Vilican's procurement, logistics, and compliance teams currently spend significant manual effort before issuing Purchase Orders (POs) or filing Bills of Entry: searching 8-digit ITC-HS codes, calculating cascading Customs duties (BCD + SWS + IGST), checking DGFT import policies and mandatory QCOs (BIS, WPC, CDSCO, CPCB EPR), and hunting through scattered past shipment logs.

## Solution Overview
The **Vilican Import AI Assistant** is an internal web application (React frontend + Python FastAPI backend + LLM REST API) backed by a curated Indian Customs & Vilican internal knowledge base. Given a plain-English product description, origin country, intended use, and CIF value, it returns a structured, audit-ready pre-import classification brief in under 5 seconds.

---

## Key Features
1. **HSN Suggestions with Confidence & Rationale**
   - Suggests top 1–3 candidate 8-digit Indian ITC-HS codes with confidence badges (`High` / `Medium` / `Low`) and clear rationale (e.g., distinguishing Bare PCB `85340000` vs Populated PCBA).
2. **Deterministic Duty Structure & Interactive Landed Cost Calculator**
   - Displays BCD %, SWS (10% on BCD), AIDC/Cess, and IGST % alongside an exact INR waterfall calculation (`Assessable Value -> BCD -> SWS -> IGST Base -> IGST -> Net Cost after IGST Input Credit`).
   - Allows staff to tweak CIF, BCD %, or IGST % live (e.g., for FTA/PTA scenarios) without AI arithmetic errors.
3. **Restrictions, Policy & Regulatory Alerts**
   - Flags DGFT import policy (`Free`, `Restricted`, `Prohibited`, `Conditionally Free`) and highlights mandatory pre-shipment clearances: BIS CRS/ISI, WPC ETA (for Bluetooth/Wi-Fi), CDSCO MD-15, MNRE ALMM, or CPCB EPR.
4. **Actionable Key Documents Checklist**
   - Generates an interactive checklist (Commercial Invoice specifics, Packing List, BL/AWB, BIS R-number, UN 38.3/MSDS, CAROTAR 2020 Form I & Certificate of Origin when FTA is claimed).
5. **Step-by-Step Verification & Source Citations**
   - Lists exact verification steps with direct links to official portals (**ICEGATE Trade Guide**, **DGFT ITC-HS**, **CBIC Customs Notifications**, **BIS CRS**) and surfaces matching **Vilican Internal SOPs & Past Clearance Precedents**.
6. **One-Click CHA Brief Export & Precedent Logging**
   - Staff can copy a formatted Classification Brief to email Vilican's CHA (Customs House Agent) and log new port clearance learnings directly into the internal knowledge base.

---

## How a Vilican Staff Member Uses It (4-Step Workflow)
1. **Before PO Approval (Procurement / Sourcing):** Staff enters product description, origin country, end-use, and estimated CIF value (or clicks a saved preset).
2. **Review AI Brief (10 seconds):** Staff reviews suggested 8-digit HSN, checks if BIS/WPC/CDSCO approvals are required *before* supplier dispatch, and verifies landed duty impact (net of IGST ITC).
3. **Verify Against Official Portals (1–2 minutes):** Staff clicks the embedded ICEGATE / DGFT / CBIC links to confirm the latest active tariff notification.
4. **Hand Off to CHA & Archive:** Staff ticks off supplier documents received, clicks **"Copy CHA Brief"** to send instructions to the broker, and saves any new port RMS queries back into the Internal Docs Knowledge Base.
