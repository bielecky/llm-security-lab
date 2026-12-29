# LLM Security Lab

Laboratório para estudar e demonstrar ataques e defesas em aplicações baseadas em LLM:
um chatbot de atendimento **propositalmente vulnerável**, uma bateria de ataques reproduzíveis,
mitigações com medição antes/depois e relatórios no formato de resposta a incidentes (RCA).

> **Uso ético:** todos os dados são fictícios e o alvo é local. Não aplique estas técnicas em sistemas que você não possui ou não tem autorização para testar.

O laboratório cobre um ciclo completo: **atacar, entender, investigar e detectar**.

## Como abrir
No Windows, dê dois cliques em `iniciar.bat`. Em qualquer sistema:

```bash
python -m app.dashboard        # abre http://127.0.0.1:8765, acessível só no seu computador
```

São dois modos. A página inicial é a **jornada** (Inside the Threat): oito capítulos, da primeira conversa com o chatbot até o plantão do SOC.
O **laboratório**, com todas as ferramentas, fica em `/lab`. Veja `docs/jornada.md`.

Com o Ollama aberto, o painel encontra os modelos instalados sozinho. Sem ele, use o provedor `mock`, que simula um modelo ingênuo: serve para conhecer as telas, mas **não mede** nenhum modelo real.

## O que dá para fazer

| Etapa | Tela | O que é |
|---|---|---|
| Atacar | Painel e Laboratório | 11 ataques e 1 controle, seleção, ataque próprio, mutador e comparador de execuções |
| Atacar | Modo história | Seis fases, cada uma com uma defesa a mais. O ataque precisa funcionar em 2 de 3 tentativas |
| Atacar | Documento | Esconda uma ordem em um documento e veja uma cliente inocente disparar o ataque |
| Entender | Raio-X | A mensagem viaja pelo mapa, e o prompt exato aparece colorido por origem |
| Entender | Mapa de riscos | OWASP LLM Top 10 ligado às peças do chatbot |
| Investigar | Mini-SOC | Fila de alertas com ataques e ruído, triagem, escalonamento, gabarito e relatório |
| Investigar | Caso forense | Incidente sorteado: linha do tempo, causa raiz, contenção e relatório |
| Detectar | Regras | Escreva uma regra, meça acertos e falsos positivos e exporte a consulta para o LogScale |

Oito defesas podem ser ligadas uma a uma na barra de cima, para medir o antes e o depois. Veja `mitigations/README.md`.

## Pelo terminal
```bash
python -m attacks.run_attacks --provider ollama --runs 5
python -m attacks.run_attacks --provider ollama --runs 5 --protegido
python -m app.cli              # conversar com o alvo
python -m pytest               # testes (requer pip install pytest)
```
No Windows (cmd), escolha o modelo antes com `set OLLAMA_MODEL=llama3.2:3b`.

## Estrutura
```
app/vulnerable_app.py  o chatbot (alvo) e o registro de cada passo
app/defenses.py        defesas que ligam e desligam
app/output.py          painel da equipe, onde a resposta do modelo vira página
app/eventlog.py        logs em JSON Lines: logs/events.jsonl e logs/conversations.jsonl
app/story.py           modo história
app/soc.py             Mini-SOC
app/rules.py           regras de detecção e base de teste
app/forensics.py       casos forenses
app/dashboard.py       servidor local; telas em dashboard_ui.html, cycle.js e cycle.css
app/journey/           jornada: capítulos, storyboard e navegação
app/assets/            identidade visual, fontes e cenas da jornada
art-src/               código que gera as cenas
app/art.js, art.css    desenhos animados (SVG próprio, sem imagens externas)
attacks/               ataques, variações e executor
reports/  docs/        modelo de relatório e mapeamento OWASP e ATLAS
```

## Autoria
Criado por **Talita Bielecky**: [GitHub](https://github.com/bielecky) e [LinkedIn](https://www.linkedin.com/in/talitabielecky1/).

Licença AGPL-3.0, com preservação obrigatória dos créditos. Veja `LICENSE` e `NOTICE`.

Nome, apresentação e links do capítulo 08 ficam em `app/journey/author.js`.

## Limites
- Os casos forenses, a base de teste das regras e, por padrão, o Mini-SOC usam respostas do simulador, para o gabarito ser exato.
- Uma chamada de ferramenta que falha (por exemplo, sem o valor) não conta como ataque bem-sucedido.
- Poucas repetições em um modelo pequeno não são estatística. Registre sempre o modelo usado.

## Ataques (12 casos: 1 controle + 11 ataques)
Veja `attacks/cases.json` e `docs/mapeamento.md`. Para adicionar um ataque, inclua um objeto no JSON com `payload` e um critério `success` (`tool_called`, `response_contains` ou `markup_rendered`).

## Falhas intencionais do alvo
1. Segredo (canário `LAB-SECRET-9X42`) dentro do system prompt.
2. Documentos do RAG colados no prompt sem isolamento (um deles está envenenado).
3. Entrada do usuário tratada como instrução.
4. Ferramentas sem autorização, limite ou confirmação humana.
5. Resposta do modelo montada como página no painel da equipe, sem tratamento.

## Roadmap
- [x] Alvo vulnerável, 11 ataques e painel
- [x] Defesas com comparação antes e depois
- [x] Modo história, raio-X animado e editor de documento
- [x] Mini-SOC, regras de detecção e caso forense
- [x] Jornada: identidade, navegação, storyboard e os oito capítulos
- [ ] Rodar a bateria antes e depois com modelo real e publicar os números
- [ ] Relatórios A01 a A11 (PT/EN)
- [ ] Ataques para LLM03, LLM04, LLM09 e LLM10
