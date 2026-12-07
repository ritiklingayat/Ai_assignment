"""Automated tests for Vilican Import AI Assistant backend."""

import asyncio
import json
from unittest.mock import AsyncMock, MagicMock, patch
import httpx
from app.duty_calculator import calculate_indian_customs_duty
from app.main import app


def _request(method: str, path: str, **kwargs) -> httpx.Response:
    async def _run():
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
            return await client.request(method, path, **kwargs)

    return asyncio.run(_run())


def test_health_endpoint():
    resp = _request("GET", "/api/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"
    assert data["hsn_records_count"] >= 6
    assert data["internal_docs_count"] >= 4


def test_duty_calculator_waterfall():
    # 100,000 CIF, 20% BCD, 10% SWS on BCD (=2%), 18% IGST on (100k + 20k + 2k = 122k -> 21,960)
    # Total duty = 20,000 + 2,000 + 21,960 = 43,960 (43.96%)
    result = calculate_indian_customs_duty(
        cif_value_inr=100000.0,
        bcd_percent=20.0,
        sws_percent_on_bcd=10.0,
        aidc_percent=0.0,
        igst_percent=18.0,
    )
    assert result.bcd_amount_inr == 20000.0
    assert result.sws_amount_inr == 2000.0
    assert result.igst_amount_inr == 21960.0
    assert result.total_duty_inr == 43960.0
    assert result.effective_duty_percent == 43.96
    assert result.net_cost_after_igst_itc_inr == 122000.0


def test_classify_lithium_battery_grounded_demo():
    payload = {
        "product_description": "18650 Lithium-ion battery pack 3.7V for portable electronics",
        "origin_country": "China",
        "intended_use": "Manufacturing assembly",
        "cif_value_inr": 250000,
        "fta_claimed": False,
        "llm_override": {"provider": "demo"},
    }
    resp = _request("POST", "/api/classify", json=payload)
    assert resp.status_code == 200
    data = resp.json()
    assert data["hsn_suggestions"][0]["hsn_code"] == "85076000"
    assert data["duty_structure"]["bcd_percent"] == 20.0
    assert len(data["restrictions_and_notes"]) >= 2
    assert len(data["key_documents"]) >= 3
    assert len(data["how_to_verify"]) >= 2
    assert len(data["internal_references"]) >= 1
    assert data["mode_used"] == "grounded-demo"


def test_classify_via_mocked_openai_rest_api():
    mock_llm_json = {
        "query_summary": "SS316 solenoid valve from Germany for industrial automation.",
        "hsn_suggestions": [
            {
                "hsn_code": "84818090",
                "description": "Industrial taps, cocks, valves",
                "confidence": "High",
                "rationale": "Solenoid industrial control valve falls under 8481.",
            }
        ],
        "primary_duty": {
            "primary_hsn": "84818090",
            "bcd_percent": 7.5,
            "sws_percent_on_bcd": 10.0,
            "aidc_percent": 0.0,
            "igst_percent": 18.0,
            "concessional_note": "Standard industrial BCD 7.5%.",
        },
        "import_policy": "Free",
        "restrictions_and_notes": ["Verify industrial vs sanitary end-use."],
        "key_documents": ["Commercial Invoice", "Packing List", "Bill of Lading"],
        "how_to_verify": ["Verify 84818090 on ICEGATE Trade Guide."],
        "external_sources_cited": ["CBIC Customs Tariff Ch. 84", "ICEGATE"],
    }

    mock_response = MagicMock()
    mock_response.raise_for_status = MagicMock()
    mock_response.json.return_value = {
        "choices": [{"message": {"content": json.dumps(mock_llm_json)}}]
    }

    with patch("app.llm_client.httpx.AsyncClient.post", new_callable=AsyncMock) as mock_post:
        mock_post.return_value = mock_response

        resp = _request(
            "POST",
            "/api/classify",
            json={
                "product_description": "SS316 pneumatic solenoid valve",
                "origin_country": "Germany",
                "cif_value_inr": 100000,
                "llm_override": {
                    "provider": "openai",
                    "api_base_url": "https://api.openai.com/v1",
                    "api_key": "sk-test-key",
                    "model": "gpt-4o-mini",
                },
            },
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data["mode_used"] == "openai-rest"
        assert data["model_used"] == "gpt-4o-mini"
        assert data["duty_structure"]["calculated_sample"]["bcd_amount_inr"] == 7500.0
        assert mock_post.called


def test_recalculate_duty_endpoint():
    resp = _request(
        "POST",
        "/api/duty-calculate",
        json={
            "cif_value_inr": 500000,
            "bcd_percent": 7.5,
            "sws_percent_on_bcd": 10.0,
            "aidc_percent": 0.0,
            "igst_percent": 18.0,
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["bcd_amount_inr"] == 37500.0
    assert data["sws_amount_inr"] == 3750.0


def test_knowledge_endpoint():
    resp = _request("GET", "/api/knowledge")
    assert resp.status_code == 200
    data = resp.json()
    assert len(data["hsn_records"]) >= 6
    assert len(data["internal_docs"]) >= 4
