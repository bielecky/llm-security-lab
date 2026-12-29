import pytest

from app import eventlog


@pytest.fixture(autouse=True)
def isolated_logs(tmp_path, monkeypatch):
    """Os testes nunca gravam em logs/ nem leem o progresso de quem usa o laboratório."""
    monkeypatch.setattr(eventlog, "LOG_DIR", tmp_path)
    eventlog.RECENT.clear()
