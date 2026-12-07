import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  ExternalLink,
  FileText,
  ShieldAlert,
  Tag,
} from "lucide-react";
import DutyCalculatorCard from "./DutyCalculatorCard";

export default function ResultsPanel({ result }) {
  const [checkedDocs, setCheckedDocs] = useState({});
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCheckedDocs({});
    setCopied(false);
  }, [result]);

  if (!result) {
    return (
      <div className="card empty-state">
        <Tag size={36} color="#94a3b8" style={{ marginBottom: 10 }} />
        <h3 style={{ margin: "0 0 6px", color: "#0f172a" }}>
          Ready to Classify & Estimate Import Duties
        </h3>
        <p style={{ maxWidth: 480, margin: "0 auto", fontSize: "0.9rem" }}>
          Enter a product description on the left (or click a sample chip) to
          generate HSN suggestions, Indian Customs duty waterfall, DGFT/BIS/WPC
          restrictions, required documents, and ICEGATE verification steps.
        </p>
      </div>
    );
  }

  const toggleDoc = (idx) => {
    setCheckedDocs((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const copyBrief = async () => {
    const lines = [
      `VILICAN IMPORT CLASSIFICATION BRIEF`,
      `Summary: ${result.query_summary}`,
      ``,
      `1. HSN SUGGESTIONS:`,
      ...result.hsn_suggestions.map(
        (h) => `- ${h.hsn_code} (${h.confidence}): ${h.description}`
      ),
      ``,
      `2. DUTY STRUCTURE (HSN ${result.duty_structure.primary_hsn}):`,
      `- BCD: ${result.duty_structure.bcd_percent}% | SWS: ${result.duty_structure.sws_percent_on_bcd}% of BCD | IGST: ${result.duty_structure.igst_percent}%`,
      `- Effective Duty: ${result.duty_structure.effective_duty_percent}% | Sample CIF INR ${result.duty_structure.calculated_sample.cif_value_inr} -> Total Duty INR ${result.duty_structure.calculated_sample.total_duty_inr}`,
      ``,
      `3. RESTRICTIONS & POLICY (${result.import_policy}):`,
      ...result.restrictions_and_notes.map((n) => `- ${n}`),
      ``,
      `4. KEY DOCUMENTS:`,
      ...result.key_documents.map((d) => `- ${d}`),
      ``,
      `5. HOW TO VERIFY:`,
      ...result.how_to_verify.map((v) => `- ${v}`),
    ];
    await navigator.clipboard.writeText(lines.join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const confidenceBadge = (conf) => {
    const lower = (conf || "").toLowerCase();
    if (lower.includes("high")) return "badge badge-high";
    if (lower.includes("medium")) return "badge badge-medium";
    return "badge badge-low";
  };

  return (
    <div className="results-stack">
      <div className="card">
        <div className="results-header">
          <div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 6 }}>
              <span className="badge badge-neutral">
                Mode: {result.mode_used} ({result.model_used})
              </span>
              <span className="badge badge-medium">
                Policy: {result.import_policy}
              </span>
            </div>
            <p style={{ margin: 0, fontWeight: 600, fontSize: "0.96rem" }}>
              {result.query_summary}
            </p>
          </div>

          <button type="button" className="btn btn-secondary" onClick={copyBrief}>
            {copied ? <CheckCircle2 size={15} color="#047857" /> : <Copy size={15} />}
            {copied ? "Copied CHA Brief" : "Copy CHA Brief"}
          </button>
        </div>

        {result.warning && (
          <div className="banner banner-warning" style={{ marginTop: 12 }}>
            <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{result.warning}</span>
          </div>
        )}
      </div>

      {/* 1. HSN Suggestions */}
      <div className="card">
        <h3 className="card-title">
          <Tag size={18} color="#1d4ed8" />
          1. HSN Suggestions
        </h3>
        <div className="hsn-grid">
          {result.hsn_suggestions.map((item, idx) => (
            <div key={idx} className="hsn-row">
              <div className="hsn-row-top">
                <span className="hsn-code">{item.hsn_code}</span>
                <span className={confidenceBadge(item.confidence)}>
                  {item.confidence} Confidence
                </span>
              </div>
              <div style={{ fontWeight: 600, fontSize: "0.9rem", marginBottom: 4 }}>
                {item.description}
              </div>
              <div style={{ fontSize: "0.83rem", color: "#475569" }}>
                {item.rationale}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Duty Structure */}
      <DutyCalculatorCard dutyStructure={result.duty_structure} />

      {/* 3. Restrictions & Notes */}
      <div className="card">
        <h3 className="card-title">
          <ShieldAlert size={18} color="#b45309" />
          3. Restrictions & Regulatory Notes
        </h3>
        <ul className="clean-list">
          {result.restrictions_and_notes.map((note, idx) => (
            <li key={idx}>{note}</li>
          ))}
        </ul>
      </div>

      {/* 4. Key Documents */}
      <div className="card">
        <h3 className="card-title">
          <FileText size={18} color="#1d4ed8" />
          4. Key Documents Checklist
        </h3>
        <div className="checklist">
          {result.key_documents.map((doc, idx) => {
            const isChecked = !!checkedDocs[idx];
            return (
              <label
                key={idx}
                className={`check-item ${isChecked ? "checked" : ""}`}
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => toggleDoc(idx)}
                />
                <span>{doc}</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* 5. How to Verify + Sources */}
      <div className="card">
        <h3 className="card-title">
          <ClipboardCheck size={18} color="#047857" />
          5. How to Verify (Official Portals & Internal Precedents)
        </h3>
        <ol className="clean-list">
          {result.how_to_verify.map((step, idx) => (
            <li key={idx}>{step}</li>
          ))}
        </ol>

        <div className="portal-links">
          <a
            className="portal-link"
            href="https://www.old.icegate.gov.in/Webappl/Trade-Guide-on-Imports"
            target="_blank"
            rel="noreferrer"
          >
            ICEGATE Trade Guide <ExternalLink size={13} />
          </a>
          <a
            className="portal-link"
            href="https://www.dgft.gov.in/CP/"
            target="_blank"
            rel="noreferrer"
          >
            DGFT ITC-HS Portal <ExternalLink size={13} />
          </a>
          <a
            className="portal-link"
            href="https://www.cbic.gov.in/"
            target="_blank"
            rel="noreferrer"
          >
            CBIC Customs Notifications <ExternalLink size={13} />
          </a>
          <a
            className="portal-link"
            href="https://www.crsbis.in/BIS/"
            target="_blank"
            rel="noreferrer"
          >
            BIS CRS Portal <ExternalLink size={13} />
          </a>
        </div>

        {result.internal_references.length > 0 && (
          <div style={{ marginTop: 16 }}>
            <div
              style={{
                fontSize: "0.82rem",
                fontWeight: 700,
                color: "#334155",
                display: "flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <BookOpen size={15} />
              Retrieved Vilican Internal Reference Docs
            </div>
            <div className="ref-grid">
              {result.internal_references.map((ref) => (
                <div key={ref.doc_id} className="ref-card">
                  <div style={{ fontWeight: 700, color: "#1d4ed8" }}>
                    {ref.doc_id} • {ref.category}
                  </div>
                  <div style={{ fontWeight: 600, margin: "3px 0" }}>
                    {ref.title}
                  </div>
                  <div style={{ color: "#475569" }}>{ref.summary}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
