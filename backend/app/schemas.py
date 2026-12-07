"""Pydantic schemas for the Vilican Import AI Assistant API."""

from typing import List, Optional
from pydantic import BaseModel, Field


class LLMOverrideConfig(BaseModel):
    provider: Optional[str] = Field(default=None, description="openai | gemini | demo")
    api_base_url: Optional[str] = None
    api_key: Optional[str] = None
    model: Optional[str] = None


class ClassifyRequest(BaseModel):
    product_description: str = Field(..., min_length=3, description="Item description, specs, material, or use case")
    origin_country: str = Field(default="China", description="Country of origin / export")
    intended_use: str = Field(default="Commercial / Industrial Import", description="End-use of the product")
    cif_value_inr: Optional[float] = Field(default=100000.0, gt=0, description="Estimated CIF value in INR")
    fta_claimed: bool = Field(default=False, description="Whether preferential FTA/PTA origin certificate applies")
    llm_override: Optional[LLMOverrideConfig] = None


class HSNSuggestion(BaseModel):
    hsn_code: str
    description: str
    confidence: str
    rationale: str


class DutyLineItem(BaseModel):
    component: str
    rate_description: str
    amount_inr: float


class DutyBreakdown(BaseModel):
    cif_value_inr: float
    bcd_percent: float
    sws_percent_on_bcd: float
    aidc_percent: float
    igst_percent: float
    bcd_amount_inr: float
    sws_amount_inr: float
    aidc_amount_inr: float
    igst_amount_inr: float
    total_duty_inr: float
    total_landed_cost_inr: float
    effective_duty_percent: float
    net_cost_after_igst_itc_inr: float
    concessional_note: str = ""
    line_items: List[DutyLineItem]


class DutyStructureSummary(BaseModel):
    primary_hsn: str
    bcd_percent: float
    sws_percent_on_bcd: float
    aidc_percent: float
    igst_percent: float
    effective_duty_percent: float
    concessional_note: str
    calculated_sample: DutyBreakdown


class InternalReferenceHit(BaseModel):
    doc_id: str
    title: str
    category: str
    summary: str


class ClassifyResponse(BaseModel):
    query_summary: str
    hsn_suggestions: List[HSNSuggestion]
    duty_structure: DutyStructureSummary
    restrictions_and_notes: List[str]
    import_policy: str
    key_documents: List[str]
    how_to_verify: List[str]
    internal_references: List[InternalReferenceHit]
    external_sources_cited: List[str]
    mode_used: str
    model_used: str
    warning: Optional[str] = None


class DutyCalculateRequest(BaseModel):
    cif_value_inr: float = Field(..., gt=0)
    bcd_percent: float = Field(..., ge=0, le=200)
    sws_percent_on_bcd: float = Field(default=10.0, ge=0, le=100)
    aidc_percent: float = Field(default=0.0, ge=0, le=100)
    igst_percent: float = Field(default=18.0, ge=0, le=100)
    concessional_note: str = ""


class InternalDocCreateRequest(BaseModel):
    title: str = Field(..., min_length=3)
    category: str = Field(default="Past Shipment Log")
    owner: str = Field(default="Vilican Operations")
    summary: str = Field(..., min_length=5)
    content: str = Field(..., min_length=10)
