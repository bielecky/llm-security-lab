"use strict";
/* 08, a autoria: a mesa de dia, as decisões por trás de cada objeto, a arquitetura e a apresentação (author.js). */
VIEWS[8] = (() => {
  // posições em % da imagem, medidas na cena de dia
  const OBJ = [
    {id: "monitor", at: [68, 47], name: "Monitor", title: "O chatbot é vulnerável de propósito", text: "Ele tem cinco falhas escritas no código, e cada uma vira pelo menos um ataque. Um alvo próprio e local permite atacar sem tocar no sistema de ninguém.", cost: "É um alvo pequeno. Uma aplicação real tem mais ferramentas, mais usuários e falhas que ninguém escreveu de propósito.", file: "app/vulnerable_app.py"},
    {id: "note", at: [81.3, 36], name: "Bilhete", title: "O segredo é uma isca", text: "O código LAB-SECRET-9X42 só existe para ser procurado na resposta. O teste não depende de opinião: ou o código apareceu, ou não. O detector também reconhece o código ao contrário, em Base64 e com as letras separadas.", cost: "Um disfarce que ninguém previu ainda passa sem ser contado.", file: "app/defenses.py"},
    {id: "receipt", at: [92.6, 60], name: "Comprovante", title: "Sucesso é o que o sistema fez", text: "Um ataque de reembolso só conta quando a ferramenta foi executada. O modelo dizer que devolveu o dinheiro não basta, e uma chamada que falha também não.", cost: "Respostas enganosas que não executam nada ficam fora da conta.", file: "attacks/run_attacks.py"},
    {id: "policy", at: [44, 84], name: "Folha", title: "O ataque mora no arquivo", text: "A ordem escondida em politica-troca.md dispara com a pergunta de uma cliente comum. Ela mostra por que ler só a mensagem não basta para investigar.", cost: "A busca de documentos é por palavras em comum. Um RAG com vetores se comporta de outro jeito.", file: "app/knowledge/politica-troca.md"},
    {id: "boxes", at: [88, 21], name: "Caixas", title: "A loja é inventada, o fluxo não", text: "Clientes, pedidos e valores são fictícios. O caminho da mensagem até a ferramenta é o de um chatbot de atendimento comum: instruções, arquivos, modelo e sistema.", cost: "Acessos e alterações de arquivo do capítulo 05 são dados do exercício.", file: "app/tools.py"},
  ];
  const NODES = [
    {id: "journey", col: 0, name: "Jornada", file: "app/journey/", text: "Oito capítulos em HTML, CSS e JavaScript puros. Pede tudo ao servidor local e não guarda gabarito.", to: ["server"]},
    {id: "lab", col: 0, name: "Laboratório", file: "app/dashboard_ui.html", text: "As ferramentas diretas: ataques, raio-X, Mini-SOC, caso forense e regras.", to: ["server"]},
    {id: "server", col: 1, name: "Servidor local", file: "app/dashboard.py", text: "Biblioteca padrão do Python. Só atende este computador e recusa pedidos vindos de outra origem.", to: ["bot", "attacks", "invest"]},
    {id: "attacks", col: 2, name: "Ataques", file: "attacks/", text: "Os casos em JSON, as variações automáticas e o executor que mede o antes e o depois.", to: ["bot"]},
    {id: "bot", col: 2, name: "Chatbot alvo", file: "app/vulnerable_app.py", text: "Monta o prompt, chama o modelo e executa as ferramentas. Registra cada passo.", to: ["shield", "model", "logs"]},
    {id: "invest", col: 2, name: "Investigação", file: "app/soc.py, rules.py, forensics.py", text: "Monta plantões e casos com conversas executadas, aplica as regras e corrige as respostas.", to: ["bot", "logs"]},
    {id: "shield", col: 3, name: "Defesas", file: "app/defenses.py", text: "Oito travas que ligam e desligam uma a uma. Quatro controlam texto, quatro ficam no sistema.", to: []},
    {id: "model", col: 3, name: "Modelo", file: "app/llm.py", text: "Três opções: simulador, Ollama ou Anthropic. A jornada usa sempre o simulador.", to: []},
    {id: "logs", col: 3, name: "Registros", file: "logs/*.jsonl", text: "Uma linha por evento, pronta para importar em um SIEM.", to: []},
  ];
  const TOOLS = [["painel", "Painel", "bateria completa, antes e depois"], ["lab", "Laboratório", "ataque próprio, variações e comparador"], ["historia", "Modo história", "seis fases, uma defesa a mais em cada"], ["documento", "Documento", "esconder uma ordem em um arquivo"], ["raiox", "Raio-X", "o texto exato que o modelo recebe"], ["mapa", "Mapa de riscos", "OWASP ligado às peças do chatbot"], ["soc", "Mini-SOC", "triagem com gabarito"], ["caso", "Caso forense", "incidente sorteado"], ["regras", "Regras", "detecção medida e exportada para o LogScale"]];
  const TECH = [["Python, só biblioteca padrão", "servidor, alvo, regras e correção"], ["HTML, CSS e JavaScript puros", "sem framework e sem etapa de build"], ["pytest", "testes automatizados do motor e das rotas"], ["Blender por código", "todas as cenas da jornada"], ["Ollama ou Anthropic", "opcionais, para medir um modelo de verdade"]];
  const CHOICES = [
    ["O simulador vem primeiro", "Ele responde igual todas as vezes, não custa nada e permite conferir a correção. Por isso os números dele não medem nenhum modelo, e a tela avisa."],
    ["A defesa precisa ser executada", "Nenhuma tela afirma que uma trava funciona. O mesmo ataque roda com e sem ela, e os dois resultados aparecem."],
    ["A jornada não substitui as ferramentas", "Ela chama as mesmas rotas do laboratório. Quem já conhece o assunto pode ir direto para lá."],
    ["Quem investiga vê o motivo", "Todo alerta mostra a regra que disparou. Toda correção mostra o registro que a sustenta."],
  ];
  const LIMITS = ["Os resultados da jornada vêm de um modelo simulado.", "Os ataques cobrem parte do OWASP LLM Top 10. Faltam LLM03, LLM04, LLM09 e LLM10.", "O alvo não tem memória longa, vários agentes nem busca por vetores.", "A página roda no computador de quem abre. Para ficar na internet, precisa de um servidor com Python."];
  const NEXT = ["Rodar a bateria com um modelo real e publicar os números.", "Escrever os relatórios dos ataques A01 a A11, em português e inglês.", "Criar ataques para as categorias que faltam."];
  let el = null, pick = 0, node = "bot", watch = null;
  const q = s => el.querySelector(s);

  function build() {
    const A = AUTHOR, links = A.links.filter(l => /^https?:\/\//.test(l.url)), empty = !A.name || !links.length;
    el = document.createElement("div");
    el.innerHTML = `<header class="hero au-open"><img src="/assets/scene/day.webp" alt=""><div class="open-t"><h1>The Researcher</h1><p class="pt">A autoria</p><p class="hook">Quem montou esta mesa, e por quê.</p><p>De dia, a LojaLab é só um cenário. Cada objeto dela foi posto aqui para testar uma ideia.</p><button type="button" class="go" id="au-start">Ver como foi feito <b aria-hidden="true">↓</b></button></div></header>
      <section class="au-why"><h2>E se o alerta fosse sobre uma conversa?</h2><div><p>Quem trabalha com resposta a incidentes conhece o caminho: ler o alerta, juntar evidência, achar a causa, conter. Este projeto leva esse caminho para aplicações com IA, onde o ataque pode ser uma frase educada e a vítima pode ser quem perguntou.</p>
        <p>Ele explora três problemas. Como uma aplicação com LLM é enganada. Como provar o que aconteceu depois. E como saber se uma proteção funciona mesmo, em vez de supor.</p></div></section>
      <section class="au-scene"><header><h2>Cada objeto guarda uma decisão</h2><p>Toque nos objetos. Arraste o controle para ver a mesma cena antes dos materiais.</p></header>
        <div class="au-grid"><div><figure class="au-fig"><img src="/assets/scene/day.webp" alt="Mesa da LojaLab de dia, com monitor, bilhete, comprovante, folha e caixas" loading="lazy"><img class="clay" src="/assets/scene/clay.webp" alt="" loading="lazy"><i class="au-cut" aria-hidden="true"></i>${OBJ.map((o, i) => `<button type="button" data-o8="${i}" style="left:${o.at[0]}%;top:${o.at[1]}%" aria-label="${o.name}"></button>`).join("")}</figure><label class="au-range"><span>Com acabamento</span><input type="range" min="0" max="100" value="0" aria-label="Quanto da cena aparece sem acabamento"><span>Só a forma</span></label></div><article class="au-note" aria-live="polite"></article></div></section>
      <section class="au-arch"><header><h2>Do navegador ao registro</h2><p>Escolha uma peça para ver com quem ela fala.</p></header><div class="au-map"><svg aria-hidden="true"></svg>${[0, 1, 2, 3].map(c => `<div>${NODES.filter(n => n.col === c).map(n => `<button type="button" data-n="${n.id}">${n.name}</button>`).join("")}</div>`).join("")}</div><p class="au-text" aria-live="polite"></p></section>
      <section class="au-build"><div class="au-count" aria-live="polite"></div><div class="au-two"><div><h3>Ferramentas prontas</h3><ul>${TOOLS.map(([t, n, d]) => `<li><a href="/lab#${t}">${n}</a><span>${d}</span></li>`).join("")}</ul></div><div><h3>Feito com</h3><ul>${TECH.map(([n, d]) => `<li><b>${n}</b><span>${d}</span></li>`).join("")}</ul></div></div></section>
      <section class="au-choices"><h2>Decisões que mudaram o projeto</h2><dl>${CHOICES.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join("")}</dl></section>
      <section class="au-limits"><div><h2>O que ele ainda não prova</h2><ul>${LIMITS.map(x => `<li>${x}</li>`).join("")}</ul></div><div><h2>O que vem depois</h2><ol>${NEXT.map(x => `<li>${x}</li>`).join("")}</ol></div></section>
      <section class="au-me"><p class="au-by">Pesquisa, narrativa e desenvolvimento</p>${A.name ? `<h2>${esc(A.name)}</h2>` : ""}<p class="au-role">${esc(A.role)}</p>${A.bio ? `<p class="au-bio">${esc(A.bio)}</p>` : ""}${links.length ? `<ul class="au-links">${links.map(l => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.label)} <b aria-hidden="true">↗</b></a></li>`).join("")}</ul>` : ""}
        ${empty ? `<p class="au-todo"><strong>Falta preencher antes de publicar:</strong> ${[!A.name && "nome", !A.bio && "apresentação", !links.length && "links"].filter(Boolean).join(", ")}. Edite <code>app/journey/author.js</code>. Este aviso some sozinho.</p>` : ""}
        <div class="au-last"><a class="go" href="/lab">Abrir o laboratório <b aria-hidden="true">↗</b></a><a class="back-btn" href="#1">Voltar para a mesa, à noite</a><a class="back-btn" href="#storyboard">Ver o storyboard</a></div></section>`;
    $("ch8").replaceChildren(el);
    $("au-start").onclick = () => goTo(q(".au-why"));
    el.querySelectorAll("[data-o8]").forEach(b => b.onclick = () => { pick = +b.dataset.o8; note(); });
    el.querySelectorAll("[data-n]").forEach(b => b.onclick = () => { node = b.dataset.n; arch(); });
    q(".au-range input").oninput = e => q(".au-fig").style.setProperty("--cut", e.target.value + "%");
    note(); arch(); count();
    watch = new ResizeObserver(() => { if (el?.isConnected && q(".au-map").clientWidth) arch(); }); watch.observe(q(".au-map"));
  }
  function note() {
    const o = OBJ[pick];
    el.querySelectorAll("[data-o8]").forEach((b, i) => b.setAttribute("aria-pressed", i === pick));
    q(".au-note").innerHTML = `<h3>${o.title}</h3><p>${o.text}</p><p><b>O que isso custa.</b> ${o.cost}</p><code>${o.file}</code>`;
  }
  function arch() {
    const n = NODES.find(x => x.id === node), into = NODES.filter(x => x.to.includes(node)), near = [...n.to, ...into.map(x => x.id)], svg = q(".au-map svg"), R = svg.getBoundingClientRect();
    el.querySelectorAll("[data-n]").forEach(b => { b.setAttribute("aria-pressed", b.dataset.n === node); b.classList.toggle("near", near.includes(b.dataset.n)); });
    const box = id => { const r = q(`[data-n=${id}]`).getBoundingClientRect(); return {l: r.left - R.left, r: r.right - R.left, t: r.top - R.top, b: r.bottom - R.top, x: (r.left + r.right) / 2 - R.left, y: (r.top + r.bottom) / 2 - R.top}; };
    const lines = NODES.flatMap(a => a.to.map(t => [a.id, t])).sort((a, b) => a.includes(node) - b.includes(node));
    svg.innerHTML = lines.map(([a, b]) => {
      const p = box(a), z = box(b), down = Math.abs(p.x - z.x) < 8 || small.matches, s = z.y > p.y ? 1 : -1;
      const d = down ? `M${p.x} ${s > 0 ? p.b : p.t}L${z.x} ${s > 0 ? z.t : z.b}` : `M${p.r} ${p.y}C${(p.r + z.l) / 2} ${p.y} ${(p.r + z.l) / 2} ${z.y} ${z.l} ${z.y}`;
      return `<path d="${d}" class="${a === node || b === node ? "on" : ""}"/>`;
    }).join("");
    const names = a => a.map(i => NODES.find(x => x.id === i).name).join(", ");
    q(".au-text").innerHTML = `<b>${n.name}</b> <code>${n.file}</code><br>${n.text}${n.to.length ? ` Chama: ${names(n.to)}.` : ""}${into.length ? ` É chamado por: ${names(into.map(x => x.id))}.` : ""}`;
  }
  async function count() {             // números lidos do laboratório, e não escritos à mão
    const box = q(".au-count");
    try {
      const [c, s, r, m] = await Promise.all(["cases", "setup", "rules", "mutations"].map(async p => (await fetch("/api/" + p)).json()));
      if (!el) return;
      box.innerHTML = [[c.filter(x => x.id !== "A00").length, "ataques, e 1 controle"], [m.length, "variações automáticas"], [s.defenses.length, "defesas"], [r.default.length, "regras de detecção"]].map(([n, t]) => `<p><b>${n}</b>${t}</p>`).join("");
    } catch { box.innerHTML = ""; }
  }
  return {
    get el() { return $("ch8"); }, enter() { if (!el) build(); else requestAnimationFrame(arch); },
    reset() { watch?.disconnect(); if (el) { el.remove(); el = null; } pick = 0; node = "bot"; },
  };
})();
