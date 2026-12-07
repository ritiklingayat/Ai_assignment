"""Knowledge base retrieval for Indian HSN tariff records and Vilican internal docs."""

import json
import re
from pathlib import Path
from typing import Any, Dict, List, Tuple

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
HSN_FILE = DATA_DIR / "hsn_tariff_data.json"
INTERNAL_DOCS_FILE = DATA_DIR / "vilican_internal_docs.json"


def _tokenize(text: str) -> List[str]:
    return re.findall(r"[a-z0-9]+", text.lower())


class KnowledgeBase:
    def __init__(self) -> None:
        self.hsn_records: List[Dict[str, Any]] = self._load_json(HSN_FILE)
        self.internal_docs: List[Dict[str, Any]] = self._load_json(INTERNAL_DOCS_FILE)

    @staticmethod
    def _load_json(path: Path) -> List[Dict[str, Any]]:
        if not path.exists():
            return []
        with path.open("r", encoding="utf-8") as f:
            return json.load(f)

    def _save_internal_docs(self) -> None:
        with INTERNAL_DOCS_FILE.open("w", encoding="utf-8") as f:
            json.dump(self.internal_docs, f, indent=2, ensure_ascii=False)

    def add_internal_doc(self, doc: Dict[str, Any]) -> Dict[str, Any]:
        next_num = len(self.internal_docs) + 1
        new_doc = {
            "doc_id": f"VIL-USR-{next_num:03d}",
            "title": doc["title"],
            "category": doc["category"],
            "last_updated": "2026-12-04",
            "owner": doc["owner"],
            "summary": doc["summary"],
            "content": doc["content"],
        }
        self.internal_docs.insert(0, new_doc)
        self._save_internal_docs()
        return new_doc

    def search_hsn(self, query: str, top_k: int = 3) -> List[Tuple[int, Dict[str, Any]]]:
        q_lower = query.lower()
        q_tokens = set(_tokenize(query))
        scored: List[Tuple[int, Dict[str, Any]]] = []

        for rec in self.hsn_records:
            score = 0
            if rec["hsn_code"] in q_lower:
                score += 20
            for kw in rec.get("keywords", []):
                kw_lower = kw.lower()
                if kw_lower in q_lower:
                    score += 8 if " " in kw_lower else 5
                else:
                    kw_tokens = set(_tokenize(kw_lower))
                    overlap = len(q_tokens & kw_tokens)
                    score += overlap * 2

            desc_tokens = set(_tokenize(rec.get("description", "")))
            score += len(q_tokens & desc_tokens) * 2
            if score > 0:
                scored.append((score, rec))

        scored.sort(key=lambda x: x[0], reverse=True)
        return scored[:top_k]

    def search_internal_docs(self, query: str, top_k: int = 3) -> List[Dict[str, Any]]:
        q_tokens = set(_tokenize(query))
        scored: List[Tuple[int, Dict[str, Any]]] = []

        for doc in self.internal_docs:
            haystack = f"{doc['title']} {doc['summary']} {doc['content']} {doc['category']}"
            doc_tokens = set(_tokenize(haystack))
            overlap = len(q_tokens & doc_tokens)
            # Always favor SOP-001 and FIN-004 slightly as baseline policy docs
            bonus = 1 if doc["doc_id"] in {"VIL-SOP-001", "VIL-FIN-004"} else 0
            score = overlap + bonus
            scored.append((score, doc))

        scored.sort(key=lambda x: x[0], reverse=True)
        return [doc for _, doc in scored[:top_k]]


kb = KnowledgeBase()
