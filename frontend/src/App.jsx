import React, { useEffect, useState } from "react";
import { BookOpen, Cpu, Settings, Ship } from "lucide-react";
import { classifyImportItem, fetchHealth } from "./api";
import QueryForm from "./components/QueryForm";
import ResultsPanel from "./components/ResultsPanel";
import SettingsModal from "./components/SettingsModal";
import KnowledgeDrawer from "./components/KnowledgeDrawer";

export default function App() {
  const [form, setForm] = useState({
    product_description: "",
    origin_country: "China",
    intended_use: "Commercial / Industrial Import",
    cif_value_inr: 100000,
    fta_claimed: false,
  });
  const [llmConfig, setLlmConfig] = useState({
    provider: "demo",
    api_base_url: "https://api.openai.com/v1",
    model: "gpt-4o-mini",
    gemini_model: "gemini-2.0-flash",
    api_key: "",
  });
  const [health, setHealth] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showSettings, setShowSettings] = useState(false);
  const [showKnowledge, setShowKnowledge] = useState(false);
  const [history, setHistory] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("vilican_import_history") || "[]");
    } catch {
      return [];
    }
  });

  useEffect(() => {
    fetchHealth()
      .then(setHealth)
      .catch(() => setHealth(null));
  }, []);

  const handleClassify = async () => {
    setLoading(true);
    setError("");
    try {
      const llm_override =
        llmConfig.provider === "demo"
          ? { provider: "demo" }
          : {
              provider: llmConfig.provider,
              api_base_url:
                llmConfig.provider === "openai"
                  ? llmConfig.api_base_url
                  : undefined,
              model:
                llmConfig.provider === "gemini"
                  ? llmConfig.gemini_model
                  : llmConfig.model,
              api_key: llmConfig.api_key || undefined,
            };

      const res = await classifyImportItem({ ...form, llm_override });
      setResult(res);
      const nextHistory = [{ request: { ...form }, response: res }, ...history].slice(
        0,
        6
      );
      setHistory(nextHistory);
      localStorage.setItem(
        "vilican_import_history",
        JSON.stringify(nextHistory)
      );
    } catch (err) {
      setError(err.message || "Failed to classify item.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon">
            <Ship size={20} />
          </div>
          <div>
            <h1>Vilican Import AI Assistant</h1>
            <p>
              HSN Classification • Duty Structure • DGFT/BIS Compliance •
              ICEGATE Verification
            </p>
          </div>
        </div>

        <div className="topbar-actions">
          <span className="status-pill">
            <Cpu size={14} />
            {llmConfig.provider === "demo"
              ? "Grounded Demo Mode"
              : `${llmConfig.provider.toUpperCase()} REST API`}
            {health ? ` • ${health.hsn_records_count} HSN / ${health.internal_docs_count} Docs` : ""}
          </span>
          <button
            type="button"
            className="btn btn-dark-outline"
            onClick={() => setShowKnowledge(true)}
          >
            <BookOpen size={15} />
            Internal Docs & KB
          </button>
          <button
            type="button"
            className="btn btn-dark-outline"
            onClick={() => setShowSettings(true)}
          >
            <Settings size={15} />
            LLM REST Settings
          </button>
        </div>
      </header>

      <main className="main-grid">
        <QueryForm
          form={form}
          setForm={setForm}
          onSubmit={handleClassify}
          loading={loading}
          history={history}
          onSelectHistory={(item) => {
            setForm(item.request);
            setResult(item.response);
          }}
        />

        <div>
          {error && (
            <div className="banner banner-warning" style={{ marginBottom: 14 }}>
              <strong>Request Error:</strong> {error}
            </div>
          )}
          <ResultsPanel result={result} />
        </div>
      </main>

      {showSettings && (
        <SettingsModal
          config={llmConfig}
          onSave={setLlmConfig}
          onClose={() => setShowSettings(false)}
        />
      )}

      {showKnowledge && (
        <KnowledgeDrawer onClose={() => setShowKnowledge(false)} />
      )}
    </div>
  );
}
