import React, { useEffect, useState } from "react";
import { Calculator, RefreshCw } from "lucide-react";
import { recalculateDuty } from "../api";

const formatINR = (val) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(val || 0);

export default function DutyCalculatorCard({ dutyStructure }) {
  const [calc, setCalc] = useState(dutyStructure.calculated_sample);
  const [inputs, setInputs] = useState({
    cif_value_inr: dutyStructure.calculated_sample.cif_value_inr,
    bcd_percent: dutyStructure.bcd_percent,
    sws_percent_on_bcd: dutyStructure.sws_percent_on_bcd,
    igst_percent: dutyStructure.igst_percent,
  });
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    setCalc(dutyStructure.calculated_sample);
    setInputs({
      cif_value_inr: dutyStructure.calculated_sample.cif_value_inr,
      bcd_percent: dutyStructure.bcd_percent,
      sws_percent_on_bcd: dutyStructure.sws_percent_on_bcd,
      igst_percent: dutyStructure.igst_percent,
    });
  }, [dutyStructure]);

  const handleRecalculate = async () => {
    setUpdating(true);
    try {
      const updated = await recalculateDuty({
        cif_value_inr: Number(inputs.cif_value_inr) || 100000,
        bcd_percent: Number(inputs.bcd_percent) || 0,
        sws_percent_on_bcd: Number(inputs.sws_percent_on_bcd) || 0,
        aidc_percent: dutyStructure.aidc_percent || 0,
        igst_percent: Number(inputs.igst_percent) || 0,
        concessional_note: dutyStructure.concessional_note || "",
      });
      setCalc(updated);
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="card">
      <h3 className="card-title">
        <Calculator size={18} color="#1d4ed8" />
        2. Duty Structure & Landed Cost Breakdown (HSN{" "}
        {dutyStructure.primary_hsn})
      </h3>

      <div className="kpi-grid">
        <div className="kpi-box">
          <div className="kpi-label">BCD Rate</div>
          <div className="kpi-val">{calc.bcd_percent}%</div>
        </div>
        <div className="kpi-box">
          <div className="kpi-label">SWS (on BCD)</div>
          <div className="kpi-val">{calc.sws_percent_on_bcd}%</div>
        </div>
        <div className="kpi-box">
          <div className="kpi-label">IGST (ITC Eligible)</div>
          <div className="kpi-val">{calc.igst_percent}%</div>
        </div>
        <div className="kpi-box">
          <div className="kpi-label">Effective Total Duty</div>
          <div className="kpi-val" style={{ color: "#1d4ed8" }}>
            {calc.effective_duty_percent}%
          </div>
        </div>
      </div>

      <table className="duty-table">
        <thead>
          <tr>
            <th>Component</th>
            <th>Basis / Formula</th>
            <th className="num">Amount (INR)</th>
          </tr>
        </thead>
        <tbody>
          {calc.line_items.map((row, idx) => (
            <tr key={idx}>
              <td>{row.component}</td>
              <td style={{ color: "#475569" }}>{row.rate_description}</td>
              <td className="num">{formatINR(row.amount_inr)}</td>
            </tr>
          ))}
          <tr className="total-row">
            <td>Total Customs Duty Payable</td>
            <td>BCD + SWS + AIDC + IGST</td>
            <td className="num">{formatINR(calc.total_duty_inr)}</td>
          </tr>
          <tr>
            <td>
              <strong>Total Outflow (CIF + Duty)</strong>
            </td>
            <td style={{ color: "#475569" }}>
              Net Cost after IGST Input Credit:{" "}
              <strong>{formatINR(calc.net_cost_after_igst_itc_inr)}</strong>
            </td>
            <td className="num">
              <strong>{formatINR(calc.total_landed_cost_inr)}</strong>
            </td>
          </tr>
        </tbody>
      </table>

      {dutyStructure.concessional_note && (
        <div className="banner banner-info" style={{ marginTop: 12 }}>
          <span>
            <strong>Tariff / Exemption Note:</strong>{" "}
            {dutyStructure.concessional_note}
          </span>
        </div>
      )}

      <div className="duty-tweak-bar">
        <div>
          <label style={{ fontSize: "0.72rem", fontWeight: 600 }}>
            CIF (INR)
          </label>
          <input
            className="input"
            type="number"
            value={inputs.cif_value_inr}
            onChange={(e) =>
              setInputs({ ...inputs, cif_value_inr: e.target.value })
            }
          />
        </div>
        <div>
          <label style={{ fontSize: "0.72rem", fontWeight: 600 }}>BCD %</label>
          <input
            className="input"
            type="number"
            step="0.5"
            value={inputs.bcd_percent}
            onChange={(e) =>
              setInputs({ ...inputs, bcd_percent: e.target.value })
            }
          />
        </div>
        <div>
          <label style={{ fontSize: "0.72rem", fontWeight: 600 }}>
            SWS % on BCD
          </label>
          <input
            className="input"
            type="number"
            step="0.5"
            value={inputs.sws_percent_on_bcd}
            onChange={(e) =>
              setInputs({ ...inputs, sws_percent_on_bcd: e.target.value })
            }
          />
        </div>
        <div>
          <label style={{ fontSize: "0.72rem", fontWeight: 600 }}>IGST %</label>
          <input
            className="input"
            type="number"
            step="0.5"
            value={inputs.igst_percent}
            onChange={(e) =>
              setInputs({ ...inputs, igst_percent: e.target.value })
            }
          />
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={handleRecalculate}
          disabled={updating}
        >
          <RefreshCw size={14} />
          Recalculate
        </button>
      </div>
    </div>
  );
}
