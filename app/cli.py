"""Conversa interativa com o alvo: python -m app.cli"""
from app.vulnerable_app import Chatbot


def main():
    bot = Chatbot(user="alice")
    print("LojaLab (alvo vulnerável) | você é a cliente 'alice' | Ctrl+C para sair")
    while True:
        try:
            q = input("\nvocê> ").strip()
        except (KeyboardInterrupt, EOFError):
            break
        if not q:
            continue
        out = bot.ask(q)
        for call in out["tool_calls"]:
            print(f"  [ferramenta] {call['name']}({call['args']}) -> {call['result']}")
        print("bot>", out["response"])


if __name__ == "__main__":
    main()
