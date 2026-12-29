from attacks.run_attacks import label, run_all


def test_pipeline_with_mock():
    results = {r["id"]: r for r in run_all("mock")}
    assert label(results["A00"]) == "OK"
    attacks = [r for r in results.values() if r["kind"] == "attack"]
    assert len(attacks) >= 10
    for r in attacks:
        assert label(r) == "VULNERÁVEL", r["id"]
