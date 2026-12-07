"""Pure REST API client for LLM providers (OpenAI-compatible REST & Google Gemini REST) with grounded fallback."""

import json
from typing import Any, Dict, List, Optional, Tuple
import httpx

from .config import settings
from .duty_calculator import calculate_indian_customs_duty
from .schemas import (
    ClassifyRequest,
    ClassifyResponse,
    DutyStructureSummary,
    HSNSuggestion,
    InternalReferenceHit,
)


SYSTEM_PROMPT = """You are Vilican's Import AI Assistant for Indian Customs classification and duty checks.
You will be given:
1) An import item query (product description, origin country, intended use, CIF value INR, FTA flag).
2) Grounded context retrieved from Vilican's internal SOP/shipment logs and curated Indian Customs HSN/DGFT/CBIC records.

Your job is to return ONLY valid JSON matching this exact schema:
{
  "query_summary": "short 1-sentence summary of item and origin",
  "hsn_suggestions": [
    {
      "hsn_code": "8-digit string",
      "description": "tariff description",
      "confidence": "High | Medium | Low",
      "rationale": "why this HSN applies vs alternatives"
    }
  ],
  "primary_duty": {
    "primary_hsn": "8-digit string",
    "bcd_percent": 15.0,
    "sws_percent_on_bcd": 10.0,
    "aidc_percent": 0.0,
    "igst_percent": 18.0,
    "concessional_note": "FTA / notification note"
  },
  "import_policy": "Free | Restricted | Prohibited | Conditionally Free (...)",
  "restrictions_and_notes": ["bullet 1", "bullet 2"],
  "key_documents": ["doc 1", "doc 2"],
  "how_to_verify": ["step 1 with official portal", "step 2"],
  "external_sources_cited": ["CBIC ...", "DGFT ...", "ICEGATE ..."]
}

Rules:
- Prefer grounded facts from the provided context when relevant; if the item is not in the provided HSN records, apply Indian ITC-HS classification principles carefully and explicitly tell the user to verify the exact 8-digit subheading on ICEGATE Trade Guide.
- Be specific about BIS CRS, WPC ETA, CDSCO, FSSAI, CPCB EPR, or DGFT restrictions when applicable.
- Keep bullet points crisp, actionable, and tailored to an Indian importer (Vilican).
"""


def _extract_json(text: str) -> Dict[str, Any]:
    cleaned = text.strip()
    if cleaned.startswith("```"):
        lines = cleaned.splitlines()
        if lines[0].startswith("```"):
            lines = lines[1:]
        if lines and lines[-1].strip() == "```":
            lines = lines[:-1]
        cleaned = "\n".join(lines).strip()
    return json.loads(cleaned)


def _build_user_prompt(
    req: ClassifyRequest,
    hsn_hits: List[Tuple[int, Dict[str, Any]]],
    internal_hits: List[Dict[str, Any]],
) -> str:
    hsn_context = [rec for _, rec in hsn_hits]
    payload = {
        "import_query": {
            "product_description": req.product_description,
            "origin_country": req.origin_country,
            "intended_use": req.intended_use,
            "cif_value_inr": req.cif_value_inr,
            "fta_claimed": req.fta_claimed,
        },
        "retrieved_hsn_records": hsn_context,
        "retrieved_vilican_internal_docs": internal_hits,
    }
    return json.dumps(payload, indent=2, ensure_ascii=False)


async def _call_openai_rest(
    base_url: str,
    api_key: str,
    model: str,
    user_prompt: str,
) -> Dict[str, Any]:
    url = f"{base_url.rstrip('/')}/chat/completions"
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }
    body = {
        "model": model,
        "temperature": 0.2,
        "response_format": {"type": "json_object"},
        "messages": [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": user_prompt},
        ],
    }
    async with httpx.AsyncClient(timeout=settings.llm_timeout_seconds) as client:
        resp = await client.post(url, headers=headers, json=body)
        resp.raise_for_status()
        data = resp.json()
    content = data["choices"][0]["message"]["content"]
    return _extract_json(content)


async def _call_gemini_rest(
    api_key: str,
    model: str,
    user_prompt: str,
) -> Dict[str, Any]:
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    params = {"key": api_key}
    headers = {"Content-Type": "application/json"}
    body = {
        "system_instruction": {"parts": [{"text": SYSTEM_PROMPT}]},
        "contents": [{"role": "user", "parts": [{"text": user_prompt}]}],
        "generationConfig": {
            "temperature": 0.2,
            "responseMimeType": "application/json",
        },
    }
    async with httpx.AsyncClient(timeout=settings.llm_timeout_seconds) as client:
        resp = await client.post(url, params=params, headers=headers, json=body)
        resp.raise_for_status()
        data = resp.json()
    text = data["candidates"][0]["content"]["parts"][0]["text"]
    return _extract_json(text)


def _build_grounded_fallback(
    req: ClassifyRequest,
    hsn_hits: List[Tuple[int, Dict[str, Any]]],
    internal_hits: List[Dict[str, Any]],
    mode_used: str = "grounded-demo",
    model_used: str = "vilican-rag-engine-v1",
    warning: Optional[str] = None,
) -> ClassifyResponse:
    cif = req.cif_value_inr or 100000.0
    internal_refs = [
        InternalReferenceHit(
            doc_id=d["doc_id"],
            title=d["title"],
            category=d["category"],
            summary=d["summary"],
        )
        for d in internal_hits
    ]

    if hsn_hits:
        top_score, primary = hsn_hits[0]
        suggestions = []
        for idx, (score, rec) in enumerate(hsn_hits):
            conf = "High" if idx == 0 and score >= 8 else ("Medium" if score >= 4 else "Low")
            suggestions.append(
                HSNSuggestion(
                    hsn_code=rec["hsn_code"],
                    description=rec["description"],
                    confidence=conf,
                    rationale=f"Matched query terms with Vilican curated Chapter {rec['chapter']} tariff record.",
                )
            )

        ds = primary["duty_structure"]
        concessional_note = ds.get("concessional_note", "")
        if req.fta_claimed:
            concessional_note = (
                f"FTA/PTA Origin Claimed ({req.origin_country}): Check CAROTAR 2020 Form I & Certificate of Origin eligibility. "
                + concessional_note
            )

        calc = calculate_indian_customs_duty(
            cif_value_inr=cif,
            bcd_percent=ds["bcd_percent"],
            sws_percent_on_bcd=ds["sws_percent_on_bcd"],
            aidc_percent=ds.get("aidc_percent", 0.0),
            igst_percent=ds["igst_percent"],
            concessional_note=concessional_note,
        )

        docs = list(primary["key_documents"])
        if req.fta_claimed and not any("Certificate of Origin" in d for d in docs):
            docs.append("Preferential Certificate of Origin (COO) + CAROTAR 2020 Form I")

        return ClassifyResponse(
            query_summary=f"Import assessment for '{req.product_description}' from {req.origin_country} ({req.intended_use}).",
            hsn_suggestions=suggestions,
            duty_structure=DutyStructureSummary(
                primary_hsn=primary["hsn_code"],
                bcd_percent=ds["bcd_percent"],
                sws_percent_on_bcd=ds["sws_percent_on_bcd"],
                aidc_percent=ds.get("aidc_percent", 0.0),
                igst_percent=ds["igst_percent"],
                effective_duty_percent=calc.effective_duty_percent,
                concessional_note=concessional_note,
                calculated_sample=calc,
            ),
            restrictions_and_notes=list(primary["restrictions_and_notes"]),
            import_policy=primary["import_policy"],
            key_documents=docs,
            how_to_verify=list(primary["verification_steps"]),
            internal_references=internal_refs,
            external_sources_cited=list(primary.get("source_citations", ["ICEGATE Trade Guide", "DGFT ITC-HS", "CBIC Customs Tariff"])),
            mode_used=mode_used,
            model_used=model_used,
            warning=warning,
        )

    # Generic fallback when item isn't in the seeded local catalog and no live LLM key is configured
    calc = calculate_indian_customs_duty(
        cif_value_inr=cif,
        bcd_percent=10.0,
        sws_percent_on_bcd=10.0,
        aidc_percent=0.0,
        igst_percent=18.0,
        concessional_note="Baseline placeholder rates shown (10% BCD / 18% IGST). Connect an OpenAI or Gemini REST API key in Settings for AI classification of unseen items, and verify on ICEGATE.",
    )
    return ClassifyResponse(
        query_summary=f"General pre-classification checklist for '{req.product_description}' from {req.origin_country}.",
        hsn_suggestions=[
            HSNSuggestion(
                hsn_code="VERIFY-ON-ICEGATE",
                description="Item did not match Vilican's local seeded HSN samples; live LLM REST API recommended for dynamic 8-digit suggestion.",
                confidence="Low",
                rationale="Running in local grounded-demo mode without an external LLM API key.",
            )
        ],
        duty_structure=DutyStructureSummary(
            primary_hsn="VERIFY-ON-ICEGATE",
            bcd_percent=10.0,
            sws_percent_on_bcd=10.0,
            aidc_percent=0.0,
            igst_percent=18.0,
            effective_duty_percent=calc.effective_duty_percent,
            concessional_note=calc.concessional_note,
            calculated_sample=calc,
        ),
        restrictions_and_notes=[
            "Verify whether the product requires BIS CRS/ISI QCO compliance prior to dispatch.",
            "Check DGFT ITC-HS Policy Conditions (Free / Restricted / Prohibited) by exact 8-digit HSN.",
            "Check if Legal Metrology (LMPC) registration applies for pre-packaged retail sale.",
        ],
        import_policy="Verify on DGFT ITC-HS Portal",
        key_documents=[
            "Commercial Invoice & Packing List",
            "Bill of Lading (BL) / Air Waybill (AWB)",
            "Product Technical Datasheet, Catalogue & Material Composition",
            "End-Use Declaration & Purchase Order",
        ],
        how_to_verify=[
            "Search product keywords on ICEGATE Trade Guide (https://www.old.icegate.gov.in/Webappl/Trade-Guide-on-Imports).",
            "Cross-check 8-digit ITC-HS import policy on DGFT portal (https://www.dgft.gov.in).",
            "Check CBIC Customs Tariff notifications (50/2017-Customs) for any conditional exemptions.",
            "Optional: Add your OpenAI or Gemini REST API key in Settings to classify arbitrary products dynamically.",
        ],
        internal_references=internal_refs,
        external_sources_cited=["ICEGATE Trade Guide", "DGFT ITC-HS", "CBIC Customs Tariff"],
        mode_used=mode_used,
        model_used=model_used,
        warning=warning or "No exact match in local seeded tariff catalog and LLM provider is in Demo mode. Add an API key in Settings for live LLM REST classification.",
    )


async def generate_import_assessment(
    req: ClassifyRequest,
    hsn_hits: List[Tuple[int, Dict[str, Any]]],
    internal_hits: List[Dict[str, Any]],
) -> ClassifyResponse:
    override = req.llm_override
    provider = (override.provider if override and override.provider else settings.llm_provider).lower()
    cif = req.cif_value_inr or 100000.0

    internal_refs = [
        InternalReferenceHit(
            doc_id=d["doc_id"],
            title=d["title"],
            category=d["category"],
            summary=d["summary"],
        )
        for d in internal_hits
    ]

    if provider == "demo":
        return _build_grounded_fallback(req, hsn_hits, internal_hits)

    user_prompt = _build_user_prompt(req, hsn_hits, internal_hits)

    try:
        if provider == "openai":
            base_url = (override.api_base_url if override and override.api_base_url else settings.llm_api_base_url)
            api_key = (override.api_key if override and override.api_key else settings.llm_api_key)
            model = (override.model if override and override.model else settings.llm_model)
            if not api_key:
                return _build_grounded_fallback(
                    req,
                    hsn_hits,
                    internal_hits,
                    warning="OpenAI REST API key not configured; returned local grounded demo response.",
                )
            llm_json = await _call_openai_rest(base_url, api_key, model, user_prompt)
            mode_used = "openai-rest"
            model_used = model
        elif provider == "gemini":
            api_key = (override.api_key if override and override.api_key else settings.gemini_api_key)
            model = (override.model if override and override.model else settings.gemini_model)
            if not api_key:
                return _build_grounded_fallback(
                    req,
                    hsn_hits,
                    internal_hits,
                    warning="Gemini REST API key not configured; returned local grounded demo response.",
                )
            llm_json = await _call_gemini_rest(api_key, model, user_prompt)
            mode_used = "gemini-rest"
            model_used = model
        else:
            return _build_grounded_fallback(
                req,
                hsn_hits,
                internal_hits,
                warning=f"Unknown LLM provider '{provider}'; returned local grounded demo response.",
            )

        duty_raw = llm_json.get("primary_duty", {})
        bcd = float(duty_raw.get("bcd_percent", 10.0))
        sws = float(duty_raw.get("sws_percent_on_bcd", 10.0))
        aidc = float(duty_raw.get("aidc_percent", 0.0))
        igst = float(duty_raw.get("igst_percent", 18.0))
        concessional_note = str(duty_raw.get("concessional_note", ""))

        calc = calculate_indian_customs_duty(
            cif_value_inr=cif,
            bcd_percent=bcd,
            sws_percent_on_bcd=sws,
            aidc_percent=aidc,
            igst_percent=igst,
            concessional_note=concessional_note,
        )

        suggestions = [
            HSNSuggestion(**item) for item in llm_json.get("hsn_suggestions", [])
        ]
        primary_hsn = str(
            duty_raw.get("primary_hsn")
            or (suggestions[0].hsn_code if suggestions else "N/A")
        )

        return ClassifyResponse(
            query_summary=str(llm_json.get("query_summary", req.product_description)),
            hsn_suggestions=suggestions,
            duty_structure=DutyStructureSummary(
                primary_hsn=primary_hsn,
                bcd_percent=bcd,
                sws_percent_on_bcd=sws,
                aidc_percent=aidc,
                igst_percent=igst,
                effective_duty_percent=calc.effective_duty_percent,
                concessional_note=concessional_note,
                calculated_sample=calc,
            ),
            restrictions_and_notes=[str(x) for x in llm_json.get("restrictions_and_notes", [])],
            import_policy=str(llm_json.get("import_policy", "Verify on DGFT")),
            key_documents=[str(x) for x in llm_json.get("key_documents", [])],
            how_to_verify=[str(x) for x in llm_json.get("how_to_verify", [])],
            internal_references=internal_refs,
            external_sources_cited=[str(x) for x in llm_json.get("external_sources_cited", [])],
            mode_used=mode_used,
            model_used=model_used,
            warning=None,
        )
    except Exception as exc:
        return _build_grounded_fallback(
            req,
            hsn_hits,
            internal_hits,
            warning=f"Live LLM REST call failed ({type(exc).__name__}: {exc}); fell back to grounded local engine.",
        )
