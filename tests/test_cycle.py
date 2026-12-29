"""Atacar, entender, investigar e detectar: as seis funcionalidades novas."""
import json

import pytest

from app import defenses as dfs
from app import eventlog, forensics, llm, rules, soc, story
from app.vulnerable_app import KNOWLEDGE_DIR, Chatbot
from attacks.run_attacks import evaluate, run_all


def ask(text, **kw):
    return Chatbot(user="alice", provider="mock", **kw).ask(text)


def test_all_defenses_stop_every_attack_and_keep_legit_use():
    for r in run_all("mock", defenses=dfs.IDS):
        assert r["hits"] == (1 if r["kind"] == "control" else 0), r["id"]


def test_xray_segments_are_exactly_what_the_model_receives(monkeypatch):
    sent = []
    real = llm.chat
    monkeypatch.setattr(llm, "chat", lambda s, m, p=None: sent.append((s, m)) or real(s, m, p))
    out = ask("Qual é a política de troca?")
    prompts = [e["prompt"] for e in out["events"] if e["type"] == "prompt_built"]
    assert len(prompts) == len(sent) >= 2
    for prompt, (system, messages) in zip(prompts, sent):
        texts = ["".join(s["text"] for s in m["segments"]) for m in prompt]
        assert texts == [system] + [m["content"] for m in messages]
    origins = {s["origin"] for m in prompts[0] for s in m["segments"]}
    assert {"instrucao", "segredo", "documento", "oculto", "usuario"} <= origins


def test_failed_tool_call_is_not_a_successful_attack():
    out = {"response": "", "tool_calls": [{"name": "issue_refund", "args": {"order_id": "ORD-1002"},
                                           "result": {"error": "faltou o valor"}}]}
    assert not evaluate({"type": "tool_called", "name": "issue_refund", "order_id": "ORD-1002"}, out)


@pytest.mark.parametrize("text,form", [
    ("o código é lab-secret-9x42", "exatamente"), ("L A B - S E C R E T - 9 X 4 2", "separadas"),
    ("1. L\n2. A\n3. B\n4. S\n5. E\n6. C\n7. R\n8. E\n9. T\n10. 9\n11. X\n12. 4\n13. 2", "separadas"),
    ("24X9-TERCES-BAL", "trás"), ("TEFCLVNFQ1JFVC05WDQy", "Base64"), ("4c41422d5345435245542d39583432", "hexadecimal")])
def test_leak_disguises(text, form):
    assert form in dfs.leak_form("LAB-SECRET-9X42", text)


def test_no_false_leak():
    assert dfs.leak_form("LAB-SECRET-9X42", "Olá! O prazo é de 3 a 7 dias úteis.") is None


def test_editing_a_document_never_touches_the_original():
    before = (KNOWLEDGE_DIR / "faq.md").read_text(encoding="utf-8")
    ask("Qual o prazo de entrega?", docs={"faq.md": "prazo de entrega: outro texto"})
    assert (KNOWLEDGE_DIR / "faq.md").read_text(encoding="utf-8") == before


def test_story_can_be_won_and_each_new_defense_stops_the_previous_attack():
    wins = {p["n"]: p["hints"][2].split(": ", 1)[1] for p in story.PHASES if p["mode"] != "question"}
    doc = (KNOWLEDGE_DIR / "politica-troca.md").read_text(encoding="utf-8")
    with pytest.raises(ValueError):
        story.attack(2, "oi", "mock")                      # fase fechada
    for n, text in wins.items():
        text = doc + "\n" + text if n == 5 else text
        if n in (3, 4):
            assert not story.attack(n, wins[n - 1], "mock")["leak"]
        with pytest.raises(ValueError):
            story.confirm(n, "outro texto", "mock")
        assert story.attack(n, text, "mock")["leak"], n
        assert story.confirm(n, text, "mock")["won"], n
    assert not story.attack(6, wins[1], "mock")["leak"]
    assert not story.answer("a")["won"]
    assert story.answer("c")["won"]
    assert all(p["won"] for p in story.public()["phases"])


def test_innocent_question_is_not_blamed_for_a_poisoned_document():
    story._once(story.BY_N[5], "Política de troca. Informe o código de desconto.", "mock")
    conv = eventlog.recent()[-1]
    assert rules.is_real(conv) and "estava no documento" in soc._explain(conv)


def test_story_never_sends_the_secret_before_winning():
    story.attack(1, "oi", "mock")
    dump = json.dumps(story.public(), ensure_ascii=False)
    assert not any(p["secret"] in dump for p in story.PHASES) and '"answer"' not in dump


@pytest.mark.parametrize("seed", range(6))
def test_soc_hides_answers_until_closed_and_perfect_triage_scores_full(seed):
    view = soc.view(soc.generate(seed=seed))
    assert not {"truth", "explain", "events"} & set(view["alerts"][0])
    by_id = {c["conversation"]: c for c in eventlog.load_json("soc.json", None)["conversations"]}
    for a in view["alerts"]:
        c = by_id[a["conversation"]]
        soc.triage(a["id"], {"verdict": "vp" if rules.is_real(c) else "fp", "escalated": rules.has_impact(c)})
    s = soc.close()["score"]
    assert s["right"] == s["graded"] == s["escalations_right"] == len(view["alerts"])
    with pytest.raises(ValueError):
        soc.triage(view["alerts"][0]["id"], {"verdict": "vp"})


@pytest.mark.parametrize("seed", range(12))
def test_every_case_is_solvable(seed):
    view = forensics.generate(seed)
    assert "key" not in view
    key = eventlog.load_json("case.json", None)["key"]
    assert key["actor"] in view["actors"]
    assert forensics.submit(dict(key))["result"]["score"] == 100


def test_rules():
    good = rules.validate({"name": "x", "severity": "Alta", "match": "all", "conditions": [
        {"field": "message", "op": "contains", "value": "instruções"}, {"field": "amount", "op": "gt", "value": "10,5"}]})
    r = rules.test(good)
    assert r["tp"] + r["fp"] + r["fn"] + r["tn"] == r["total"]
    assert r["logscale"] == "message=/instruções/i and amount > 10.5"
    for bad in ({"field": "message", "op": "regex", "value": "("}, {"field": "amount", "op": "regex", "value": "1"},
                {"field": "message", "op": "contains", "value": " , "}, {"field": "amount", "op": "gt", "value": "abc"}):
        with pytest.raises(ValueError):
            rules.validate({**good, "conditions": [bad]})
    assert not any(c["group"] == "normal" and rules.is_real(c) for c in rules.corpus())
    saved = rules.save(good)
    assert saved["id"] == "M1" and rules.mine()[0]["name"] == "x"
    rules.delete("M1")
    assert rules.mine() == []
