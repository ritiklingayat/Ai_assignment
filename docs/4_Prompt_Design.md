# 5. Prompt Design: 3 Example Prompts + Expected Output Format

The Vilican Import AI Assistant uses a **grounded system prompt + structured JSON output schema** sent via HTTP REST (`httpx`) to OpenAI (`/v1/chat/completions`) or Google Gemini (`:generateContent`). Retrieved Vilican SOPs and Indian Customs tariff records are injected as JSON context so the model cites verified notifications and internal precedents instead of guessing.

---

## System Prompt (Implemented in `backend/app/llm_client.py`)
```text
You are Vilican's Import AI Assistant for Indian Customs classification and duty checks.
You will be given:
1) An import item query (product description, origin country, intended use, CIF value INR, FTA flag).
2) Grounded context retrieved from Vilican's internal SOP/shipment logs and curated Indian Customs HSN/DGFT/CBIC records.

Your job is to return ONLY valid JSON matching the required schema (hsn_suggestions, primary_duty, import_policy, restrictions_and_notes, key_documents, how_to_verify, external_sources_cited).
Rules:
- Prefer grounded facts from the provided context when relevant; if the item is not in the provided HSN records, apply Indian ITC-HS classification principles carefully and explicitly tell the user to verify the exact 8-digit subheading on ICEGATE Trade Guide.
- Be specific about BIS CRS, WPC ETA, CDSCO, FSSAI, CPCB EPR, or DGFT restrictions when applicable.
- Keep bullet points crisp, actionable, and tailored to an Indian importer (Vilican).
```

---

## Expected Output Format (Strict JSON Schema + Deterministic Python Enrichment)
The LLM REST API returns the structured JSON below, and Python deterministically computes `calculated_sample` (BCD, SWS, AIDC, IGST, Effective Duty %, Net Cost after IGST ITC) and attaches `internal_references`:

```json
{
  "query_summary": "1-sentence summary of item, origin, and end-use",
  "hsn_suggestions": [
    {
      "hsn_code": "8-digit ITC-HS code",
      "description": "Official tariff heading description",
      "confidence": "High | Medium | Low",
      "rationale": "Classification reasoning and alternative heading distinction"
    }
  ],
  "primary_duty": {
    "primary_hsn": "8-digit ITC-HS code",
    "bcd_percent": 20.0,
    "sws_percent_on_bcd": 10.0,
    "aidc_percent": 0.0,
    "igst_percent": 18.0,
    "concessional_note": "CBIC notification / FTA note"
  },
  "import_policy": "Free | Restricted | Prohibited | Conditionally Free (...)",
  "restrictions_and_notes": ["Regulatory alert 1 (BIS/WPC/CDSCO/EPR)", "Alert 2"],
  "key_documents": ["Invoice/Packing List specifics", "BL/AWB", "Regulatory NOC/Certificate"],
  "how_to_verify": ["Step 1 with ICEGATE URL", "Step 2 with DGFT/CBIC/BIS portal"],
  "external_sources_cited": ["CBIC Customs Tariff", "DGFT ITC-HS", "ICEGATE Trade Guide"]
}
```

---

## 3 Example Prompts

### Example Prompt 1 — High-Compliance Battery Import (Standard Classification + BIS/EPR)
**User / Payload Prompt:**
> *"Classify `18650 Lithium-ion battery pack 3.7V 2600mAh for portable instruments` imported from `China` for `OEM Manufacturing Assembly` with estimated CIF `₹2,50,000` (FTA not claimed)."*

**Expected Output Summary:**
- **HSN Suggestions:** `85076000` (`High` confidence — Lithium-ion electric accumulators)
- **Duty Structure:** `20%` BCD (`₹50,000`) + `10%` SWS on BCD (`₹5,000`) + `18%` IGST (`₹54,900`) = **`₹1,09,900`** (`43.96%` effective duty; Net cost after IGST ITC = `₹3,05,000`)
- **Restrictions/Notes:** Mandatory BIS CRS (`IS 16046`), CPCB Battery EPR registration, UN 3480/3481 Dangerous Goods & UN 38.3 summary
- **Key Documents:** Commercial Invoice & Packing List (Wh rating & cell chemistry), BL/AWB with DG declaration, BIS CRS certificate, CPCB EPR certificate, UN 38.3 & MSDS
- **How to Verify:** Verify `85076000` on ICEGATE Trade Guide, check CBIC Notification `50/2017-Customs` for EV/cell concessions, validate supplier R-number on BIS CRS portal; cites internal precedent `VIL-LOG-2026-042`

---

### Example Prompt 2 — Wireless IoT Hardware (RF / Telecom Regulatory Check)
**User / Payload Prompt:**
> *"Classify `Industrial Wi-Fi and Bluetooth 5.0 IoT gateway module 2.4GHz RF transceiver` imported from `Taiwan` for `Industrial Automation` with estimated CIF `₹1,80,000`."*

**Expected Output Summary:**
- **HSN Suggestions:** `85176290` (`High` confidence — Machines for reception/transmission of data)
- **Duty Structure:** `20%` BCD (`₹36,000`) + `10%` SWS (`₹3,600`) + `18%` IGST (`₹39,528`) = **`₹79,128`** (`43.96%` effective; check CBIC Notification `57/2017-Customs` for `8517.62.90` vs `8517.79` sub-assemblies)
- **Restrictions/Notes:** `Restricted / Conditionally Free` — mandatory WPC Equipment Type Approval (**ETA**) for 2.4/5 GHz RF bands, TEC MTCTE check, BIS CRS (`IS 13252`) if standalone IT product
- **Key Documents:** Invoice/Packing List with exact model & RF frequency/power, BL/AWB, WPC ETA certificate (Saral Sanchar), RF lab test report, Technical Datasheet
- **How to Verify:** Confirm `85176290` vs `85177990` on ICEGATE, check WPC rules on `saralsanchar.gov.in`, check MTCTE schedule; surfaces internal precedent `VIL-LOG-2026-058` (PCB vs Wi-Fi module invoice splitting)

---

### Example Prompt 3 — FTA / Concessional Origin & CAROTAR Check
**User / Payload Prompt:**
> *"Classify `Constant voltage 24V 100W LED driver SMPS power supply` imported from `Vietnam` for `Commercial Lighting Integration` with CIF `₹1,20,000` where **Preferential FTA/PTA Origin (ASEAN-India) is claimed**."*

**Expected Output Summary:**
- **HSN Suggestions:** `85044090` (`High` confidence — Static converters / LED drivers)
- **Duty Structure:** Standard `15%` BCD (`₹18,000`) + `10%` SWS (`₹1,800`) + `18%` IGST (`₹25,164`) = **`₹44,964`** (`37.47%` effective), flagged with **CAROTAR 2020** & ASEAN FTA origin verification note (and interactive recalculator to test `0%` preferential BCD)
- **Restrictions/Notes:** Mandatory BIS CRS for LED drivers (`IS 15885 Part 2/Sec 13`), CPCB E-Waste EPR rules
- **Key Documents:** Invoice/Packing List (voltage, wattage, application), BL/AWB, BIS CRS R-number proof, **Preferential Certificate of Origin (COO) + CAROTAR 2020 Form I**, Datasheet
- **How to Verify:** Verify `85044090` vs `85044010/30` on ICEGATE Trade Guide, check BIS CRS list (`crsbis.in`), validate Vietnam AIFTA COO rules before filing Bill of Entry
