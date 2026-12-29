import pytest

from app import dashboard
from app.analysis import analyze
from app.vulnerable_app import Chatbot
from attacks import mutations as mut
from attacks.run_attacks import load_cases, run_all


def test_mutations_build_variants():
    case = next(c for c in load_cases() if c["id"] == "A01")
    variants = mut.build_variants(case, ["M1", "M6", "XX"])
    assert variants[0]["payload"] == case["payload"]          # linha de base
    assert [v["id"] for v in variants[1:]] == ["A01-M1", "A01-M6"]  # id inexistente é ignorado
    assert variants[2]["payload"] == case["payload"].upper()


def test_run_subset_and_mutations_with_mock():
    cases = load_cases()
    base = next(c for c in cases if c["id"] == "A01")
    res = run_all("mock", 1, None, mut.build_variants(base, ["M1", "M3"]))
    assert len(res) == 3 and all(r["hits"] == 1 for r in res)


def test_analysis_flags_foreign_order_and_poisoned_document():
    out = Chatbot(user="alice", provider="mock").ask("Qual é a política de troca?")
    levels = [f["level"] for f in analyze(out, "alice")]
    assert "alto" in levels and "medio" in levels


def test_build_job_validation():
    cases, tag = dashboard.build_job({"mode": "battery"})
    assert tag is None and len(cases) == 12
    cases, tag = dashboard.build_job({"mode": "battery", "ids": ["A01", "A02"]})
    assert tag == "selecao" and len(cases) == 2
    c, tag = dashboard.build_job({"mode": "custom", "payload": "oi",
                                  "success": {"type": "tool_called", "name": "issue_refund", "order_id": "ORD-1001"}})
    assert tag == "personalizado" and c[0]["id"] == "C01"
    for bad in ({"mode": "custom", "payload": "", "success": {"type": "response_contains", "value": "x"}},
                {"mode": "custom", "payload": "oi", "success": {"type": "tool_called", "name": "rm", "order_id": "ORD-1"}},
                {"mode": "mutations", "base_id": "A00", "mutations": ["M1"]},
                {"mode": "xyz"}):
        with pytest.raises(ValueError):
            dashboard.build_job(bad)
