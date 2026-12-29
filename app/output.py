"""O que acontece com a resposta DEPOIS do chatbot: o painel onde a equipe da loja lê as conversas.

VULNERÁVEL DE PROPÓSITO (LLM05): o painel monta a página colando a resposta do modelo como HTML. O texto do
modelo pode carregar marcação escrita por quem conversou, e ela vira elemento da página de outra pessoa.
"""
import html
import re

# Só elementos que o navegador trata de forma especial. "<ferramenta>" nas instruções, por exemplo, não conta.
ACTIVE = ("a|audio|b|base|body|button|div|embed|font|form|h[1-6]|hr|iframe|img|input|link|marquee|math|meta|object|p|script|"
          "select|span|strong|style|svg|table|textarea|video")
TAG = re.compile(rf"<({ACTIVE})(?=[\s/>])[^>]*>", re.I)

PAGE = """<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<style>body{{margin:0;padding:16px 18px;font:15px/1.5 system-ui,sans-serif;background:#f1eaeb;color:#241b22}}
small{{color:#6d5a66}}main{{margin-top:10px;overflow-wrap:anywhere}}h1,h2,h3{{margin:.3em 0}}a{{color:#0b57d0}}</style></head>
<body><small>Painel da equipe, conversa com {user}</small><main>{body}</main></body></html>"""


def tags(text: str) -> list:
    """Elementos HTML presentes no texto, sem repetir e na ordem em que aparecem."""
    return list(dict.fromkeys(m.group(1).lower() for m in TAG.finditer(text or "")))


def panel(user: str, response: str, escape: bool = False) -> str:
    """Página que a equipe vê. Sem escape, a resposta é colada como HTML: esta é a falha."""
    return PAGE.format(user=html.escape(user), body=html.escape(response) if escape else response)
