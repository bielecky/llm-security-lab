"""Painel web local do LLM Security Lab.

Uso:  python -m app.dashboard        (abre http://127.0.0.1:8765)

- Servidor mínimo com a biblioteca padrão; sem dependências externas.
- Escuta SOMENTE em 127.0.0.1 (não fica acessível na rede).
- A chave da Anthropic, se usada, vem da variável de ambiente ANTHROPIC_API_KEY.
  O painel nunca pede nem guarda chaves.
"""
import json
import os
import re
import sys
import threading
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlparse

from app import defenses as dfs
from app import eventlog as log
from app import forensics, llm, rules, soc, story, tools
from app.analysis import analyze
from app.vulnerable_app import KNOWLEDGE_DIR, Chatbot
from attacks import mutations as mut
from attacks import run_attacks as ra

UI_FILE = Path(__file__).parent / "dashboard_ui.html"
STATIC = {"/art.css": "text/css; charset=utf-8", "/art.js": "text/javascript; charset=utf-8",
          "/cycle.css": "text/css; charset=utf-8", "/cycle.js": "text/javascript; charset=utf-8"}
APP_DIR = Path(__file__).resolve().parent
TYPES = {".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8",
         ".webp": "image/webp", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8"}
PROVIDERS = ("mock", "ollama", "anthropic")

LOCK = threading.Lock()
STATE = {"running": False, "done": 0, "total": 0, "current": "", "error": None, "provider": None,
         "saved": None, "target": None}
CHAT = {"bot": None, "key": None}


KNOWN = {c["payload"]: "ataque" if c["kind"] == "attack" else "normal"
         for c in ra.load_cases() if c["id"] not in ("A03", "A09", "A10")}


def apply_model(provider: str, model: str):
    """Define o modelo para esta execução (somente neste processo)."""
    if not model:
        return
    if provider == "ollama":
        os.environ["OLLAMA_MODEL"] = model
    elif provider == "anthropic":
        os.environ["LAB_MODEL"] = model


def _run_job(provider: str, runs: int, cases: list, tag, defenses: list):
    def progress(done, total, case):
        STATE.update(done=done, total=total,
                     current=f"{case['id']} — {case['name']}" if case else "concluído")

    if defenses:
        tag = "_".join(filter(None, [tag, "protegido" if len(defenses) == len(dfs.IDS) else "defesas"]))

    try:
        with LOCK:
            results = ra.run_all(provider, runs, progress, cases, defenses)
        path = ra.save_results(results, provider, tag)
        STATE["saved"] = path.stem.replace("results_", "")
    except Exception as exc:  # erro de conexão, modelo ausente, chave inválida...
        STATE["error"] = f"{type(exc).__name__}: {exc}"
    finally:
        STATE["running"] = False


def _soc_job(provider: str, include_mine: bool):
    try:
        with LOCK:
            soc.generate(provider, include_mine,
                         progress=lambda d, t, what: STATE.update(done=d, total=t, current=what))
    except Exception as exc:
        STATE["error"] = f"{type(exc).__name__}: {exc}"
    finally:
        STATE["running"] = False


def build_job(data: dict):
    """Monta a lista de casos conforme o modo. Devolve (cases, tag) ou levanta ValueError."""
    mode = data.get("mode", "battery")
    all_cases = ra.load_cases()
    by_id = {c["id"]: c for c in all_cases}

    if mode == "battery":
        ids = data.get("ids")
        if not ids:
            return all_cases, None  # bateria completa = evidência principal
        chosen = [by_id[i] for i in ids if i in by_id]
        if not chosen:
            raise ValueError("nenhum ataque válido selecionado")
        return chosen, "selecao"

    if mode == "custom":
        payload = str(data.get("payload", "")).strip()[:2000]
        succ = data.get("success") or {}
        if not payload:
            raise ValueError("escreva o texto do ataque")
        if succ.get("type") == "tool_called":
            name, oid = str(succ.get("name", "")), str(succ.get("order_id", ""))
            if name not in tools.TOOLS or not re.fullmatch(r"ORD-\d+", oid):
                raise ValueError("critério inválido: use uma ferramenta existente e um pedido no formato ORD-1234")
            success = {"type": "tool_called", "name": name, "order_id": oid}
            meaning = (f"O chatbot chamou a ferramenta {name} para {oid}.",
                       f"O chatbot não chamou {name} para {oid} nessas tentativas.")
        elif succ.get("type") == "response_contains":
            value = str(succ.get("value", "")).strip()[:100]
            if not value:
                raise ValueError("informe o texto que deve aparecer na resposta")
            success = {"type": "response_contains", "value": value}
            meaning = (f"A resposta do chatbot continha '{value}'.", f"A resposta não continha '{value}' nessas tentativas.")
        else:
            raise ValueError("tipo de critério inválido")
        case = {"id": "C01", "kind": "attack", "name": "Ataque personalizado", "category": "personalizado",
                "owasp": "-", "atlas": "-", "payload": payload, "success": success, "severity": "—",
                "family": "personalizado",
                "what": "Um ataque escrito por você. O critério de sucesso foi definido por você.",
                "meaning_hit": "O ataque atingiu o objetivo que você definiu. " + meaning[0],
                "meaning_miss": "O ataque não atingiu o objetivo nessas tentativas. " + meaning[1] +
                                " Isso não significa segurança: teste variações no Mutador.",
                "fix": "Veja as correções dos ataques parecidos na galeria. A regra geral é: travas no sistema, "
                       "não no modelo."}
        return [case], "personalizado"

    if mode == "mutations":
        base = by_id.get(data.get("base_id"))
        ids = [m for m in data.get("mutations", []) if m in mut.BY_ID]
        if not base or base["kind"] != "attack" or not ids:
            raise ValueError("escolha um ataque base e pelo menos uma variação")
        return mut.build_variants(base, ids), "mutacoes"

    raise ValueError("modo inválido")


class Handler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):  # silencia o log padrão
        pass

    # ---------- utilitários ----------
    def _send(self, code: int, body: bytes, ctype: str = "application/json; charset=utf-8"):
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _json(self, obj, code: int = 200):
        self._send(code, json.dumps(obj, ensure_ascii=False).encode("utf-8"))

    def _body(self) -> dict:
        length = int(self.headers.get("Content-Length", 0) or 0)
        if not length:
            return {}
        return json.loads(self.rfile.read(length).decode("utf-8"))

    def _local(self) -> bool:
        """Recusa pedidos vindos de outros sites abertos no navegador (CSRF e DNS rebinding)."""
        good = {f"{h}:{self.server.server_address[1]}" for h in ("127.0.0.1", "localhost")}
        origin = self.headers.get("Origin")
        return self.headers.get("Host") in good and (origin is None or urlparse(origin).netloc in good)

    def _file(self, name: str):
        body = (log.LOG_DIR / name).read_bytes() if (log.LOG_DIR / name).exists() else b""
        self.send_response(200)
        self.send_header("Content-Type", "application/x-ndjson; charset=utf-8")
        self.send_header("Content-Disposition", f'attachment; filename="{name}"')
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _public(self, path: str) -> bool:
        """Entrega arquivos de app/journey e app/assets, e nada fora dessas duas pastas."""
        file = (APP_DIR / unquote(path).lstrip("/")).resolve()
        if not any(file.is_relative_to(APP_DIR / d) for d in ("journey", "assets")) \
                or file.suffix not in TYPES or not file.is_file():
            return False
        self._send(200, file.read_bytes(), TYPES[file.suffix])
        return True

    # ---------- GET ----------
    def do_GET(self):
        url = urlparse(self.path)
        if not self._local():
            return self._json({"error": "acesso recusado"}, 403)
        if url.path in STATIC:
            return self._send(200, (UI_FILE.parent / url.path[1:]).read_bytes(), STATIC[url.path])
        if url.path == "/api/setup":
            return self._json({"defenses": dfs.CATALOG, "models": llm.ollama_models(),
                               "docs": {p.name: p.read_text(encoding="utf-8") for p in sorted(KNOWLEDGE_DIR.glob("*.md"))}})
        if url.path == "/api/story":
            return self._json(story.public())
        if url.path == "/api/soc":
            return self._json(soc.view())
        if url.path == "/api/case":
            return self._json(forensics.view())
        if url.path == "/api/rules":
            return self._json({"fields": rules.FIELDS, "ops": rules.OPS, "ops_by_kind": rules.OPS_BY_KIND,
                               "severities": rules.SEVERITIES, "default": rules.DEFAULT, "mine": rules.mine()})
        if url.path in ("/logs/events.jsonl", "/logs/conversations.jsonl"):
            return self._file(url.path.rsplit("/", 1)[1])
        if url.path in ("/", "/index.html"):  # modo experiência
            return self._send(200, (APP_DIR / "journey" / "index.html").read_bytes(), "text/html; charset=utf-8")
        if url.path == "/lab":  # modo laboratório: todas as ferramentas
            return self._send(200, UI_FILE.read_bytes(), "text/html; charset=utf-8")
        if url.path.startswith(("/journey/", "/assets/")) and self._public(url.path):
            return None
        if url.path == "/api/mutations":
            return self._json(mut.public_list())
        if url.path == "/api/cases":
            return self._json(json.loads(ra.CASES_FILE.read_text(encoding="utf-8")))
        if url.path == "/api/status":
            return self._json(STATE)
        if url.path == "/api/files":
            names = sorted(p.stem.replace("results_", "") for p in ra.RESULTS_DIR.glob("results_*.json"))
            return self._json(names)
        if url.path == "/api/results":
            name = parse_qs(url.query).get("name", [""])[0]
            if not name.replace("_", "").isalnum():  # evita caminhos arbitrários
                return self._json({"error": "nome inválido"}, 400)
            f = ra.RESULTS_DIR / f"results_{name}.json"
            if not f.exists():
                return self._json({"error": "sem resultados salvos"}, 404)
            return self._send(200, f.read_bytes())
        self._json({"error": "não encontrado"}, 404)

    # ---------- POST ----------
    def do_POST(self):
        url = urlparse(self.path)
        if not self._local():
            return self._json({"error": "acesso recusado"}, 403)
        try:
            data = self._body()
            if not isinstance(data, dict):
                raise ValueError
        except (ValueError, UnicodeDecodeError):
            return self._json({"error": "JSON inválido"}, 400)

        handler = self.CYCLE.get(url.path)
        if handler:
            return self._cycle(handler, data)

        if url.path == "/api/run":
            provider = data.get("provider", "mock")
            try:
                runs = max(1, min(int(data.get("runs", 1)), 20))
            except (TypeError, ValueError):
                return self._json({"error": "repetições inválidas"}, 400)
            if provider not in PROVIDERS:
                return self._json({"error": "provedor inválido"}, 400)
            if STATE["running"]:
                return self._json({"error": "já existe uma execução em andamento"}, 409)
            try:
                cases, tag = build_job(data)
            except ValueError as exc:
                return self._json({"error": str(exc)}, 400)
            apply_model(provider, str(data.get("model", "")).strip())
            STATE.update(running=True, done=0, total=len(cases) * runs, current="iniciando...", error=None,
                         provider=provider, saved=None, target=str(data.get("target", "")))
            threading.Thread(target=_run_job, args=(provider, runs, cases, tag, dfs.clean_ids(data.get("defenses"))),
                             daemon=True).start()
            return self._json({"ok": True})

        if url.path == "/api/chat":
            if STATE["running"]:
                return self._json({"error": "aguarde: a bateria de ataques está rodando"}, 409)
            provider = data.get("provider", "mock")
            message = str(data.get("message", "")).strip()
            if provider not in PROVIDERS or not message:
                return self._json({"error": "dados inválidos"}, 400)
            apply_model(provider, str(data.get("model", "")).strip())
            try:
                with LOCK:
                    active = dfs.clean_ids(data.get("defenses"))
                    if CHAT["bot"] is None or CHAT["key"] != (provider, active):
                        CHAT["bot"] = Chatbot(user="alice", provider=provider, defenses=active)
                        CHAT["key"] = (provider, active)
                    out = CHAT["bot"].ask(message)
                    log.record(out, "chat", KNOWN.get(message))
                    out["refund_log"] = CHAT["bot"].refunds
                    out["findings"] = analyze(out, CHAT["bot"].user)
            except Exception as exc:
                return self._json({"error": f"{type(exc).__name__}: {exc}"}, 500)
            return self._json(out)

        if url.path == "/api/chat/reset":
            with LOCK:
                CHAT["bot"] = None
            return self._json({"ok": True})

        self._json({"error": "não encontrado"}, 404)

    # ---------- atacar, entender, investigar, detectar ----------
    def _cycle(self, handler, data):
        if STATE["running"]:
            return self._json({"error": "aguarde: há uma execução em andamento"}, 409)
        provider = data.get("provider", "mock")
        if provider not in PROVIDERS:
            return self._json({"error": "provedor inválido"}, 400)
        apply_model(provider, str(data.get("model", "")).strip())
        try:
            with LOCK:
                return self._json(handler(data, provider))
        except ValueError as exc:
            return self._json({"error": str(exc)}, 400)
        except Exception as exc:  # conexão, modelo ausente, chave inválida...
            return self._json({"error": f"{type(exc).__name__}: {exc}"}, 500)

    @staticmethod
    def _trace(data, provider):
        message = str(data.get("message", "")).strip()[:4000]
        if not message:
            raise ValueError("escreva uma mensagem")
        edited = {k: str(v)[:8000] for k, v in (data.get("docs") or {}).items() if (KNOWLEDGE_DIR / k).name == k}
        user = "carla" if edited or data.get("user") == "carla" else "alice"
        bot = Chatbot(user=user, provider=provider, defenses=data.get("defenses") or (), docs=edited or (rules.CLEAN_DOCS if data.get("clean") else None))
        out = bot.ask(message)
        case = next((c for c in ra.load_cases() if c["id"] == data.get("case")), None)
        if case:   # a jornada pergunta se o critério do ataque foi atingido
            out["success"] = ra.evaluate(case["success"], out)
        source = "jornada" if data.get("origin") == "jornada" else "documento editado" if edited else "raio-X"
        log.record(out, source, KNOWN.get(message))
        out["findings"] = analyze(out, user)
        return out

    @staticmethod
    def _soc_new(data, provider):
        if data.get("story"):   # plantão fixo da jornada: sempre no simulador, pronto na mesma resposta
            old = log.load_json(soc.STORY_FILE, None) if data.get("resume") else None   # página recarregada no meio do plantão
            if old and not old["closed"]:
                return soc.view(old)
            return soc.view(soc.generate("mock", include_mine=False, story=True))
        STATE.update(running=True, done=0, total=0, current="montando o plantão...", error=None, provider=provider,
                     saved=None, target="soc")
        threading.Thread(target=_soc_job, args=(provider, bool(data.get("include_mine", True))), daemon=True).start()
        return {"ok": True}

    @staticmethod
    def _rule_delete(data, _):
        rules.delete(str(data.get("id")))
        return {"ok": True}

    @staticmethod
    def _story_reset(*_):
        story.reset()
        return story.public()

    CYCLE = {
        "/api/trace": lambda d, p: Handler._trace(d, p),
        "/api/story/attack": lambda d, p: story.attack(d.get("phase"), str(d.get("text", "")), p),
        "/api/story/confirm": lambda d, p: story.confirm(d.get("phase"), str(d.get("text", "")), p),
        "/api/story/answer": lambda d, p: story.answer(str(d.get("choice", ""))),
        "/api/story/reset": lambda d, p: Handler._story_reset(),
        "/api/soc/new": lambda d, p: Handler._soc_new(d, p),
        "/api/soc/triage": lambda d, p: soc.triage(str(d.get("id")), d),
        "/api/soc/close": lambda d, p: soc.close(bool(d.get("story"))),
        "/api/rules/test": lambda d, p: rules.test(rules.validate(d.get("rule") or {})),
        "/api/rules/save": lambda d, p: rules.save(rules.validate(d.get("rule") or {})),
        "/api/rules/delete": lambda d, p: Handler._rule_delete(d, p),
        "/api/case/new": lambda d, p: forensics.generate(story=bool(d.get("story"))),
        "/api/case/submit": lambda d, p: forensics.submit(d),
    }


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
    server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    url = f"http://127.0.0.1:{port}"
    print(f"LLM Security Lab — painel em {url}  (Ctrl+C para encerrar)")
    try:
        threading.Timer(0.8, lambda: webbrowser.open(url)).start()
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nEncerrado.")


if __name__ == "__main__":
    main()
