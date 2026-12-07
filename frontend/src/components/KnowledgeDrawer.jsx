import React, { useEffect, useState } from "react";
import { Plus, X } from "lucide-react";
import { addInternalDoc, fetchKnowledgeBase } from "../api";

export default function KnowledgeDrawer({ onClose }) {
  const [tab, setTab] = useState("internal");
  const [data, setData] = useState({ hsn_records: [], internal_docs: [] });
  const [loading, setLoading] = useState(true);
  const [newDoc, setNewDoc] = useState({
    title: "",
    category: "Past Shipment Log",
    owner: "Vilican Import Desk",
    summary: "",
    content: "",
  });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetchKnowledgeBase();
      setData(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAddDoc = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await addInternalDoc(newDoc);
      setNewDoc({
        title: "",
        category: "Past Shipment Log",
        owner: "Vilican Import Desk",
        summary: "",
        content: "",
      });
      await load();
      setTab("internal");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal">
        <div className="modal-header">
          <h2>Vilican Reference Knowledge Base</h2>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="tabs">
          <button
            type="button"
            className={`tab-btn ${tab === "internal" ? "active" : ""}`}
            onClick={() => setTab("internal")}
          >
            Internal SOPs & Logs ({data.internal_docs.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === "hsn" ? "active" : ""}`}
            onClick={() => setTab("hsn")}
          >
            Seeded HSN Tariff Index ({data.hsn_records.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === "add" ? "active" : ""}`}
            onClick={() => setTab("add")}
          >
            + Add Internal Precedent
          </button>
        </div>

        {loading && <p>Loading knowledge base...</p>}

        {!loading && tab === "internal" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {data.internal_docs.map((doc) => (
              <div key={doc.doc_id} className="ref-card">
                <div style={{ fontWeight: 700, color: "#1d4ed8" }}>
                  {doc.doc_id} • {doc.category} • Updated {doc.last_updated}
                </div>
                <div style={{ fontWeight: 700, margin: "4px 0" }}>
                  {doc.title}
                </div>
                <div style={{ color: "#334155", marginBottom: 4 }}>
                  {doc.content}
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && tab === "hsn" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {data.hsn_records.map((rec) => (
              <div key={rec.hsn_code} className="ref-card">
                <div style={{ fontWeight: 700, color: "#1d4ed8" }}>
                  HSN {rec.hsn_code} • BCD {rec.duty_structure.bcd_percent}% •
                  IGST {rec.duty_structure.igst_percent}%
                </div>
                <div style={{ fontWeight: 600, margin: "3px 0" }}>
                  {rec.description}
                </div>
                <div style={{ color: "#475569" }}>
                  Policy: {rec.import_policy}
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "add" && (
          <form onSubmit={handleAddDoc}>
            <div className="field-group">
              <label>Document Title *</label>
              <input
                className="input"
                required
                value={newDoc.title}
                onChange={(e) =>
                  setNewDoc({ ...newDoc, title: e.target.value })
                }
                placeholder="e.g., Nhava Sheva Precedent: CNC Stepper Motors"
              />
            </div>
            <div className="two-col">
              <div className="field-group">
                <label>Category</label>
                <select
                  className="select"
                  value={newDoc.category}
                  onChange={(e) =>
                    setNewDoc({ ...newDoc, category: e.target.value })
                  }
                >
                  <option>Past Shipment Log</option>
                  <option>Internal SOP</option>
                  <option>CHA Advisory</option>
                  <option>Finance & Pricing Policy</option>
                </select>
              </div>
              <div className="field-group">
                <label>Owner</label>
                <input
                  className="input"
                  value={newDoc.owner}
                  onChange={(e) =>
                    setNewDoc({ ...newDoc, owner: e.target.value })
                  }
                />
              </div>
            </div>
            <div className="field-group">
              <label>Short Summary *</label>
              <input
                className="input"
                required
                value={newDoc.summary}
                onChange={(e) =>
                  setNewDoc({ ...newDoc, summary: e.target.value })
                }
              />
            </div>
            <div className="field-group">
              <label>Details / Clearance Notes *</label>
              <textarea
                className="textarea"
                rows={4}
                required
                value={newDoc.content}
                onChange={(e) =>
                  setNewDoc({ ...newDoc, content: e.target.value })
                }
              />
            </div>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={saving}
            >
              <Plus size={15} />
              {saving ? "Saving..." : "Save to Vilican Knowledge Base"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
