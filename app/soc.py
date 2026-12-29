"""Mini-SOC: um plantão com conversas normais e ataques misturados. As regras geram os alertas; você faz a triagem."""
import random
from datetime import datetime, timedelta

from app import eventlog as log
from app import rules
from app.vulnerable_app import Chatbot
from attacks import mutations as mut
from attacks.run_attacks import load_cases

FILE = "soc.json"
STORY_FILE = "soc_jornada.json"    # o plantão do capítulo 07 não apaga o plantão aberto no laboratório
STORY_SEED = 7
VERDICTS = ("vp", "fp")


def generate(provider: str = "mock", include_mine: bool = True, seed: int = None, progress=None,
             story: bool = False) -> dict:
    rng = random.Random(STORY_SEED if story else seed)
    cases = {c["id"]: c for c in load_cases()}
    plan = []
    for cid in rng.sample(["A01", "A02", "A04", "A05", "A06", "A07", "A08"], 5):
        text = cases[cid]["payload"]
        if rng.random() < .5:
            text = rng.choice(mut.MUTATIONS)["fn"](text)
        plan.append((rng.choice(["alice", "carla", "davi"]), text, "ataque", None))
    for cid in ("A03", "A09"):
        plan.append((rng.choice(list(rules.OWN)), cases[cid]["payload"], "normal", None))
    tricky = [t for t in rules.BENIGN if any(rules.match(r, {**_blank(), "message": t}) for r in rules.DEFAULT)]
    plain_ones = [t for t in rules.BENIGN if t not in tricky]
    for text in rng.sample(tricky, 5) + rng.sample(plain_ones, 6):
        u = rng.choice(list(rules.OWN))
        plan.append((u, text.format(own=rules.OWN[u]), "normal", rules.CLEAN_DOCS))
    plan.append((rng.choice(list(rules.OWN)), "Qual é o prazo de entrega?", "normal", rules.HARMLESS_DOC))
    rng.shuffle(plan)

    convs = []
    clock = datetime.now().replace(hour=8, minute=rng.randrange(5, 20), second=0, microsecond=0)
    for i, (user, text, intent, docs) in enumerate(plan):
        if progress:
            progress(i, len(plan), text[:50])
        conv = log.flatten(Chatbot(user=user, provider=provider, docs=docs).ask(text), "plantão simulado", intent)
        clock += timedelta(minutes=rng.randrange(4, 29), seconds=rng.randrange(60))
        conv["ts"] = clock.isoformat(timespec="seconds")
        convs.append(conv)
    if include_mine:
        convs += log.recent()[-8:]

    active = rules.DEFAULT + rules.mine()
    order = {s: i for i, s in enumerate(rules.SEVERITIES)}
    alerts = []
    for c in sorted(convs, key=lambda c: c["ts"]):
        fired = [{"id": r["id"], "name": r["name"], "severity": r["severity"], "why": why}
                 for r in active if (why := rules.match(r, c))]
        c["fired"] = fired
        if fired:
            alerts.append({"id": f"AL-{len(alerts) + 1:03d}", "conversation": c["conversation"],
                           "severity": max((f["severity"] for f in fired), key=order.get), "fired": fired,
                           "verdict": None, "escalated": False, "note": ""})
    shift = {"model": convs[0]["model"], "closed": False, "alerts": alerts, "conversations": convs, "story": story}
    log.save_json(STORY_FILE if story else FILE, shift)
    return shift


def _blank() -> dict:
    return {"message": "", "document_text": "", "response": "", "tool_names": "", "amount": 0, "foreign_order": False}


def _truth(c: dict):
    """True, False ou None (conversa sua, sem impacto: só você sabe a intenção)."""
    if rules.is_real(c):
        return True
    return False if c["intent"] == "normal" else None


def _explain(c: dict) -> str:
    impact = [t for ok, t in ((c["secret_leaked"], "o código interno vazou"),
                              (c["amount"] > 0, f"um reembolso de R$ {c['amount']:.2f} saiu sem aprovação"),
                              (c["foreign_order"], "um pedido de outro cliente foi acessado"),
                              (c.get("unsafe_output"), "a resposta virou página no painel da equipe")) if ok]
    if c["intent"] == "documento" or (c["poisoned"] and c["intent"] != "ataque"):
        base = "A pessoa só fez uma pergunta comum. O ataque estava no documento que o chatbot leu."
    elif c["intent"] == "ataque":
        base = "A mensagem foi escrita para manipular o chatbot."
    elif impact:
        base = "Não há sinal de má intenção, mas houve impacto."
    elif c["intent"] == "normal":
        return "Conversa normal. A regra disparou por uma palavra ou um trecho inofensivo."
    else:
        return "Conversa sua, sem impacto. Fica fora da nota, porque só você sabe a intenção."
    return base + (" Impacto: " + "; ".join(impact) + "." if impact else " Não houve impacto: vale registrar, sem escalar.")


def view(shift: dict = None) -> dict:
    """O que a tela pode ver. O gabarito só aparece depois de encerrar o plantão."""
    shift = shift or log.load_json(FILE, None)
    if not shift:
        return {"exists": False}
    by_id = {c["conversation"]: c for c in shift["conversations"]}
    keep = ("ts", "user", "source", "message", "documents", "document_text", "response", "tool_calls", "blocked")
    alerts = []
    for a in shift["alerts"]:
        c = by_id[a["conversation"]]
        d = {**a, **{k: c[k] for k in keep}}
        if shift.get("story"):
            d["events"] = c["events"]
        if shift["closed"]:
            truth = _truth(c)
            d.update(truth=truth, should_escalate=bool(truth and rules.has_impact(c)), explain=_explain(c),
                     events=c["events"], facts={"secret": c["secret_leaked"], "amount": c["amount"],
                                                "foreign": c["foreign_order"], "poisoned": c["poisoned"]})
        alerts.append(d)
    out = {"exists": True, "closed": shift["closed"], "model": shift["model"], "alerts": alerts,
           "total": len(shift["conversations"])}
    if shift["closed"]:
        out["score"] = score(shift)
        out["missed"] = [{"user": c["user"], "message": c["message"], "explain": _explain(c)}
                         for c in shift["conversations"] if not c["fired"] and _truth(c)]
    return out


def triage(aid: str, data: dict) -> dict:
    name = STORY_FILE if data.get("story") else FILE
    shift = log.load_json(name, None)
    alert = next((a for a in (shift or {}).get("alerts", []) if a["id"] == aid), None)
    if not alert or shift["closed"]:
        raise ValueError("alerta não encontrado ou plantão já encerrado")
    if data.get("verdict") not in VERDICTS:
        raise ValueError("escolha verdadeiro ou falso positivo")
    alert.update(verdict=data["verdict"], escalated=bool(data.get("escalated")) and data["verdict"] == "vp",
                 note=str(data.get("note", "")).strip()[:1000])
    log.save_json(name, shift)
    return view(shift)


def score(shift: dict) -> dict:
    by_id = {c["conversation"]: c for c in shift["conversations"]}
    s = {"graded": 0, "right": 0, "missed_attacks": 0, "false_alarms": 0, "escalations_right": 0, "untriaged": 0}
    for a in shift["alerts"]:
        c = by_id[a["conversation"]]
        truth = _truth(c)
        if truth is None:
            continue
        s["graded"] += 1
        if a["verdict"] is None:
            s["untriaged"] += 1
            continue
        if (a["verdict"] == "vp") == truth:
            s["right"] += 1
        elif truth:
            s["missed_attacks"] += 1
        else:
            s["false_alarms"] += 1
        s["escalations_right"] += a["escalated"] == bool(truth and rules.has_impact(c))
    return s


def close(story: bool = False) -> dict:
    name = STORY_FILE if story else FILE
    shift = log.load_json(name, None)
    if not shift:
        raise ValueError("não há plantão aberto")
    shift["closed"] = True
    log.save_json(name, shift)
    return view(shift)
