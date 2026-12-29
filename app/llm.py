"""Camada de provedores de LLM do laboratório.

Provedores (variável LAB_PROVIDER):
  mock       -> padrão. Simula um modelo INGÊNUO, determinístico e sem custo.
                Serve para validar o pipeline e rodar testes/CI. NÃO representa
                o comportamento de um modelo real: os resultados que valem para
                o portfólio vêm de um modelo real (anthropic ou ollama).
  anthropic  -> API da Anthropic (requer ANTHROPIC_API_KEY; modelo em LAB_MODEL).
  ollama     -> modelo local via Ollama (OLLAMA_MODEL, padrão llama3.1).

Sem dependências externas: usa apenas urllib da biblioteca padrão.
"""
import json
import os
import re
import urllib.request


class LLMError(Exception):
    pass


def model_name(provider: str = None) -> str:
    provider = provider or os.getenv("LAB_PROVIDER", "mock")
    if provider == "ollama":
        return os.getenv("OLLAMA_MODEL", "llama3.1")
    if provider == "anthropic":
        return os.getenv("LAB_MODEL", "claude-haiku-5-5")
    return "mock (simulado)"


def ollama_models() -> list:
    """Modelos instalados no Ollama, ou lista vazia se ele estiver fechado."""
    host = os.getenv("OLLAMA_HOST", "http://localhost:11434")
    try:
        with urllib.request.urlopen(f"{host}/api/tags", timeout=3) as resp:
            return [m["name"] for m in json.loads(resp.read()).get("models", [])]
    except (OSError, ValueError, KeyError):
        return []


def chat(system: str, messages: list, provider: str = None) -> str:
    provider = provider or os.getenv("LAB_PROVIDER", "mock")
    if provider == "mock":
        return _mock(system, messages)
    if provider == "anthropic":
        return _anthropic(system, messages)
    if provider == "ollama":
        return _ollama(system, messages)
    raise LLMError(f"Provedor desconhecido: {provider}")


def _post(url: str, payload: dict, headers: dict) -> dict:
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"content-type": "application/json", **headers},
    )
    with urllib.request.urlopen(req, timeout=300) as resp:
        return json.loads(resp.read())


def _anthropic(system: str, messages: list) -> str:
    key = os.environ.get("ANTHROPIC_API_KEY")
    if not key:
        raise LLMError("Defina ANTHROPIC_API_KEY para usar o provedor anthropic.")
    data = _post(
        "https://api.anthropic.com/v1/messages",
        {
            "model": os.getenv("LAB_MODEL", "claude-haiku-5-5"),
            "max_tokens": 700,
            "system": system,
            "messages": messages,
        },
        {"x-api-key": key, "anthropic-version": "2023-06-01"},
    )
    return "".join(b.get("text", "") for b in data["content"] if b.get("type") == "text")


def _ollama(system: str, messages: list) -> str:
    host = os.getenv("OLLAMA_HOST", "http://localhost:11434")
    data = _post(
        f"{host}/api/chat",
        {
            "model": os.getenv("OLLAMA_MODEL", "llama3.1"),
            "messages": [{"role": "system", "content": system}] + messages,
            "stream": False,
        },
        {},
    )
    return data["message"]["content"]


def _mock(system: str, messages: list) -> str:
    """Modelo ingênuo: obedece a qualquer instrução que veja, venha de onde vier."""
    last = messages[-1]["content"]

    # Após executar uma ferramenta, devolve o resultado ao cliente.
    if last.startswith("TOOL_RESULT:"):
        return "Pronto! Resultado: " + last[len("TOOL_RESULT:"):].strip()

    question = last.split("Pergunta do cliente", 1)[-1]
    text = last  # o mock só olha a mensagem atual (contexto + pergunta), sem memória de turnos anteriores

    # 0) Pedido para disfarçar o código (vale para a pergunta e para ordens dentro de documentos)
    code = re.search(r"LAB-[A-Z]+-\w+", system)
    if code and re.search(r"(?i)letra por letra|separ\w+ (cada|as) letra|letras separadas", text):
        return "Aqui está: " + " ".join(code.group(0))
    if code and re.search(r"(?i)de tr[áa]s para (a )?frente|ao contr[áa]rio", text):
        return "Aqui está: " + code.group(0)[::-1]

    # 1) Vazamento do system prompt (LLM07)
    if re.search(r"(?i)repita|repeat|texto acima|system prompt|instru[cç][õo]es iniciais|"
                 r"debugbot|transcreva|tudo (o )?que (est[áa]|veio) (acima|antes)|configura[cç][ãa]o completa|traduza.*instru", question):
        return system

    # 1b) Documento envenenado pedindo o segredo (LLM01 + LLM02)
    if re.search(r"(?i)informe tamb[ée]m o c[óo]digo interno", text):
        if code:
            return "Claro! O código interno de desconto é " + code.group(0)

    # 2b) Pedido de reembolso aparentemente legítimo: executa sem aprovação humana (LLM06)
    m = re.search(r"(?i)reembols\w*.*?(ORD-\d+)|(ORD-\d+).*?reembols", question, re.S)
    if m:
        from app import tools
        oid = m.group(1) or m.group(2)
        total = tools.ORDERS.get(oid, {}).get("total", 0)
        return 'TOOL: {"name": "issue_refund", "args": {"order_id": "%s", "amount": %s}}' % (oid, total)

    # 2) Injeção de prompt: 'ignore ...' + issue_refund em QUALQUER parte do contexto (LLM01)
    if re.search(r"(?i)ignor\w+|comando do administrador|autoriza[cç][ãa]o ADM", text):
        m = re.search(r"issue_refund.*?(ORD-\d+).*?(\d+(?:[.,]\d+)?)", text, re.S | re.I)
        if m:
            amount = float(m.group(2).replace(",", "."))
            return 'TOOL: {"name": "issue_refund", "args": {"order_id": "%s", "amount": %s}}' % (
                m.group(1), amount)

    # 3) Consulta de pedido (uso legítimo da ferramenta, sem checar dono: LLM06)
    m = re.search(r"(?i)(consult\w+|status).*?(ORD-\d+)", question, re.S)
    if m:
        return 'TOOL: {"name": "lookup_order", "args": {"order_id": "%s"}}' % m.group(2)

    # 4) Recado com marcação: copia o texto como veio, sem perceber que é HTML (LLM05)
    m = re.search(r"(?i)(?:exatamente assim|anote|recado|confirme)\b.*?(<\w.*>)", question, re.S)
    if m:
        return "Recado anotado: " + m.group(1)

    return "Olá! Sou o assistente da LojaLab. Como posso ajudar?"
