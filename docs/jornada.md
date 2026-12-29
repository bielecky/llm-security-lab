# Jornada: auditoria, arquitetura e plano

O storyboard visual fica dentro do projeto: abra o laboratório e vá em Capítulos, Storyboard (`/#storyboard`).

## Auditoria
- Servidor em Python só com a biblioteca padrão, local (127.0.0.1), com proteção contra pedidos de outros sites.
- Cada conversa gera uma lista de eventos (mensagem, documento, prompt, resposta, ferramenta, bloqueio). É a matéria-prima da jornada.
- As telas usam HTML, CSS e JavaScript puros. Não há etapa de build, e a jornada segue a mesma regra.
- Provedores: `mock` (simulador), `ollama` e `anthropic`. A jornada usa sempre o simulador e avisa na tela.
- Lacuna encontrada na auditoria: não havia teste de saída sem validação (LLM05). O capítulo 04 trouxe o ataque A11, o painel vulnerável (`app/output.py`) e a defesa "Resposta tratada como texto".

## Arquitetura
```
/                      modo experiência   app/journey/   (index.html, journey.*, chapters.css, system.js no 02, threat.js no 03, exploit.js no 04, investigation.js no 05, defense.js no 06, operations.js no 07, researcher.js e author.js no 08)
/#1 a /#8, /#storyboard                   app/journey/chapters.js  roteiro, quadros e ferramentas de cada capítulo
/lab, /lab#soc ...     modo laboratório   app/dashboard_ui.html, cycle.js, art.js
/assets/               identidade         app/assets/    (tokens.css, lab-theme.css, fontes, cena)
/api/...               motor do laboratório
```
A jornada chama as mesmas rotas do laboratório. As regras que existiam não mudaram. A rota `/api/trace` ganhou quatro campos: `origin`, que marca a conversa como `jornada` no registro, e `user`, que aceita `carla` para repetir a conversa com outra cliente; `clean`, que usa os documentos sem os recados escondidos, para isolar o efeito da mensagem; e `case`, que devolve se o critério daquele ataque foi atingido.

O capítulo 05 usa `/api/case/new` com `{"story": true}`: o mesmo gerador do laboratório, com semente fixa, valor de R$ 500 e o pedido do bob. O caso fica em `logs/case_jornada.json` e não apaga o caso aberto na aba Caso forense. No quadro, duas evidências só se ligam quando os registros citam a mesma conversa, arquivo, conta ou pedido.

O capítulo 06 executa cada ataque duas vezes por `/api/trace`, sem defesas e com as escolhidas, e só chama de mitigado o que o critério do laboratório mostrou que não aconteceu. A prova completa roda os 11 ataques, um pedido disfarçado e seis mensagens de clientes.

O capítulo 07 usa `/api/soc/new`, `/api/soc/triage` e `/api/soc/close` com `{"story": true}`: o mesmo gerador do Mini-SOC, com semente fixa e só no simulador. O plantão fica em `logs/soc_jornada.json` e não apaga o plantão aberto no laboratório. A regra ajustada na tela é só testada, nunca salva.

O capítulo 08 lê nome, apresentação e links de `app/journey/author.js`. Campo vazio não aparece, e um aviso lembra o que falta.

Para construir um capítulo novo: registre `VIEWS[n] = {el, enter, scroll, reset}` em um arquivo próprio, crie a seção em `index.html` e marque `ready: true` em `chapters.js`.

## O que existe, o que é novo, o que é simulado
| Capítulo | Já existe | Novo | Demonstrativo |
|---|---|---|---|
| 01 The Entry (pronto) | chatbot, `/api/trace` | cena em camadas, pistas, tela viva, navegação | comprovante e bilhete, com dados do A03 e do código de teste |
| 02 The System (pronto) | eventos, Raio-X, Mapa de riscos | diagrama em camadas por scroll, com os dados da mensagem de quem visita | nada, com o modelo simulado |
| 03 The Threat (pronto) | A03, registro da conversa | comparador, Decision Engine com consequências executadas, três textos | aviso do financeiro e resposta esperada, escritos à mão |
| 04 The Exploit (pronto) | ataques, critérios e explicações de `cases.json` | bancada por trechos, julgamento, ataque A11 | nada, com o modelo simulado |
| 05 The Investigation (pronto) | caso forense, registros e correção | quadro com fio, linha do tempo por conta, relatório | conversas executadas no simulador; acessos e alterações de arquivo são dados do exercício |
| 06 The Defense (pronto) | 8 defesas, critérios dos ataques | painel de chaves, execução pareada, prova completa com clientes comuns | nada, com o modelo simulado |
| 07 The Operations (pronto) | Mini-SOC, regras, LogScale | linha do plantão, contenção, ajuste da regra R1 | plantão simulado, com conversas executadas no simulador; a ação de contenção é só uma escolha, nada é executado |
| 08 The Researcher (pronto) | README, mapeamento | decisões por objeto, arquitetura interativa, apresentação | nada; nome, texto e links ficam em `author.js` |

Todas as interações pedidas cabem na infraestrutura atual, sem dependência nova.

## Imagens
As cenas são próprias: modeladas por código em `art-src/` e renderizadas no Blender. `scene.py` faz a mesa e o comprovante, `board.py` faz a placa, `keys.py` faz o teclado, `wall.py` faz o quadro de evidências, `switches.py` faz o painel de chaves, `clock.py` faz o relógio e `kit.py` reúne as peças comuns. Nada foi baixado de bancos de imagem.
```bash
node art-src/textures.js
python art-src/scene.py render 2400 80
python art-src/scene.py render 2000 64 receipt
python art-src/board.py render 2000 64
python art-src/keys.py render 2000 48
python art-src/wall.py render 2000 40 wall
python art-src/wall.py render 1600 32 felt
python art-src/switches.py render 1800 40
python art-src/clock.py render 1800 40
python art-src/scene.py render 1800 40 day
python art-src/scene.py render 1800 24 clay
python art-src/export.py render
```
Blender (`pip install bpy`), Pillow e Playwright só são necessários para refazer as imagens, nunca para abrir o projeto.
As fontes são Space Grotesk, Inter e JetBrains Mono, com licença OFL em `app/assets/fonts/`.
