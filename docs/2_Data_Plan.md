# 2. Data Plan: Sources & Update Pipeline

To prevent LLM hallucinations on statutory tax rates and compliance rules, the Vilican Import AI Assistant separates **retrieval-grounded reference data** (external statutory + internal precedent) from **deterministic duty math** and **LLM reasoning**.

---

## A. Data Sources

| Category | Source | What We Extract | Format / Ingestion |
| :--- | :--- | :--- | :--- |
| **Internal** | **Vilican Import SOPs & Finance Policies** | Pre-PO classification checklist, valuation buffer rules (CIF + insurance/air-freight caps), IGST ITC rules. | Structured JSON / Markdown (`vilican_internal_docs.json`) |
| **Internal** | **Past Bill of Entry & Clearance Logs** | Real port RMS queries (e.g., Nhava Sheva, Bengaluru ACC), CHA advisories, PCB vs PCBA invoice-splitting lessons. | Appended via UI "+ Add Internal Precedent" or monthly CHA CSV import |
| **Internal** | **Approved Product-HSN Master Sheet** | Vilican's SKU-to-HSN mapping approved by Compliance Lead & CHA. | Synced from internal ERP / Google Sheet export |
| **External** | **CBIC Customs Tariff & Notifications** | Chapter-wise 8-digit HSN schedules, BCD/SWS/AIDC rates, Notification 50/2017-Customs (exemptions), Finance Act amendments. | Scheduled parser / curated tariff index (`hsn_tariff_data.json`) |
| **External** | **DGFT ITC-HS Import Policy** | Free / Restricted / Prohibited status, Chapter Policy Conditions, SCOMET / import authorization triggers. | Periodic DGFT ITC-HS sync + policy condition metadata |
| **External** | **ICEGATE Trade Guide & SWIFT** | Live duty lookup reference, RMS / Participating Government Agency (PGA) NOC mapping (ADC, PQ, FSSAI, WCCB). | Direct deep-link verification in UI + periodic tariff snapshot |
| **External** | **Regulatory Portals (BIS CRS, WPC, CDSCO, CPCB)** | Mandatory Quality Control Orders (QCOs), IS standards, de-licensed RF bands, EPR battery/e-waste/plastic mandates. | Monthly compliance delta review |

---

## B. How We Keep Data Updated (Governance & Cadence)

1. **Automated / Scheduled Sync (Weekly & Event-Driven)**
   - **CBIC & DGFT Watcher:** A lightweight Python cron job monitors CBIC Customs Tariff RSS/notification pages and DGFT Public Notices weekly (plus immediate alerts on Union Budget day / Finance Act changes). New notifications are flagged in a staging queue for Compliance review before promoting to the production knowledge base.
2. **Human-in-the-Loop (HITL) Compliance Sign-Off**
   - Statutory rate changes are never auto-published blindly; the Trade Compliance Lead reviews flagged diffs and approves updates with `last_updated` and `source_citations` timestamps.
3. **Continuous Internal Feedback Loop**
   - Every time a Vilican shipment receives a Customs RMS query or reassessment at port, the logistics coordinator adds a 3-line precedent note directly in the app's **Internal Docs & KB -> Add Internal Precedent** tab so the assistant immediately surfaces that lesson on future queries.
4. **Freshness Guardrails in UI**
   - Every response displays source citations and explicit ICEGATE / DGFT / CBIC verification links so the staff member always confirms live effective dates before filing a Bill of Entry.
