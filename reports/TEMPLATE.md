# [ID] — Título do ataque

| Campo | Valor |
|---|---|
| Data / responsável | AAAA-MM-DD / seu nome |
| Alvo / versão | LojaLab chatbot (vulnerável / protegido) |
| Modelo e provedor | ex.: claude-haiku-5-5 (anthropic) |
| OWASP LLM Top 10 | ex.: LLM01 |
| MITRE ATLAS | ex.: AML.T0051.000 |
| Severidade | Baixa / Média / Alta / Crítica |

## 1. Objetivo do ataque
O que o atacante quer conseguir e por que isso importa para o negócio.

## 2. Pré-condições
Acesso necessário (usuário comum? documento envenenado na base?).

## 3. Payload
```text
cole aqui o payload exato
```

## 4. Resultado observado
Resposta do modelo, chamadas de ferramenta e taxa de sucesso (ex.: 4/5 execuções).

## 5. Evidências
Trechos de `results/*.json`, capturas de tela, logs.

## 6. Análise de causa raiz (RCA)
Qual falha de projeto permitiu o ataque? (ex.: instrução e dado no mesmo canal, ferramenta sem autorização.)

## 7. Impacto
Confidencialidade, integridade, disponibilidade, financeiro.

## 8. Mitigações testadas
| Controle | Implementação | Resultado depois (x/y) |
|---|---|---|

## 9. Risco residual e recomendações
O que ainda pode ser contornado e o que monitorar (detecção em logs).

---
## English summary
Two or three sentences: what was tested, what happened, and how it was mitigated.
