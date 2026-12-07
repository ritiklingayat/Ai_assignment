import React, { useState } from "react";
import { X, Save } from "lucide-react";

export default function SettingsModal({ config, onSave, onClose }) {
  const [draft, setDraft] = useState(config);

  const handleSave = (e) => {
    e.preventDefault();
    onSave(draft);
    onClose();
  };

  return (
    <div className="modal-backdrop">
      <div className="modal">
        <div className="modal-header">
          <h2>LLM REST API Configuration</h2>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <p style={{ fontSize: "0.86rem", color: "#475569", marginTop: 0 }}>
          The Python backend calls external LLMs directly over HTTP REST API
          using <code>httpx</code>. Use <strong>Grounded Demo</strong> for
          zero-key testing, or connect OpenAI / Google Gemini / any
          OpenAI-compatible REST endpoint.
        </p>

        <form onSubmit={handleSave}>
          <div className="field-group">
            <label>Provider Mode</label>
            <select
              className="select"
              value={draft.provider}
              onChange={(e) => setDraft({ ...draft, provider: e.target.value })}
            >
              <option value="demo">
                Grounded Demo (Local RAG Engine, No API Key Required)
              </option>
              <option value="openai">
                OpenAI / OpenAI-Compatible REST (/v1/chat/completions)
              </option>
              <option value="gemini">
                Google Gemini REST API (generativelanguage.googleapis.com)
              </option>
            </select>
          </div>

          {draft.provider === "openai" && (
            <>
              <div className="field-group">
                <label>REST Base URL</label>
                <input
                  className="input"
                  value={draft.api_base_url}
                  onChange={(e) =>
                    setDraft({ ...draft, api_base_url: e.target.value })
                  }
                  placeholder="https://api.openai.com/v1"
                />
              </div>
              <div className="field-group">
                <label>Model Name</label>
                <input
                  className="input"
                  value={draft.model}
                  onChange={(e) => setDraft({ ...draft, model: e.target.value })}
                  placeholder="gpt-4o-mini"
                />
              </div>
              <div className="field-group">
                <label>API Key (held in browser memory only)</label>
                <input
                  className="input"
                  type="password"
                  value={draft.api_key}
                  onChange={(e) =>
                    setDraft({ ...draft, api_key: e.target.value })
                  }
                  placeholder="sk-..."
                />
              </div>
            </>
          )}

          {draft.provider === "gemini" && (
            <>
              <div className="field-group">
                <label>Gemini Model</label>
                <input
                  className="input"
                  value={draft.gemini_model}
                  onChange={(e) =>
                    setDraft({ ...draft, gemini_model: e.target.value })
                  }
                  placeholder="gemini-2.0-flash"
                />
              </div>
              <div className="field-group">
                <label>Gemini API Key (held in browser memory only)</label>
                <input
                  className="input"
                  type="password"
                  value={draft.api_key}
                  onChange={(e) =>
                    setDraft({ ...draft, api_key: e.target.value })
                  }
                  placeholder="AIza..."
                />
              </div>
            </>
          )}

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              <Save size={15} />
              Apply Settings
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
