"""FastAPI application entrypoint for Vilican Import AI Assistant."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .duty_calculator import calculate_indian_customs_duty
from .knowledge_base import kb
from .llm_client import generate_import_assessment
from .schemas import (
    ClassifyRequest,
    ClassifyResponse,
    DutyBreakdown,
    DutyCalculateRequest,
    InternalDocCreateRequest,
)

app = FastAPI(
    title="Vilican Import AI Assistant API",
    description="AI-assisted Indian Customs HSN classification, duty breakdown, regulatory checks, and verification guide.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "configured_provider": settings.llm_provider,
        "has_openai_key": bool(settings.llm_api_key),
        "has_gemini_key": bool(settings.gemini_api_key),
        "hsn_records_count": len(kb.hsn_records),
        "internal_docs_count": len(kb.internal_docs),
    }


@app.post("/api/classify", response_model=ClassifyResponse)
async def classify_import_item(req: ClassifyRequest) -> ClassifyResponse:
    hsn_hits = kb.search_hsn(req.product_description, top_k=3)
    internal_hits = kb.search_internal_docs(
        f"{req.product_description} {req.intended_use}", top_k=3
    )
    return await generate_import_assessment(req, hsn_hits, internal_hits)


@app.post("/api/duty-calculate", response_model=DutyBreakdown)
def recalculate_duty(req: DutyCalculateRequest) -> DutyBreakdown:
    return calculate_indian_customs_duty(
        cif_value_inr=req.cif_value_inr,
        bcd_percent=req.bcd_percent,
        sws_percent_on_bcd=req.sws_percent_on_bcd,
        aidc_percent=req.aidc_percent,
        igst_percent=req.igst_percent,
        concessional_note=req.concessional_note,
    )


@app.get("/api/knowledge")
def get_knowledge_base():
    return {
        "hsn_records": kb.hsn_records,
        "internal_docs": kb.internal_docs,
    }


@app.post("/api/knowledge/internal-docs")
def create_internal_doc(req: InternalDocCreateRequest):
    created = kb.add_internal_doc(req.model_dump())
    return {"status": "created", "doc": created}
