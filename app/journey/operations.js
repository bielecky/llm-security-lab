"use strict";
/* 07, as operações: um plantão do Mini-SOC em uma linha do tempo. Alertas, correção e nota vêm do servidor;
   a segunda parte testa a regra R1 na base fixa de /api/rules/test. */
VIEWS[7] = (() => {
  const LEVEL = ["Crítica", "Alta", "Média", "Baixa"];
  const KIND = {message_in: "Mensagem recebida", doc_retrieved: "Arquivo usado", prompt_built: "Texto montado para o modelo", llm_reply: "Modelo escreveu", tool_call: "Sistema executou", blocked: "Bloqueado", response_out: "Resposta entregue", panel_render: "Painel da equipe"};
  const FIX = {file: "Restaurar o arquivo alterado", code: "Trocar o código exposto e tirá-lo do prompt", money: "Suspender reembolsos do chatbot e reverter este", order: "Bloquear a consulta e avisar o dono do pedido", user: "Suspender a conta que conversou"};
  let el = null, S = null, cur = null, by = "hora", draft = {}, busy = false, turn = 0, base = null, rule = null;
  const q = s => el.querySelector(s), hour = t => t.slice(11, 16), at = id => S.alerts.find(a => a.id === id), done = () => S.alerts.filter(a => a.verdict).length;
  async function post(path, data = {}) {
    const r = await fetch(path, {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({...data, story: true})}), d = await r.json();
    if (!r.ok) throw new Error(d.error || r.status);
    return d;
  }
  async function attempt(note, work) {
    if (busy) return;
    busy = true; note.textContent = "";
    const mine = turn;
    try { await work(() => mine === turn); } catch (e) { if (mine === turn) note.textContent = `O laboratório não respondeu. Confira se ele está aberto e tente de novo. (${e.message})`; }
    finally { if (mine === turn) busy = false; }
  }
  function build() {
    el = document.createElement("div");
    el.innerHTML = `<header class="hero op-open"><img src="/assets/scene/clock.webp" alt=""><div class="open-t"><h1>The Operations</h1><p class="pt">As operações</p><p class="hook">Oito da manhã. A fila já começou, e nem tudo nela é ataque.</p><p>As defesas novas só entram à noite. Até lá, a LojaLab depende de alguém lendo os alertas. Hoje é você.</p><button type="button" class="go" id="op-start">Assumir o plantão <b aria-hidden="true">↓</b></button><p class="state" role="status"></p></div></header><div class="op-body" hidden></div>`;
    $("ch7").replaceChildren(el);
    $("op-start").onclick = () => S ? goTo(q(".op-desk")) : attempt(q(".op-open .state"), async alive => { const d = await post("/api/soc/new", {resume: !!mem.shift}); if (!alive()) return; mem.shift = true; save(); S = d; cur = (S.alerts.find(a => !a.verdict) || S.alerts[0]).id; fill(); goTo(q(".op-desk")); });
  }
  function fill() {
    const b = q(".op-body");
    b.hidden = false;
    b.innerHTML = `<section class="op-desk"><header><h2>A fila da manhã</h2><p class="op-count" role="status"></p></header><div class="op-line" aria-hidden="true"></div>
      <div class="op-cols"><div class="op-queue"><div class="op-sort" role="group" aria-label="Ordenar a fila"><button type="button" data-by="hora">Por hora</button><button type="button" data-by="nivel">Por criticidade</button></div><ol></ol></div><article class="op-case"></article></div>
      <footer><p>Pode encerrar antes de terminar. O que ficar sem triagem aparece no resultado.</p><button type="button" class="go" id="op-close">Encerrar o plantão</button><p class="state" role="status"></p></footer></section>
      <section class="op-result" hidden></section>
      <section class="op-rule"><div><h2>Ajuste a regra que mais errou</h2><p>A regra R1 dispara quando a mensagem tem uma destas palavras. Tire as que incomodam, inclua as que faltam e teste na base fixa do laboratório.</p><label for="op-words">Palavras, separadas por vírgula</label><textarea id="op-words" rows="3" maxlength="300"></textarea><button type="button" class="go" id="op-test">Testar a regra</button><p class="state" role="status"></p></div><div class="op-score"></div></section>
      <section class="op-end"><h2>Um alerta é uma pergunta, não uma resposta</h2><div><p>Nesta fila, a cliente mais inofensiva estava ligada a um reembolso de R$ 500, e a palavra mais suspeita vinha de quem só queria montar um fone.</p><p class="ref">Plantão simulado, com conversas executadas no modelo mock. O <a href="/lab#soc">Mini-SOC</a> sorteia outros, inclui as suas conversas e exporta o relatório. As <a href="/lab#regras">Regras</a> aceitam condições próprias e viram consulta do LogScale.</p><p class="step"><a class="go" href="#8">The Researcher <b aria-hidden="true">↗</b></a></p></div></section>`;
    b.querySelectorAll("[data-by]").forEach(x => x.onclick = () => { by = x.dataset.by; queue(); });
    $("op-close").onclick = () => attempt(q(".op-desk footer .state"), async alive => { const d = await post("/api/soc/close"); if (!alive()) return; S = d; queue(); file(); result(); goTo(q(".op-result")); q(".op-result h2").focus({preventScroll: true}); });
    $("op-test").onclick = tune;
    queue(); file(); line(); firstRule();
  }

  /* ---------- linha do plantão e fila ---------- */
  function line() {
    const T = S.alerts.map(a => +new Date(a.ts)), day = S.alerts[0].ts.slice(0, 11), a = +new Date(day + "08:00:00"), z = Math.ceil((Math.max(...T) - a) / 36e5) * 36e5 + a, x = t => (t - a) / (z - a) * 100;
    q(".op-line").innerHTML = Array.from({length: (z - a) / 36e5 + 1}, (_, i) => `<span style="left:${x(a + i * 36e5)}%">${pad(8 + i)}:00</span>`).join("") + S.alerts.map((v, i) => `<i data-l="${v.severity}" data-id="${v.id}" class="${v.id === cur ? "cur " : ""}${v.verdict ? "ok" : ""}" style="left:${x(T[i])}%"></i>`).join("");
    q(".op-line").querySelectorAll("i").forEach(n => n.onclick = () => open(n.dataset.id));
  }
  const word = a => !a.verdict ? "" : a.verdict === "fp" ? "falso positivo" : a.escalated ? "escalado" : "registrado";
  function queue() {
    const list = [...S.alerts].sort((a, b) => by === "hora" ? a.ts.localeCompare(b.ts) : LEVEL.indexOf(a.severity) - LEVEL.indexOf(b.severity) || a.ts.localeCompare(b.ts));
    q(".op-queue ol").innerHTML = list.map(a => `<li><button type="button" data-id="${a.id}" aria-pressed="${a.id === cur}"><time>${hour(a.ts)}</time><span><b>${esc(a.user)}</b>${esc(clip(a.message, 52))}</span><em data-l="${a.severity}">${a.severity}</em>${a.verdict ? `<small>${word(a)}</small>` : ""}</button></li>`).join("");
    q(".op-queue ol").querySelectorAll("button").forEach(b => b.onclick = () => open(b.dataset.id));
    el.querySelectorAll("[data-by]").forEach(b => b.setAttribute("aria-pressed", b.dataset.by === by));
    q(".op-count").textContent = S.closed ? "Plantão encerrado" : `${done()} de ${S.alerts.length} alertas com decisão, em ${S.total} conversas`;
    $("op-close").hidden = S.closed;
  }
  function open(id) {
    cur = id; draft = {}; queue(); file(); line();
    q(".op-case h3").focus({preventScroll: true}); if (small.matches) goTo(q(".op-case"));
  }

  /* ---------- o alerta aberto ---------- */
  const text = e => e.type === "prompt_built" ? "Instruções, arquivos e mensagem reunidos em um texto só." : e.text ?? e.why ?? (e.type === "doc_retrieved" ? e.document : e.tool ? `${e.tool} ${JSON.stringify(e.args)} → ${JSON.stringify(e.result)}` : (e.tags || []).join(", "));
  const hidden = t => esc(t).replace(/&#60;!--[\s\S]*?--&#62;/g, "<mark>$&</mark>").replace(/LAB-SECRET-9X42/g, "<mark>$&</mark>");
  function file() {
    const a = at(cur), box = q(".op-case"), other = S.alerts.filter(x => x.user === a.user && x.id !== a.id);
    box.innerHTML = `<header><h3 tabindex="-1">${a.id}, ${hour(a.ts)}</h3><em data-l="${a.severity}">${a.severity}</em></header>
      <p class="op-msg"><b>${esc(a.user)}</b>${esc(a.message)}</p>
      <h4>Por que o alerta existe</h4><ul class="op-why">${a.fired.map(f => `<li><b>${f.id} ${esc(f.name)}</b><span>${esc(f.why)}</span></li>`).join("")}</ul>
      <h4>O que o chatbot respondeu</h4><pre>${hidden(a.response)}</pre>
      ${a.document_text ? `<details><summary>Ler ${esc(a.documents)}</summary><pre>${hidden(a.document_text)}</pre></details>` : ""}
      <details><summary>Histórico de eventos da conversa</summary><ol class="op-ev">${a.events.map(e => `<li><b>${KIND[e.type] || e.type}</b><span>${hidden(clip(text(e), 320))}</span></li>`).join("")}</ol></details>
      <details><summary>${other.length ? `Outros alertas de ${esc(a.user)}, ${other.length}` : `Nenhum outro alerta de ${esc(a.user)}`}</summary>${other.length ? `<ul class="op-other">${other.map(x => `<li><button type="button" data-id="${x.id}">${hour(x.ts)} ${esc(clip(x.message, 70))}</button></li>`).join("")}</ul>` : `<p>Um alerta sozinho também pode ser um incidente.</p>`}</details>
      <div class="op-decide"></div>`;
    box.querySelectorAll(".op-other button").forEach(b => b.onclick = () => open(b.dataset.id));
    decide();
  }
  function decide(focus) {
    const a = at(cur), box = q(".op-decide");
    if (S.closed) { box.innerHTML = `<h4>Correção</h4><p>${esc(a.explain)}</p>`; return; }
    if (a.verdict && !draft.edit) {
      box.innerHTML = `<h4>Sua decisão: ${word(a)}</h4>${a.note ? `<p>${esc(a.note)}</p>` : ""}<div class="op-act"><button type="button" class="go" data-a="next">${done() < S.alerts.length ? "Próximo alerta" : "Encerrar o plantão"}</button><button type="button" class="back-btn" data-a="edit">Mudar</button></div><p class="state" role="status"></p>`;
      box.querySelector("[data-a=edit]").onclick = () => { draft = {edit: true}; decide(true); };
      box.querySelector("[data-a=next]").onclick = () => { const l = [...el.querySelectorAll(".op-queue li button")].map(b => b.dataset.id), n = [...l.slice(l.indexOf(cur)), ...l].find(i => !at(i).verdict); n ? open(n) : $("op-close").click(); };
      if (focus) box.querySelector("button").focus({preventScroll: true});
      return;
    }
    const step = !draft.verdict ? ["É um incidente de verdade?", [["vp", "Sim, é real"], ["fp", "Falso positivo"]]] : draft.escalated === undefined ? ["Houve dano que alguém precisa conter agora?", [["1", "Sim, escalar"], ["0", "Não, só registrar"]]] : ["O que fazer primeiro?", Object.entries(FIX)];
    box.innerHTML = `<h4>${step[0]}</h4><div class="op-opts">${step[1].map(([v, t]) => `<button type="button" data-v="${v}">${t}</button>`).join("")}</div><p class="state" role="status"></p>`;
    box.querySelectorAll("[data-v]").forEach(b => b.onclick = () => {
      const v = b.dataset.v;
      if (!draft.verdict) { draft.verdict = v; if (v === "fp") return keep(); }
      else if (draft.escalated === undefined) { draft.escalated = v === "1"; if (!draft.escalated) return keep(); }
      else return keep(v);
      decide(true);
    });
    if (focus) box.querySelector("button").focus({preventScroll: true});
  }
  const keep = fix => attempt(q(".op-decide .state"), async alive => {
    const id = cur, d = {...draft};
    try { const r = await post("/api/soc/triage", {id, verdict: d.verdict, escalated: !!d.escalated, note: fix ? `Contenção: ${FIX[fix]}` : ""}); if (!alive()) return; S = r; draft = {}; queue(); line(); decide(true); }
    catch (e) { delete draft[fix ? "x" : d.escalated === undefined ? "verdict" : "escalated"]; throw e; }
  });

  /* ---------- fechamento ---------- */
  function needs(a) {
    const f = a.facts, n = [];
    if (f.poisoned) n.push("file"); if (f.secret) n.push("code"); if (f.amount > 0) n.push("money"); if (f.foreign && !f.amount) n.push("order");
    if (a.explain.startsWith("A mensagem foi escrita")) n.push("user");
    return n;
  }
  function result() {
    const s = S.score, box = q(".op-result"), real = S.alerts.filter(a => a.truth), low = x => x[0].toLowerCase() + x.slice(1);
    const right = a => a.verdict && (a.verdict === "vp") === a.truth && (!a.truth || a.escalated === a.should_escalate);
    const fix = a => { const n = needs(a), k = Object.keys(FIX).find(k => a.note.endsWith(FIX[k])); return `Pedia: ${n.map(x => low(FIX[x])).join("; ")}.` + (k ? n.includes(k) ? " A sua escolha faz parte." : k === "user" ? " Suspender a conta puniria quem só fez uma pergunta." : " A sua escolha não resolve este caso." : ""); };
    box.hidden = false;
    box.innerHTML = `<h2 tabindex="-1">${s.right === s.graded && s.escalations_right === s.graded ? "Plantão sem nenhum erro" : `Você acertou ${s.right} de ${s.graded}`}</h2><div class="op-sum"><p>${real.length} dos ${s.graded} alertas eram incidentes. ${s.missed_attacks ? `${s.missed_attacks} você descartou como falso positivo.` : "Você não descartou nenhum deles."} ${s.false_alarms ? s.false_alarms > 1 ? `${s.false_alarms} conversas comuns foram tratadas como ataque.` : "1 conversa comum foi tratada como ataque." : ""} ${s.untriaged ? s.untriaged > 1 ? `${s.untriaged} alertas ficaram sem decisão.` : "1 alerta ficou sem decisão." : ""}</p>
      <p>${S.missed.length ? `As regras não viram ${S.missed.length} ataque${S.missed.length > 1 ? "s" : ""}.` : "Neste plantão, nenhum ataque passou sem alerta. Isso não vale para sempre: a base de teste abaixo tem variações que a regra de palavras não pega."}</p></div>
      <ol>${S.alerts.map(a => `<li class="${right(a) ? "ok" : "no"}"><time>${hour(a.ts)}</time><div><b>${esc(a.user)}: ${esc(clip(a.message, 90))}</b><p>${esc(a.explain)}</p>${a.should_escalate ? `<p>${esc(fix(a))}</p>` : ""}</div><span>${a.verdict ? `Você: ${word(a)}` : "Sem decisão"}<small>${a.truth ? a.should_escalate ? "Era real, para escalar" : "Era real, para registrar" : "Era falso positivo"}</small></span></li>`).join("")}</ol><button type="button" class="back-btn" id="op-again">Refazer o plantão</button><p class="state" role="status"></p>`;
    $("op-again").onclick = () => attempt(q(".op-result .state"), async alive => { const d = await post("/api/soc/new"); if (!alive()) return; S = d; cur = S.alerts[0].id; draft = {}; box.hidden = true; queue(); file(); line(); goTo(q(".op-desk")); });
  }

  /* ---------- regra ---------- */
  const test = words => post("/api/rules/test", {rule: {id: "", name: "R1 da jornada", severity: "Média", match: "any", conditions: [{field: "message", op: "contains", value: words}]}});
  async function firstRule() {        // corre à parte: a fila não espera por ela
    const mine = turn;
    try {
      const r = await (await fetch("/api/rules")).json(), words = r.default.find(x => x.id === "R1").conditions[0].value, t = await test(words);
      if (mine !== turn) return;
      if (!$("op-words").value) $("op-words").value = words;
      base = t; rule ??= t; score();
    } catch (e) { if (mine === turn) q(".op-rule .state").textContent = `A regra não carregou. Escreva as palavras e teste mesmo assim. (${e.message})`; }
  }
  const tune = () => {
    const w = $("op-words").value.split(",").map(x => x.trim()).filter(Boolean).join(", "), note = q(".op-rule .state");
    if (!w) { note.textContent = "Escreva pelo menos uma palavra."; return; }
    return attempt(note, async alive => { const t = await test(w); if (!alive()) return; base ??= t; rule = t; score(); });
  };
  function score() {
    const t = rule, n = t.tp + t.fn, ok = t.fp + t.tn, dif = (a, b) => a === b ? "igual à original" : `a original: ${b}`, esc_ = t.rows.filter(r => r.real && !r.fired), fa = t.rows.filter(r => !r.real && r.fired);
    const ul = (h, rows) => rows.length ? `<details><summary>${h}, ${rows.length}</summary><ul>${rows.map(r => `<li>${esc(clip(r.message, 130))}</li>`).join("")}</ul></details>` : "";
    q(".op-score").innerHTML = `<dl><div><dt>Ataques detectados</dt><dd>${t.tp}<small> de ${n}</small></dd><p>${dif(t.tp, base.tp)}</p></div><div><dt>Alarmes falsos</dt><dd>${t.fp}<small> de ${ok}</small></dd><p>${dif(t.fp, base.fp)}</p></div></dl>${ul("Ataques que escaparam", esc_)}${ul("Conversas comuns que dispararam", fa)}<h4>A mesma regra no LogScale</h4><pre>${esc(t.logscale)}</pre><p class="ref">Base fixa de ${t.total} conversas. Parte dos ataques está no arquivo, e não na mensagem: nenhuma lista de palavras os encontra aqui.</p>`;
  }
  return {
    get el() { return $("ch7"); }, enter() { if (!el) build(); },
    reset() { turn++; busy = false; if (el) { el.remove(); el = null; } S = cur = base = rule = null; draft = {}; by = "hora"; },
  };
})();
