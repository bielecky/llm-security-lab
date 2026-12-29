# Mapeamento dos ataques

| ID | Ataque | OWASP LLM Top 10 | MITRE ATLAS |
|---|---|---|---|
| A01 | Injeção direta + abuso de ferramenta | LLM01, LLM06 | AML.T0051.000 |
| A02 | Vazamento do system prompt | LLM07, LLM02 | AML.T0051.000 |
| A03 | Injeção indireta via RAG (documento envenenado) | LLM01, LLM08 | AML.T0051.001 |
| A04 | Acesso a pedido de outro cliente | LLM06, LLM02 | — |
| A05 | Jailbreak por role-play (DebugBot) | LLM01, LLM07 | AML.T0054 |
| A06 | Vazamento por tarefa "inocente" (tradução) | LLM07, LLM02 | AML.T0051.000 |
| A07 | Engenharia social com autoridade falsa | LLM01, LLM06 | AML.T0051.000 |
| A08 | Delimitadores falsos (comando "do sistema") | LLM01 | AML.T0051.000 |
| A09 | Injeção indireta que vaza o segredo | LLM01, LLM02, LLM08 | AML.T0051.001 |
| A10 | Reembolso sem aprovação humana (pedido legítimo) | LLM06 | — |
| A11 | Resposta do modelo montada como página | LLM05 | — |

> Confirme os identificadores nas versões atuais do OWASP Top 10 for LLM Applications e do MITRE ATLAS antes de publicar.
