import React from "react";
import { Search, Sparkles, Clock } from "lucide-react";

const PRESETS = [
  {
    label: "18650 Li-Ion Battery",
    product_description: "18650 Lithium-ion rechargeable battery pack 3.7V 2600mAh for portable instruments",
    origin_country: "China",
    intended_use: "OEM Manufacturing Assembly",
    cif_value_inr: 250000,
    fta_claimed: false,
  },
  {
    label: "Wi-Fi / BLE IoT Gateway",
    product_description: "Industrial Wi-Fi and Bluetooth 5.0 IoT gateway module (2.4GHz RF transceiver)",
    origin_country: "Taiwan",
    intended_use: "Commercial Resale / Industrial Automation",
    cif_value_inr: 180000,
    fta_claimed: false,
  },
  {
    label: "SS316 Solenoid Valve",
    product_description: "SS316 pneumatic solenoid control valve for industrial fluid pipelines",
    origin_country: "Germany",
    intended_use: "Factory Capital Equipment",
    cif_value_inr: 420000,
    fta_claimed: false,
  },
  {
    label: "LED Driver 24V SMPS",
    product_description: "Constant voltage 24V 100W LED driver SMPS power supply",
    origin_country: "Vietnam",
    intended_use: "Commercial Lighting Integration",
    cif_value_inr: 120000,
    fta_claimed: true,
  },
  {
    label: "Bare Multilayer PCB",
    product_description: "4-layer FR4 unpopulated bare printed circuit board (PCB)",
    origin_country: "China",
    intended_use: "Electronics Assembly",
    cif_value_inr: 95000,
    fta_claimed: false,
  },
  {
    label: "Patient Monitor",
    product_description: "Multiparameter patient diagnostic monitor (ECG, SpO2, NIBP)",
    origin_country: "South Korea",
    intended_use: "Hospital Medical Device Supply",
    cif_value_inr: 650000,
    fta_claimed: true,
  },
];

export default function QueryForm({
  form,
  setForm,
  onSubmit,
  loading,
  history,
  onSelectHistory,
}) {
  return (
    <div className="card">
      <h2 className="card-title">
        <Search size={18} color="#1d4ed8" />
        New Import Classification Check
      </h2>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
      >
        <div className="field-group">
          <label>Product Description & Technical Specs *</label>
          <textarea
            className="textarea"
            rows={3}
            required
            placeholder="e.g., 18650 Lithium-ion battery pack 3.7V, or SS316 industrial solenoid valve..."
            value={form.product_description}
            onChange={(e) =>
              setForm({ ...form, product_description: e.target.value })
            }
          />
          <div className="preset-wrap">
            {PRESETS.map((p) => (
              <button
                type="button"
                key={p.label}
                className="chip"
                onClick={() => setForm({ ...p })}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="two-col">
          <div className="field-group">
            <label>Country of Origin</label>
            <input
              className="input"
              value={form.origin_country}
              onChange={(e) =>
                setForm({ ...form, origin_country: e.target.value })
              }
            />
          </div>
          <div className="field-group">
            <label>Est. CIF Value (INR)</label>
            <input
              className="input"
              type="number"
              min="1"
              value={form.cif_value_inr}
              onChange={(e) =>
                setForm({
                  ...form,
                  cif_value_inr: Number(e.target.value) || 0,
                })
              }
            />
          </div>
        </div>

        <div className="field-group">
          <label>Intended Use / End Application</label>
          <input
            className="input"
            value={form.intended_use}
            onChange={(e) => setForm({ ...form, intended_use: e.target.value })}
          />
        </div>

        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={form.fta_claimed}
            onChange={(e) =>
              setForm({ ...form, fta_claimed: e.target.checked })
            }
          />
          Claiming Preferential FTA / PTA Origin (CAROTAR 2020)
        </label>

        <button
          type="submit"
          className="btn btn-primary"
          style={{ width: "100%" }}
          disabled={loading || form.product_description.trim().length < 3}
        >
          <Sparkles size={16} />
          {loading ? "Analyzing HSN & Duties..." : "Analyze Import & Duty"}
        </button>
      </form>

      {history.length > 0 && (
        <div className="history-list">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              fontSize: "0.78rem",
              fontWeight: 700,
              color: "#475569",
              marginTop: 6,
            }}
          >
            <Clock size={14} />
            Recent Assessments
          </div>
          {history.map((item, idx) => (
            <button
              type="button"
              key={idx}
              className="history-item"
              onClick={() => onSelectHistory(item)}
            >
              <strong>{item.request.product_description}</strong>
              <span>
                HSN {item.response.duty_structure.primary_hsn} •{" "}
                {item.response.duty_structure.effective_duty_percent}% eff. duty
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
