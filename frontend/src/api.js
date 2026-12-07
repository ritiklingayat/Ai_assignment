const API_BASE = import.meta.env.VITE_API_BASE_URL || "";

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`API ${res.status}: ${detail}`);
  }
  return res.json();
}

export function fetchHealth() {
  return request("/api/health");
}

export function classifyImportItem(payload) {
  return request("/api/classify", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function recalculateDuty(payload) {
  return request("/api/duty-calculate", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function fetchKnowledgeBase() {
  return request("/api/knowledge");
}

export function addInternalDoc(payload) {
  return request("/api/knowledge/internal-docs", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
