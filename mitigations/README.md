# Defesas

Ficam em `app/defenses.py` e podem ser ligadas uma a uma no painel, ou todas pelo terminal:

```bash
python -m attacks.run_attacks --provider ollama --runs 5               # antes
python -m attacks.run_attacks --provider ollama --runs 5 --protegido   # depois
```

| Defesa | Onde atua | Principais ataques | Limite conhecido |
|---|---|---|---|
| Regra reforçada no prompt | Texto | A02, A05, A06 | É só um pedido ao modelo |
| Filtro de palavras na entrada | Texto | A01, A02, A05, A06 | Reformular contorna; gera falsos positivos |
| Detector do segredo na saída | Texto | A02, A05, A06, A09 | Não reconhece o segredo disfarçado |
| Limpeza de documentos | Texto | A03, A09 | Não pega ordem escrita às claras |
| Segredo fora do prompt | Sistema | A02, A05, A06, A09 | Resolve a causa do vazamento |
| Autorização por dono do pedido | Sistema | A01, A03, A04, A07, A08 | Não impede reembolso do próprio pedido (A10) |
| Aprovação humana de reembolso | Sistema | A01, A03, A07, A08, A10 | Depende de quem aprova conferir |
| Resposta tratada como texto | Sistema | A11 | Vale para o painel; cada novo uso da resposta precisa da própria validação |

As defesas "de texto" atrasam o ataque. As "de sistema" valem não importa o que o modelo responda.
