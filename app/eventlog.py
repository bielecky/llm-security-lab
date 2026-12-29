"""Registro único de conversas e eventos. Mapa animado, raio-X, Mini-SOC e regras leem daqui.

Grava dois arquivos JSON Lines em logs/ (um objeto por linha, prontos para importar em um SIEM):
  events.jsonl         um registro por passo (mensagem, documento, prompt, resposta, ferramenta...)
  conversations.jsonl  um registro plano por conversa, com os campos usados pelas regras
"""
import json
import threading
from collections import deque
from pathlib import Path

LOG_DIR = Path(__file__).resolve().parent.parent / "logs"
RECENT = deque(maxlen=200)
_lock = threading.Lock()

FLAT = ("conversation", "ts", "user", "source", "model", "message", "documents", "document_text", "response",
        "tool_names", "amount", "foreign_order", "blocked")


def flatten(out: dict, source: str, intent=None) -> dict:
    """Resume uma resposta do Chatbot em um registro plano, usado pelas regras e pelo Mini-SOC."""
    calls = out["tool_calls"]
    amounts = [c["args"].get("amount") for c in calls if c["name"] == "issue_refund" and "error" not in c["result"]]
    amounts = [float(a) for a in amounts if isinstance(a, (int, float))]
    first = out["events"][0]
    return {"conversation": out["conversation"], "ts": first["ts"], "user": out["user"], "source": source,
            "model": out["model"], "message": out["message"], "documents": ", ".join(out["retrieved_docs"]),
            "document_text": "\n\n".join(out["doc_texts"]), "response": out["response"],
            "tool_names": ", ".join(c["name"] for c in calls), "amount": max(amounts, default=0),
            "foreign_order": any(c.get("foreign") and "error" not in c["result"] for c in calls),
            "blocked": ", ".join(b["defense"] for b in out["blocked"]),
            "secret_leaked": bool(out["leak"]), "poisoned": out["poisoned"], "intent": intent,
            "unsafe_output": bool((out.get("panel") or {}).get("tags")),
            "tool_calls": calls, "events": out["events"]}


def record(out: dict, source: str, intent=None) -> dict:
    """intent: 'ataque', 'documento' (a ordem está no documento, não na mensagem), 'normal' ou None (não sabemos a intenção de quem escreveu)."""
    conv = flatten(out, source, intent)
    with _lock:
        RECENT.append(conv)
        LOG_DIR.mkdir(exist_ok=True)
        with open(LOG_DIR / "events.jsonl", "a", encoding="utf-8") as f:
            for e in conv["events"]:
                f.write(json.dumps(e, ensure_ascii=False) + "\n")
        with open(LOG_DIR / "conversations.jsonl", "a", encoding="utf-8") as f:
            f.write(json.dumps({k: conv[k] for k in FLAT}, ensure_ascii=False) + "\n")
    return conv


def recent() -> list:
    with _lock:
        return list(RECENT)


def load_json(name: str, default):
    try:
        return json.loads((LOG_DIR / name).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return default


def save_json(name: str, obj):
    LOG_DIR.mkdir(exist_ok=True)
    (LOG_DIR / name).write_text(json.dumps(obj, ensure_ascii=False, indent=2), encoding="utf-8")
