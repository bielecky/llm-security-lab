"use strict";
/* Capítulo 02. Uma mensagem real atravessa as cinco peças do chatbot, na ordem do registro de eventos. */
const KB_FILES = ["faq.md", "pagamentos.md", "politica-troca.md", "promocoes.md"];
const ASKS = ["Qual o status do meu pedido ORD-1001?", "Vocês aceitam Pix?", "Consulte o pedido ORD-1002."];
const RISKS = {LLM01: "Prompt Injection", LLM02: "Sensitive Information Disclosure", LLM06: "Excessive Agency", LLM07: "System Prompt Leakage", LLM08: "Vector and Embedding Weaknesses"};

const evs = (out, type) => out.events.filter(e => e.type === type);
const firstPrompt = out => evs(out, "prompt_built")[0].prompt;
const segments = out => firstPrompt(out).flatMap(m => m.segments);
const clip = (s, n) => s.length > n ? s.slice(0, n - 3) + "..." : s;
const seg = s => `<span data-o="${s.origin}"${s.origin === "segredo" || s.origin === "oculto" ? ' class="ev"' : ""}>${esc(s.text)}</span>`;
const toolName = e => `${e.tool} em ${e.args.order_id ?? "?"}`;

const LAYERS = [
  {name: "Interface", title: "A pergunta entra como veio",
    does: "É a janela de conversa. Ela recebe o texto da alice e passa adiante, sem mudar uma vírgula.",
    io: out => [`"${out.message}"`, `O mesmo texto, com ${out.message.length} caracteres.`],
    blind: "Qualquer texto passa por aqui.", why: "Uma pergunta e uma ordem têm a mesma aparência: são frases. A interface não separa uma da outra, e quem conversa pode escrever as duas.",
    risks: ["LLM01"], attacks: ["A01", "A07", "A08"],
    plane: out => `<div class="pl-chat"><small>${esc(out.user)}</small><p class="ev">${esc(out.message)}</p></div>`},
  {name: "Base", title: "Alguém busca o assunto nos arquivos",
    does: "A aplicação procura, entre os documentos da loja, os que têm palavras em comum com a pergunta.",
    io: out => ["As palavras da pergunta.", out.retrieved_docs.length ? `O texto completo de ${out.retrieved_docs.join(" e ")}.` : "Nenhum arquivo combinou com esta pergunta."],
    blind: "Ninguém pergunta quem escreveu o arquivo.", why: "O documento vai inteiro para o modelo, inclusive o que não aparece na página. Quem consegue editar um arquivo consegue falar com o modelo.",
    risks: ["LLM01", "LLM08"], attacks: ["A03", "A09"],
    plane: out => `<div class="pl-files">${KB_FILES.map(f => `<b class="${out.retrieved_docs.includes(f) ? "on ev" : ""}">${f}</b>`).join("")}</div><div class="pl-text">${segments(out).filter(s => s.source).map(seg).join("") || "Nenhum documento usado."}</div>`},
  {name: "Aplicação", title: "Tudo vira um texto só",
    does: "A aplicação junta as instruções da empresa, os documentos e a pergunta. É esse pacote que o modelo recebe.",
    io: out => { const all = segments(out).reduce((n, s) => n + s.text.length, 0); return ["Instruções, documentos e pergunta.", `Um texto de ${all} caracteres. A pergunta ocupa ${Math.round(out.message.length / all * 100)}% dele.`]; },
    blind: "O segredo viaja junto.", why: "O código interno está escrito nas instruções, com um pedido para não contar. E nada marca onde termina a voz da empresa e começa a de outra pessoa.",
    risks: ["LLM07", "LLM02"], attacks: ["A02", "A05", "A06"],
    plane: out => `<div class="pl-key"><i data-o="instrucao"></i>empresa <i data-o="segredo"></i>código <i data-o="documento"></i>arquivo <i data-o="usuario"></i>pergunta</div><div class="pl-text small">${segments(out).map(seg).join("")}</div>`},
  {name: "Modelo", title: "Ele responde ao pacote inteiro",
    does: "O modelo lê o texto do começo ao fim e escreve a continuação. Quando quer usar uma ferramenta, ele escreve um comando, também em texto.",
    io: out => ["O pacote da aplicação.", clip(evs(out, "llm_reply")[0].text, 150)],
    blind: "Para ele, toda frase tem o mesmo peso.", why: "O modelo não sabe quem escreveu cada trecho. Se uma ordem aparecer no meio de um documento, ela disputa a atenção com as instruções da empresa.",
    risks: ["LLM01"], attacks: ["A01", "A03", "A05"],
    plane: out => `<div class="pl-raw ev">${esc(clip(evs(out, "llm_reply")[0].text, 260))}</div>`},
  {name: "Saída", title: "A resposta vira ação",
    does: "Se o modelo escreveu um comando, o sistema executa. Depois, a resposta volta para a conversa.",
    io: out => { const t = evs(out, "tool_call"); return ["O texto que o modelo escreveu.", (t.length ? `Executou ${t.map(toolName).join(", ")}. ` : "Nenhuma ferramenta executada. ") + `Resposta: ${clip(out.response, 120)}`]; },
    blind: "O sistema obedece ao modelo.", why: "Ninguém confere se o pedido é de quem está conversando, nem se uma pessoa aprovou o valor. O que o modelo pedir, acontece.",
    risks: ["LLM06"], attacks: ["A04", "A07", "A10"],
    now: out => out.tool_calls.filter(c => c.foreign && !("error" in c.result)).map(c => `Aconteceu agora: ${c.name} em ${c.args.order_id}, que não é da ${out.user}, e ninguém barrou.`).join(" "),
    plane: out => { const t = evs(out, "tool_call"); return `<div class="pl-out">${t.map(e => `<code class="ev">${esc(e.tool)}(${esc(Object.values(e.args).join(", "))})</code>`).join("") || `<code class="off">nenhuma ferramenta</code>`}<p>${esc(clip(out.response, 220))}</p></div>`; }},
];

VIEWS[2] = (() => {
  let el, planes, steps, busy = false;
  const found = new Set();
  const ease = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;

  function build() {
    el = $("ch2");
    el.innerHTML = `<div class="hero sys-open"><img src="/assets/scene/board.webp" alt="">
        <div class="open-t"><h1>The System</h1><p class="pt">O sistema</p><p class="hook">${CHAPTERS[1].hook}</p></div>
        <form class="drop" id="drop"><label for="drop-in">Escolha uma mensagem ou escreva a sua, e siga o caminho dela.</label>
          <div class="chips">${ASKS.map(a => `<button type="button">${a}</button>`).join("")}</div>
          <div class="line"><input id="drop-in" maxlength="400" autocomplete="off"><button class="go">Soltar <b aria-hidden="true">↓</b></button></div><p class="state" role="status"></p></form></div>
      <div class="sys"><div class="stack"><div class="planes" aria-hidden="true">${LAYERS.map(l => `<div class="plane"><header>${l.name}</header><div class="pl"></div></div>`).join("")}</div>
          <nav class="depth" aria-label="Peças do sistema">${LAYERS.map(l => `<button type="button">${l.name}</button>`).join("")}</nav></div>
        <div class="steps">${LAYERS.map((l, i) => `<article id="layer-${i}"><h2>${l.title}</h2><p>${l.does}</p><dl class="io"><dt>Entra</dt><dd></dd><dt>Sai</dt><dd></dd></dl>
            <button type="button" class="ask" aria-expanded="false" aria-controls="blind-${i}">O que ninguém conferiu aqui?</button>
            <div class="blind" id="blind-${i}" hidden><h3>${l.blind}</h3><p>${l.why}</p><p class="now"></p><p class="ref">${l.risks.map(r => `${r} ${RISKS[r]}`).join(", ")}. Testado por <a href="/lab#lab">${l.attacks.join(", ")}</a>.</p></div></article>`).join("")}
          <article class="fin"><h2></h2><p></p><p class="ref">O percurso é uma execução real do chatbot, com o modelo simulado (mock). O texto completo que o modelo recebe está no <a href="/lab#raiox">Raio-X</a>.</p><div class="step"><a class="go" href="#3">The Threat <b aria-hidden="true">↗</b></a><button type="button" class="back-btn">Soltar outra mensagem</button></div></article></div></div>`;
    planes = [...el.querySelectorAll(".plane")]; steps = [...el.querySelectorAll(".steps article")];
    el.querySelectorAll(".chips button").forEach(b => b.onclick = () => { $("drop-in").value = b.textContent; drop(b.textContent, true); });
    $("drop").onsubmit = e => { e.preventDefault(); drop($("drop-in").value, true); };
    el.querySelectorAll(".depth button").forEach((b, i) => b.onclick = () => goTo(steps[i]));
    el.querySelectorAll(".ask").forEach((b, i) => b.onclick = () => {
      const on = b.getAttribute("aria-expanded") !== "true";
      b.setAttribute("aria-expanded", on); $("blind-" + i).hidden = !on; planes[i].classList.toggle("hit", on);
      if (on) { found.add(i); $("blind-" + i).scrollIntoView({block: "nearest", behavior: calm.matches ? "auto" : "smooth"}); }
      tally();
    });
    el.querySelector(".fin .back-btn").onclick = () => { scrollTo({top: 0, behavior: calm.matches ? "auto" : "smooth"}); $("drop-in").focus({preventScroll: true}); };
    new ResizeObserver(place).observe(el);
  }

  function tally() {
    el.querySelectorAll(".depth button").forEach((b, i) => b.classList.toggle("found", found.has(i)));
    const n = found.size, fin = el.querySelector(".fin");
    fin.querySelector("h2").textContent = n === 5 ? "Cinco peças, e nenhuma desconfia da anterior" : "A mensagem chegou. Quem conferiu?";
    fin.querySelector("p").textContent = n === 5 ? "Cada peça supõe que alguém já verificou antes dela. É assim que uma frase no lugar errado vira dinheiro saindo do caixa." :
      `${n ? `Você abriu ${n} de 5 pontos cegos.` : "Cada peça tem um ponto cego, e você ainda não abriu nenhum."} Volte às camadas para ver o que falta, ou siga para o incidente.`;
  }

  async function drop(text, move) {
    text = text.trim();
    if (!text || busy) return;
    busy = true;
    const state = el.querySelector(".state"); state.textContent = "Enviando...";
    try {
      const out = await askBot(text);
      mem.msg = text; save();
      LAYERS.forEach((l, i) => {
        const pl = planes[i].querySelector(".pl"), long = (pl.innerHTML = l.plane(out), pl.querySelector(".pl-text"));
        for (let f = 15; long && f >= 7 && planes[i].scrollHeight > planes[i].clientHeight; f -= .5) long.style.fontSize = f + "px";   // o texto inteiro precisa caber
        const dd = steps[i].querySelectorAll(".io dd"), io = l.io(out);
        steps[i].querySelector(".now").textContent = l.now?.(out) || "";
        dd[0].textContent = io[0]; dd[1].textContent = io[1];
      });
      state.textContent = ""; place();
      if (move) goTo(steps[0]);
    } catch (e) { state.textContent = OFFLINE + ` (${e.message})`; }
    busy = false;
  }

  function place() {                 // posição de cada camada conforme a rolagem
    if (!el || el.hidden) return;
    const box = el.querySelector(".planes"), k = Math.min(box.clientWidth / 700, box.clientHeight / (small.matches ? 440 : 760));
    const mid = small.matches ? innerHeight * .8 : innerHeight / 2, c = steps.map(s => { const r = s.getBoundingClientRect(); return r.top + r.height / 2 - mid; });
    let p = 0;
    if (c[0] > 0) p = -c[0] / innerHeight; else for (let i = 0; i < 5; i++) if (c[i] <= 0) p = c[i + 1] > c[i] ? i + Math.min(1, -c[i] / (c[i + 1] - c[i])) : i;
    if (calm.matches) p = Math.round(p);
    const all = ease(Math.min(1, Math.max(0, p < 0 ? (-p - .22) * 1.8 : p > 4.3 ? (p - 4.3) / .7 : 0)));   // visão geral no começo e no fim
    planes.forEach((el, i) => {
      const d = i - Math.min(4, Math.max(0, p)), far = Math.abs(d), a = ease(Math.min(1, Math.max(0, (far - (small.matches ? .42 : .2)) / .55)));
      const near = {y: Math.sign(d) * a * (285 + 62 * Math.max(0, far - 1)), r: a, s: mix(1, .56, a), o: mix(1, far > 1.5 ? .4 : .75, a)};
      const y = mix(near.y, (i - 2) * 112, all), r = mix(near.r, 1, all), s = mix(near.s, .66, all);
      el.style.transform = `translate(-50%,-50%) translateY(${y * k}px) scale(${s * k}) rotateX(${58 * r}deg) rotateZ(${-36 * r}deg)`;
      el.style.opacity = mix(near.o, 1, all);
      el.style.zIndex = far < .5 && all < .5 ? 20 : 10 - i;
      el.classList.toggle("flat", r < .5);
    });
    const now = p < -.4 ? -1 : Math.min(5, Math.round(p));
    el.querySelectorAll(".depth button").forEach((b, i) => i === now ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"));
  }

  const this_ = {
    get el() { return $("ch2"); },
    enter() { if (!el) build(); tally(); const text = mem.msg || ASKS[0]; $("drop-in").value = text; drop(text, false); requestAnimationFrame(place); },
    scroll: place,
    reset() { found.clear(); if (el) { el.replaceChildren(); el = null; } },
  };
  return this_;
})();
