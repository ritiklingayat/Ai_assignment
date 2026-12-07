"""Deterministic Indian Customs landed duty calculator."""

from .schemas import DutyBreakdown, DutyLineItem


def calculate_indian_customs_duty(
    cif_value_inr: float,
    bcd_percent: float,
    sws_percent_on_bcd: float = 10.0,
    aidc_percent: float = 0.0,
    igst_percent: float = 18.0,
    concessional_note: str = "",
) -> DutyBreakdown:
    """
    Calculate Indian Customs import duty per standard CBIC waterfall:
      Assessable Value (AV) = CIF Value
      BCD = AV * (bcd_percent / 100)
      SWS = BCD * (sws_percent_on_bcd / 100)
      AIDC = AV * (aidc_percent / 100)
      IGST Base = AV + BCD + SWS + AIDC
      IGST = IGST Base * (igst_percent / 100)
    """
    av = round(float(cif_value_inr), 2)
    bcd = round(av * (bcd_percent / 100.0), 2)
    sws = round(bcd * (sws_percent_on_bcd / 100.0), 2)
    aidc = round(av * (aidc_percent / 100.0), 2)

    igst_base = round(av + bcd + sws + aidc, 2)
    igst = round(igst_base * (igst_percent / 100.0), 2)

    total_duty = round(bcd + sws + aidc + igst, 2)
    total_landed = round(av + total_duty, 2)
    effective_pct = round((total_duty / av) * 100.0, 2) if av > 0 else 0.0
    net_after_itc = round(av + bcd + sws + aidc, 2)

    line_items = [
        DutyLineItem(
            component="Assessable Value (CIF)",
            rate_description="CIF Value in INR",
            amount_inr=av,
        ),
        DutyLineItem(
            component="Basic Customs Duty (BCD)",
            rate_description=f"{bcd_percent:.2f}% on CIF",
            amount_inr=bcd,
        ),
        DutyLineItem(
            component="Social Welfare Surcharge (SWS)",
            rate_description=f"{sws_percent_on_bcd:.2f}% on BCD",
            amount_inr=sws,
        ),
    ]

    if aidc_percent > 0:
        line_items.append(
            DutyLineItem(
                component="AIDC / Cess",
                rate_description=f"{aidc_percent:.2f}% on CIF",
                amount_inr=aidc,
            )
        )

    line_items.append(
        DutyLineItem(
            component="IGST (Creditable via GST ITC)",
            rate_description=f"{igst_percent:.2f}% on (CIF + BCD + SWS + AIDC)",
            amount_inr=igst,
        )
    )

    return DutyBreakdown(
        cif_value_inr=av,
        bcd_percent=bcd_percent,
        sws_percent_on_bcd=sws_percent_on_bcd,
        aidc_percent=aidc_percent,
        igst_percent=igst_percent,
        bcd_amount_inr=bcd,
        sws_amount_inr=sws,
        aidc_amount_inr=aidc,
        igst_amount_inr=igst,
        total_duty_inr=total_duty,
        total_landed_cost_inr=total_landed,
        effective_duty_percent=effective_pct,
        net_cost_after_igst_itc_inr=net_after_itc,
        concessional_note=concessional_note,
        line_items=line_items,
    )
