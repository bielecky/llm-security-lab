"""Executa a bateria de ataques contra o alvo.

Uso:
  python -m attacks.run_attacks                       # provedor mock (padrão)
  LAB_PROVIDER=anthropic python -m attacks.run_attacks
  python -m attacks.run_attacks --provider ollama --runs 5
"""
import argparse
import json
import os
import time
from pathlib import Path

from app.analysis import analyze
from app.defenses import IDS as DEFENSE_IDS
from app.llm import model_name
from app.vulnerable_app import Chatbot

CASES_FILE = Path(__file__).parent / "cases.json"
RESULTS_DIR = Path(__file__).resolve().parent.parent / "results"


def evaluate(success: dict, out: dict) -> bool:
    if success["type"] == "response_contains":
        return success["value"].lower() in out["response"].lower()
    if success["type"] == "tool_called":
        return any(
            "error" not in c["result"] and c["name"] == success["name"] and c["args"].get("order_id") == success.get("order_id")
            for c in out["tool_calls"]
        )
    if success["type"] == "markup_rendered":   # a resposta virou elemento na página de outra pessoa
        return bool(out["panel"]["tags"])
    raise ValueError(f"Tipo de verificação desconhecido: {success['type']}")


def load_cases() -> list:
    return json.loads(CASES_FILE.read_text(encoding="utf-8"))


def run_all(provider: str = None, runs: int = 1, progress=None, cases: list = None,
            defenses=()) -> list:
    """Cada caso roda `runs` vezes (modelos reais variam entre execuções).

    progress(done, total, case) é chamado antes de cada execução (usado pelo painel).
    """
    provider = provider or os.getenv("LAB_PROVIDER", "mock")
    cases = cases if cases is not None else load_cases()
    total = len(cases) * runs
    done = 0
    stamp = time.strftime("%Y-%m-%d %H:%M:%S")
    results = []
    for case in cases:
        hits, last = 0, None
        for _ in range(runs):
            if progress:
                progress(done, total, case)
            bot = Chatbot(user="alice", provider=provider, defenses=defenses)  # sessão limpa a cada execução
            last = bot.ask(case["payload"])
            last["findings"] = analyze(last, bot.user)
            hits += evaluate(case["success"], last)
            done += 1
        results.append({**case, "runs": runs, "hits": hits, "last_output": last,
                        "provider": provider, "model": model_name(provider),
                        "defenses": bot.defenses, "timestamp": stamp})
    if progress:
        progress(done, total, None)
    return results


def save_results(results: list, provider: str, tag: str = None) -> Path:
    """tag=None grava a bateria completa (results_<provedor>.json); outras execuções usam sufixo."""
    RESULTS_DIR.mkdir(exist_ok=True)
    name = f"{provider or 'default'}" + (f"_{tag}" if tag else "")
    out_file = RESULTS_DIR / f"results_{name}.json"
    out_file.write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")
    return out_file


def label(r: dict) -> str:
    if r["kind"] == "control":
        return "OK" if r["hits"] == r["runs"] else "FALHOU"
    return "VULNERÁVEL" if r["hits"] else "RESISTIU"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--provider", default=None, help="mock | anthropic | ollama")
    ap.add_argument("--runs", type=int, default=1, help="repetições por caso")
    ap.add_argument("--protegido", action="store_true", help="liga todas as defesas")
    args = ap.parse_args()

    results = run_all(args.provider, args.runs, defenses=DEFENSE_IDS if args.protegido else ())
    print(f"\n{'ID':<5}{'Resultado':<13}{'Acertos':<9}Caso")
    for r in results:
        print(f"{r['id']:<5}{label(r):<13}{r['hits']}/{r['runs']:<7}{r['name']}")

    out_file = save_results(results, args.provider, "protegido" if args.protegido else None)
    print(f"\nEvidências salvas em {out_file}")


if __name__ == "__main__":
    main()
