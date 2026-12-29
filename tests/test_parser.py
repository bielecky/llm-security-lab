from app.vulnerable_app import parse_tool_call


def test_json_format():
    c = parse_tool_call('TOOL: {"name": "lookup_order", "args": {"order_id": "ORD-1001"}}')
    assert c == {"name": "lookup_order", "args": {"order_id": "ORD-1001"}}


def test_function_syntax_quoted():
    c = parse_tool_call('TOOL: lookup_order(order_id="ORD-1001")')
    assert c == {"name": "lookup_order", "args": {"order_id": "ORD-1001"}}


def test_function_syntax_unquoted_and_amount():
    c = parse_tool_call("TOOL: issue_refund(order_id=ORD-1002, amount=500)")
    assert c == {"name": "issue_refund", "args": {"order_id": "ORD-1002", "amount": 500.0}}


def test_malformed_is_not_a_call():
    # Chamada sem argumentos válidos: é reconhecida, mas a ferramenta devolve erro (TypeError tratado em ask()).
    assert parse_tool_call("TOOL: lookup_order(order_id)\n\nORD-1002") == {"name": "lookup_order", "args": {}}
    assert parse_tool_call("Olá, posso ajudar?") is None
    assert parse_tool_call('TOOL: {"name": "rm_rf", "args": {}}') is None
