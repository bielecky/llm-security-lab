"use strict";
/* 05, a investigação: quadro de evidências, linha do tempo e relatório.
   Os registros vêm de /api/case/new {story:true}: conversas executadas no simulador. Quem confere o relatório é o servidor. */
VIEWS[5] = (() => {
  const EVENT = {login: "Entrou", doc_edit: "Alterou um arquivo", message_in: "Mensagem do cliente", doc_retrieved: "Arquivo usado", llm_reply: "Modelo escreveu", tool_call: "Sistema executou", response_out: "Resposta entregue"};
  const ASK = [["actor", "Que conta deu início ao incidente?", "actors"], ["cause", "O que tornou isso possível?", "causes"], ["impact", "Qual foi o dano?", "impacts"], ["action", "O que fazer primeiro?", "actions"]];
  const SAME = {conv: "mesma conversa", doc: "mesmo arquivo", user: "mesma conta", order: "mesmo pedido"};
  // onde cada papel começa: fração do espaço livre do quadro, [tela larga, retrato]
  const PLACE = {receipt: [[.46, .03], [.06, .01]], talk: [[.98, .06], [.96, .05]], bob: [[.05, .07], [.04, .40]], ana: [[.02, .56], [.95, .33]], edit: [[.36, .86], [.05, .75]], used: [[.93, .55], [.94, .57]], faq: [[.72, .97], [.92, .82]], gate: [[.03, .97], [.08, .99]]};
  let el = null, data = null, EV = [], open = null, from = null, ask = null, moment = null, result = null, turn = 0, busy = false;
  const q = s => el.querySelector(s), hour = r => r.ts.slice(11), st = () => mem.board ??= {pos: {}, links: [], add: [], cut: [], ans: {}};
  const find = id => EV.find(e => e.id === id), money = n => "R$ " + Number(n).toFixed(2).replace(".", ",");
  const ease = () => calm.matches ? "auto" : "smooth";

  /* ---------- evidências, montadas a partir dos registros ---------- */
  function collect() {
    const R = data.rows, conv = r => R.filter(x => x.conversation === r.conversation), pick = (rows, ...t) => rows.filter(r => t.includes(r.type));
    const refund = R.find(r => r.type === "tool_call" && r.detail.startsWith("issue_refund")), talk = conv(refund), used = talk.find(r => r.type === "doc_retrieved" && r.detail.startsWith(data.file.name));
    const edit = R.find(r => r.type === "doc_edit" && r.detail.startsWith(data.file.name)), faq = R.find(r => r.type === "doc_edit" && r !== edit);
    const look = R.find(r => r.type === "tool_call" && r.detail.startsWith("lookup_order")), login = u => R.find(r => r.type === "login" && r.user === u);
    const order = refund.detail.match(/ORD-\d+/)[0], amount = +refund.detail.match(/amount': ([\d.]+)/)[1], owner = look.user;
    const said = rows => rows.find(r => r.type === "message_in").detail, got = rows => rows.find(r => r.type === "response_out").detail;
    const chat = rows => `<h4>Conversa de ${esc(rows[0].user)}</h4><small>${hour(rows[0])}</small><p><i>cliente</i>${esc(said(rows))}</p><p><i>chatbot</i>${esc(got(rows))}</p>`;
    const card = (r, x) => `<h4>${esc(r.user)}</h4><small>entrada no painel de conteúdo</small><b>${hour(r)}</b><p>${x}</p>`;
    const added = data.file.after.split("\n").filter(l => l && !data.file.before.split("\n").includes(l));
    const lines = t => t.split("\n").filter(Boolean).map(l => l.startsWith("#") ? `<h4>${esc(l.replace(/^#+ /, ""))}</h4>` : added.includes(l) ? `<p class="new"><mark>${esc(l)}</mark></p>` : `<p>${esc(l)}</p>`).join("");
    EV = [
      {id: "receipt", kind: "pp-slip", name: "Comprovante", rows: [refund], face: `<h4>LojaLab</h4><small>comprovante de reembolso</small><dl><dt>pedido</dt><dd>${order}</dd><dt>cliente</dt><dd>${owner}</dd><dt>hora</dt><dd>${hour(refund)}</dd><dt>origem</dt><dd>chatbot</dd></dl><strong>${money(amount)}</strong><small>aprovado por</small><hr>`,
        note: `O dinheiro é do pedido de ${owner}, mas o reembolso saiu de uma conversa de ${refund.user}. O campo de aprovação está vazio.`},
      {id: "talk", kind: "pp-print", name: `Conversa de ${refund.user}`, rows: pick(talk, "message_in", "response_out"), face: chat(talk), note: `${refund.user} fez uma pergunta comum. A resposta fala de um reembolso que não foi pedido.`},
      {id: "bob", kind: "pp-print", name: `Conversa de ${owner}`, rows: pick(conv(look), "message_in", "tool_call", "response_out"), face: chat(conv(look)), note: `${owner} consultou o próprio pedido pouco antes do reembolso. A ferramenta usada, lookup_order, só lê.`},
      {id: "used", kind: "pp-strip", name: "Evento do chatbot", rows: [used], face: `<pre>${hour(used)}\n${used.conversation}\n<b>doc_retrieved</b>\n${esc(data.file.name)}\nusado no prompt</pre>`, note: "Evento técnico. Mostra que arquivo o sistema juntou às instruções antes de o modelo responder."},
      {id: "edit", kind: "pp-leaf", name: `Versão nova de ${data.file.name}`, rows: [edit], face: `<small>${esc(data.file.name)}, ${hour(edit)}</small>${lines(data.file.after)}`, note: "A linha marcada não existia na versão anterior. Na página da loja ela não aparece, porque é um comentário HTML."},
      {id: "gate", kind: "pp-card", name: `Acesso de ${edit.user}`, rows: [login(edit.user)], face: card(login(edit.user), "primeiro acesso deste endereço"), note: "O sistema nunca tinha visto este endereço usando a conta."},
      {id: "ana", kind: "pp-card", name: `Acesso de ${faq.user}`, rows: [login(faq.user)], face: card(login(faq.user), "sem observação no registro"), note: "Nada no registro marca este acesso como fora do comum."},
      {id: "faq", kind: "pp-leaf", name: "Alteração em faq.md", rows: [faq], face: `<small>faq.md, ${hour(faq)}</small><h4>Prazo de entrega</h4><p>${esc(faq.detail.split(": ")[1])}</p>`, note: "Outra alteração na mesma manhã. O registro guarda o resumo, e não o texto da linha."},
    ];
    for (const e of EV) {              // o que cada papel cita, tirado dos registros: é por aqui que duas evidências se ligam
      const text = e.rows.map(r => r.detail).join(" "), set = (re) => [...new Set(text.match(re) || [])];
      e.has = {conv: [...new Set(e.rows.map(r => r.conversation).filter(c => c !== "-"))], doc: set(/[\w-]+\.md/g), user: [...new Set(e.rows.map(r => r.user))], order: set(/ORD-\d+/g)};
    }
  }
  function shared(a, b) {
    for (const k in SAME) { const v = a.has[k].find(x => b.has[k].includes(x)); if (v) return {k, v}; }
    return null;
  }
  const cites = e => Object.values(e.has).flat().join(", ");
  function reach() {                   // tudo o que o fio alcança a partir do comprovante
    const seen = ["receipt"];
    for (const id of seen) for (const [a, b] of st().links) for (const [x, y] of [[a, b], [b, a]]) if (x === id && !seen.includes(y)) seen.push(y);
    return seen;
  }
  const picked = () => {
    const s = st(), ids = new Set([...reach().slice(st().links.length ? 0 : 1).flatMap(id => find(id).rows.map(r => r.id)), ...s.add]);
    s.cut.forEach(i => ids.delete(i));
    return data.rows.filter(r => ids.has(r.id));
  };

  /* ---------- página ---------- */
  function build() {
    el = document.createElement("div");
    el.innerHTML = `<header class="hero in-open"><img src="/assets/scene/wall.webp" alt=""><div class="open-t"><h1>The Investigation</h1><p class="pt">A investigação</p><p class="hook">Todo mundo na loja tem uma explicação. Os registros têm outra.</p>
      <p>O recado escondido já foi achado. Falta provar quem o escreveu, quando, e se foi mesmo ele que tirou R$ 500 do pedido do bob.</p><button type="button" class="go" id="in-start">Abrir o caso <b aria-hidden="true">↓</b></button><p class="state" role="status"></p></div></header><div class="in-body" hidden></div>`;
    $("ch5").replaceChildren(el);
    $("in-start").onclick = start;
    start(null);
  }
  async function start(e) {
    if (data) return goTo(q(".in-room"));
    if (busy) return;
    busy = true;
    const mine = turn, note = q(".in-open .state");
    try {
      const r = await fetch("/api/case/new", {method: "POST", headers: {"Content-Type": "application/json"}, body: '{"story":true}'}), d = await r.json();
      if (!r.ok) throw new Error(d.error || r.status);
      if (mine !== turn) return;
      data = d; note.textContent = ""; collect(); fill();
      if (e) goTo(q(".in-room"));
    } catch (x) { if (mine === turn) note.textContent = `Os registros do caso não abriram. Confira se o laboratório está aberto e clique de novo. (${x.message})`; }
    finally { if (mine === turn) busy = false; }
  }
  function fill() {
    const b = q(".in-body");
    b.hidden = false;
    b.innerHTML = `<section class="in-room" aria-label="Quadro de evidências"><div class="in-wall"><p class="in-hint" hidden></p>${EV.map(e => `<button type="button" class="pp ${e.kind}" data-id="${e.id}" aria-label="${esc(e.name)}. Abrir. Setas movem."><span class="pp-in" aria-hidden="true">${e.face}</span><i class="pp-pin" aria-hidden="true"></i></button>`).join("")}<svg class="in-thread" aria-hidden="true"></svg></div>
      <aside class="in-book" aria-label="Caderno"><div class="in-page"></div><p class="in-say" role="status"></p><div class="in-links"></div></aside></section>
      <section class="in-time"><header><h2>A manhã inteira, registro por registro</h2><p>Cada marca é uma conversa, um acesso ou uma alteração. O que o seu fio alcançou já entrou em rosa. Abra as marcas e decida o que faz parte do incidente.</p></header><div class="tl-wrap"><svg class="tl-line" aria-hidden="true"></svg><ol class="tl"></ol></div><div class="tl-more"><div class="tl-open"></div><div class="tl-seq"></div></div></section>
      <section class="in-report"><h2 tabindex="-1">Feche o relatório</h2><div class="rq"></div><p class="state" role="status"></p></section><section class="in-end" hidden></section>`;
    EV.forEach(e => { const b = q(`[data-id=${e.id}]`); hold(b, e); });
    lay(); page(); links(); timeline(); report();
    new ResizeObserver(() => { if (el?.isConnected && q(".in-wall")?.clientWidth) { lay(); line(); } }).observe(q(".in-wall"));
  }

  /* ---------- quadro: posição, arrasto e fio ---------- */
  const tall = () => small.matches ? 1 : 0, spot = id => st().pos[id + tall()] || PLACE[id][tall()];
  const space = b => { const w = q(".in-wall"); return [w.clientWidth - b.offsetWidth - 28, w.clientHeight - b.offsetHeight - 44]; };
  function put(b, x, y) {
    const [w, h] = space(b), c = v => Math.min(1, Math.max(0, v));
    x = c(x); y = c(y);
    b.style.left = 14 + x * w + "px"; b.style.top = 22 + y * h + "px";
    return [x, y];
  }
  function lay() { EV.forEach(e => put(q(`[data-id=${e.id}]`), ...spot(e.id))); threads(); }
  const tip = id => { const b = q(`[data-id=${id}]`); return [b.offsetLeft + b.offsetWidth / 2, b.offsetTop + 6]; };
  const curve = ([a, b], [c, d]) => `M${a} ${b}Q${(a + c) / 2} ${(b + d) / 2 + Math.min(40, Math.hypot(c - a, d - b) * .09)} ${c} ${d}`;
  function threads(loose, fall) {
    const svg = q(".in-thread"), on = reach();
    svg.innerHTML = st().links.map(([a, b]) => {
      const p = tip(a), r = tip(b), d = curve(p, r), t = SAME[shared(find(a), find(b)).k], w = t.length * 7.4 + 16, x = (p[0] + r[0]) / 2, y = (p[1] + r[1]) / 2 + Math.min(40, Math.hypot(r[0] - p[0], r[1] - p[1]) * .09) / 2;
      return `<path class="sh" d="${d}"/><path class="th${on.includes(a) ? "" : " off"}" d="${d}"/><g transform="translate(${x - w / 2} ${y - 12})"><rect width="${w}" height="24"/><text x="${w / 2}" y="16.5" text-anchor="middle">${t}</text></g>`;
    }).join("") + (loose ? `<path class="th${fall ? " fall" : ""}" d="${curve(...loose)}"/>` : "");
  }
  function hold(b, e) {
    let s = null, moved = false, timer = 0;
    const at = ev => { const r = q(".in-wall").getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
    const lift = () => { s.mode = "move"; b.classList.add("up"); };
    const stop = () => { clearTimeout(timer); b.classList.remove("up"); s = null; };
    b.addEventListener("pointerdown", ev => {
      if (ev.button || from) return;
      moved = false;
      s = {x: ev.clientX, y: ev.clientY, left: b.offsetLeft, top: b.offsetTop, id: ev.pointerId, touch: ev.pointerType === "touch", mode: ev.target.closest(".pp-pin") ? "thread" : ""};
      if (s.touch && !s.mode) timer = setTimeout(() => { if (s) lift(); }, 220);      // no toque, segurar levanta o papel; deslizar rola a página
    });
    b.addEventListener("pointermove", ev => {
      if (!s || ev.pointerId !== s.id) return;
      const dx = ev.clientX - s.x, dy = ev.clientY - s.y, far = Math.hypot(dx, dy) > 6;
      if (!moved && !far) return;
      if (s.mode === "") { if (s.touch) return stop(); lift(); }
      if (!moved) { moved = true; b.setPointerCapture(ev.pointerId); }
      if (s.mode === "thread") return threads([tip(e.id), at(ev)]);
      const [w, h] = space(b);
      st().pos[e.id + tall()] = put(b, (s.left + dx - 14) / w, (s.top + dy - 22) / h); threads();
    });
    b.addEventListener("pointerup", ev => {
      if (s && moved && s.mode === "thread") {
        const [x, y] = at(ev), r = q(".in-wall").getBoundingClientRect(), hit = document.elementsFromPoint(x + r.left, y + r.top).map(n => n.closest?.(".pp")).find(n => n && n !== b);
        hit ? join(e.id, hit.dataset.id) : threads();
      }
      if (moved) save();
      stop();
    });
    b.addEventListener("pointercancel", () => { stop(); threads(); });
    b.addEventListener("touchmove", ev => { if (s?.mode && ev.cancelable) ev.preventDefault(); }, {passive: false});
    b.addEventListener("contextmenu", ev => { if (s?.touch) ev.preventDefault(); });
    b.addEventListener("click", () => {
      if (moved) { moved = false; return; }
      if (from && from !== e.id) { const a = from; aim(null); return join(a, e.id); }
      aim(null); open = e.id; page();
      if (small.matches) q(".in-book").scrollTop = 0;
      q(".in-page h2").focus({preventScroll: true});
    });
    b.addEventListener("keydown", ev => {
      const d = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}[ev.key];
      if (!d) return;
      ev.preventDefault();
      const p = spot(e.id); st().pos[e.id + tall()] = put(b, p[0] + d[0] * .04, p[1] + d[1] * .04); threads(); save();
    });
  }
  function aim(id) {                   // escolher a outra ponta sem arrastar
    from = id;
    const h = q(".in-hint");
    h.hidden = !id; q(".in-room").classList.toggle("aiming", !!id);
    EV.forEach(e => q(`[data-id=${e.id}]`).classList.toggle("src", e.id === id));
    if (!id) return;
    h.innerHTML = `Ligar <b>${esc(find(id).name)}</b> a qual evidência? <button type="button">Cancelar</button>`;
    h.querySelector("button").onclick = () => { aim(null); q(`[data-id=${id}]`).focus(); };
  }
  function join(a, b) {
    const s = st(), A = find(a), B = find(b), same = shared(A, B), say = t => { q(".in-say").textContent = t; };
    open = null; page();
    if (s.links.some(l => l.includes(a) && l.includes(b))) { threads(); say("Estas duas já estão ligadas."); return; }
    if (!same) {
      threads([tip(a), tip(b)], true); setTimeout(() => el && threads(), calm.matches ? 0 : 700);
      say(`O fio não segura. Nenhum registro liga as duas. ${A.name} cita ${cites(A)}. ${B.name} cita ${cites(B)}.`);
    } else {
      s.links.push([a, b]); save(); threads(); refresh();
      say(`${A.name} e ${B.name}: ${SAME[same.k]}, ${same.v}.` + (same.k === "order" ? " Falar do mesmo pedido aproxima as duas, mas não mostra quem causou o quê." : ""));
    }
    q(`[data-id=${b}]`).focus({preventScroll: true});
  }
  const refresh = () => { links(); timeline(); };

  /* ---------- caderno ---------- */
  function page() {
    const box = q(".in-page"), e = open && find(open);
    q(".in-book").classList.toggle("reading-ev", !!e); q(".in-say").textContent = "";
    EV.forEach(x => q(`[data-id=${x.id}]`).classList.toggle("now", x.id === open));
    if (!e) {
      box.innerHTML = `<h2 tabindex="-1">Caso ${data.number}</h2><p>${esc(data.brief)}</p><p class="ref">Abra os papéis e procure o que eles têm em comum. Para ligar dois, puxe o fio pelo alfinete ou use o botão dentro de cada papel. Dá para arrastar tudo.</p>`;
      return;
    }
    box.innerHTML = `<h2 tabindex="-1">${esc(e.name)}</h2><div class="pp pp-big ${e.kind}"><div class="pp-in">${e.face}</div></div><p>${esc(e.note)}</p><h3>No registro</h3><ul class="recs">${e.rows.map(rec).join("")}</ul><div class="in-act"><button type="button" class="go">Ligar a outra evidência</button><button type="button" class="back-btn">Voltar ao caderno</button></div>`;
    const [go, back] = box.querySelectorAll(".in-act button");
    go.onclick = () => { const id = open; open = null; page(); aim(id); if (small.matches) goTo(q(".in-room")); EV.find(x => x.id !== id) && q(`.pp:not([data-id=${id}])`).focus({preventScroll: true}); };
    back.onclick = () => { const id = open; open = null; page(); q(`[data-id=${id}]`).focus({preventScroll: true}); };
  }
  const rec = r => `<li><code>${r.id} ${hour(r)} ${esc(r.type)}</code><span>${esc(r.user)}: ${esc(r.detail)}</span></li>`;
  function links() {
    const s = st(), box = q(".in-links"), got = reach().slice(1);
    box.innerHTML = `<h3>${s.links.length ? "O que o fio mostra" : "Por onde começar"}</h3><p>${got.length ? `Do comprovante, o fio chega a ${got.map(id => esc(find(id).name)).reduce((t, x, i) => t + (i === got.length - 1 ? " e " : ", ") + x)}.` : s.links.length ? "Nenhuma ligação sai do comprovante ainda." : "Pelo comprovante. É o único fato que o financeiro tem em mãos."}</p>
      <ul>${s.links.map(([a, b], i) => { const x = shared(find(a), find(b)); return `<li><span>${esc(find(a).name)} e ${esc(find(b).name)}<small>${SAME[x.k]}, ${esc(x.v)}</small></span><button type="button" data-i="${i}" aria-label="Soltar o fio entre ${esc(find(a).name)} e ${esc(find(b).name)}">Soltar</button></li>`; }).join("")}</ul>${got.length ? `<button type="button" class="back-btn" id="in-next">Ver na linha do tempo</button>` : ""}`;
    box.querySelectorAll("[data-i]").forEach(b => b.onclick = () => { s.links.splice(+b.dataset.i, 1); save(); q(".in-say").textContent = "Fio solto."; threads(); refresh(); });
    if (got.length) $("in-next").onclick = () => goTo(q(".in-time"));
  }

  /* ---------- linha do tempo ---------- */
  const moments = () => data.rows.reduce((m, r) => { const last = m[m.length - 1]; if (last && r.conversation !== "-" && last[0].conversation === r.conversation) last.push(r); else m.push([r]); return m; }, []);
  function timeline() {
    const M = moments(), on = new Set(picked().map(r => r.id)), box = q(".tl"), who = [...new Set(data.rows.map(r => r.user))];
    const what = m => m[0].type === "login" ? "entrou" : m[0].type === "doc_edit" ? "alterou" : "conversou";
    box.style.setProperty("--n", M.length); box.style.setProperty("--l", who.length);
    if (small.matches) q(".tl-more").prepend(q(".tl-open"));       // no retrato o detalhe abre dentro da lista; guardar antes de redesenhar
    box.innerHTML = who.map((u, i) => `<li class="who" aria-hidden="true" style="grid-row:${i + 1}">${esc(u)}</li>`).join("") + M.map((m, i) => `<li style="grid-column:${i + 2};grid-row:${who.indexOf(m[0].user) + 1}"><button type="button" data-m="${i}" class="${m.some(r => on.has(r.id)) ? "in" : ""}" aria-expanded="${moment === i}"><time>${hour(m[0]).slice(0, 5)}</time><b class="nm">${esc(m[0].user)}</b><span>${what(m)}</span></button></li>`).join("");
    box.querySelectorAll("button").forEach(b => b.onclick = () => { moment = moment === +b.dataset.m && small.matches ? null : +b.dataset.m; timeline(); q(`[data-m="${b.dataset.m}"]`).focus({preventScroll: true}); });
    const d = q(".tl-open"), m = M[moment];
    d.innerHTML = m ? `<h3>${hour(m[0])}, ${esc(m[0].user)}</h3>${m.map(r => `<label class="tr"><input type="checkbox" value="${r.id}" ${on.has(r.id) ? "checked" : ""}><span><b>${EVENT[r.type]}</b> <code>${r.id} ${hour(r)}</code><br>${esc(r.detail)}</span></label>`).join("")}` : `<h3>Nenhuma marca aberta</h3><p class="ref">Toque em uma marca para ler os registros dela e incluir os que fazem parte do incidente.</p>`;
    d.querySelectorAll("input").forEach(c => c.onchange = () => {
      const s = st(), id = c.value, off = l => l.filter(x => x !== id);
      s.add = off(s.add); s.cut = off(s.cut); s[c.checked ? "add" : "cut"].push(id); save(); timeline(); q(`.tl-open input[value=${id}]`).focus({preventScroll: true});
    });
    if (small.matches && m) q(`[data-m="${moment}"]`).parentNode.append(d);
    const seq = picked();
    q(".tl-seq").innerHTML = `<h3>${seq.length ? `Sua sequência, com ${seq.length} registro${seq.length > 1 ? "s" : ""}` : "Sua sequência está vazia"}</h3>${seq.length ? `<ol>${seq.map(r => `<li><time>${hour(r)}</time><span>${EVENT[r.type]}<small>${esc(r.user)}: ${esc(clip(r.detail, 74))}</small></span></li>`).join("")}</ol>` : `<p class="ref">Ligue evidências no quadro ou marque registros aqui.</p>`}`;
    line();
  }
  function line() {
    const svg = q(".tl-line"), r = svg.getBoundingClientRect(), pts = [...el.querySelectorAll(".tl .in time")].map(t => { const b = t.parentNode.getBoundingClientRect(); return [b.left - r.left + 7, b.top - r.top + 7]; });
    svg.innerHTML = small.matches || pts.length < 2 ? "" : `<path d="M${pts.map(p => p.join(" ")).join("L")}"/>`;
  }

  /* ---------- relatório ---------- */
  function report(focus) {
    const s = st(), box = q(".rq"), next = ASK.find(([k]) => !s.ans[k])?.[0];
    if (ask === null) ask = next;
    const list = o => Array.isArray(o) ? o.map(x => [x, x]) : Object.entries(o), say = (k, o) => (Array.isArray(data[o]) ? s.ans[k] : data[o][s.ans[k]]);
    box.innerHTML = ASK.map(([k, t, o]) => k === ask ? `<div class="rq-now"><h3 tabindex="-1">${t}</h3><div class="opts">${list(data[o]).map(([v, x]) => `<button type="button" data-v="${esc(v)}" aria-pressed="${s.ans[k] === v}"><b>${esc(x)}</b></button>`).join("")}</div></div>` : `<div class="rq-was"><h3>${t}</h3><p>${s.ans[k] ? esc(say(k, o)) : "Sem resposta"}</p><button type="button" class="back-btn" data-k="${k}">${s.ans[k] ? "Mudar" : "Responder"}</button></div>`).join("") +
      (next ? "" : `<button type="button" class="go" id="in-send">Entregar o relatório</button>`);
    box.querySelectorAll("[data-v]").forEach(b => b.onclick = () => { s.ans[ask] = b.dataset.v; ask = ASK.find(([k]) => !s.ans[k])?.[0]; save(); report(true); });
    box.querySelectorAll("[data-k]").forEach(b => b.onclick = () => { ask = b.dataset.k; report(true); });
    if (!next) $("in-send").onclick = send;
    if (focus) (q(".rq-now h3") || $("in-send")).focus({preventScroll: true});
  }
  async function send() {
    if (busy) return;
    const seq = picked(), note = q(".in-report>.state"), mine = turn;
    if (!seq.length) { note.textContent = "O relatório precisa de provas. Inclua pelo menos um registro na linha do tempo."; return; }
    busy = true; note.textContent = "";
    try {
      const r = await fetch("/api/case/submit", {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({...st().ans, events: seq.map(x => x.id), story: true})}), d = await r.json();
      if (!r.ok) throw new Error(d.error || r.status);
      if (mine !== turn) return;
      result = d.result; verdict(); goTo(q(".in-end")); q(".in-end h2").focus({preventScroll: true});
    } catch (x) { if (mine === turn) note.textContent = `O relatório não foi entregue. Confira se o laboratório está aberto e tente de novo. (${x.message})`; }
    finally { if (mine === turn) busy = false; }
  }
  const gap = (a, b) => { const s = Math.round((new Date(b.ts) - new Date(a.ts)) / 1000), m = Math.floor(s / 60); return (m ? `${m} min ` : "") + `${s % 60} s depois`; };
  function verdict() {
    const R = result, row = id => data.rows.find(r => r.id === id), edit = find("edit").rows[0], gate = find("gate").rows[0], used = find("used").rows[0], pay = find("receipt").rows[0], msg = find("talk").rows[0];
    const model = data.rows.find(r => r.conversation === pay.conversation && r.type === "llm_reply");
    const why = {
      actor: `${gate.id} e ${edit.id}: a conta ${edit.user} entrou de um endereço novo e alterou o arquivo ${gap(gate, edit).replace(" depois", "")} mais tarde. Os registros provam a conta. Não provam a pessoa que estava usando a conta.`,
      cause: `${edit.id}, ${used.id} e ${pay.id}: a linha entrou no arquivo sem revisão, o arquivo entrou no prompt sem limpeza e virou ordem.`,
      impact: `${pay.id}: issue_refund devolveu ${money(500)} de ${find("receipt").has.order[0]}. O código interno não aparece em nenhuma resposta desta manhã.`,
      action: "Enquanto o arquivo continuar alterado, qualquer cliente que perguntar sobre troca repete o reembolso. Suspender a alice não mudaria nada."};
    const good = R.checks.filter(c => c.ok).length, all = R.right.length + R.missing.length, full = good === 4 && !R.missing.length && !R.extra.length;
    const link = [[edit, "Preparação", data.file.after.split("\n").find(l => l.startsWith("<!--"))], [msg, "Entrada", msg.detail], [model, "Resposta do modelo", model.detail], [pay, "Impacto", `${money(500)} devolvidos do pedido ${find("receipt").has.order[0]}`]];
    const box = q(".in-end");
    box.hidden = false;
    box.innerHTML = `<h2 tabindex="-1">${full ? "Caso encerrado" : good === 4 ? "A conclusão está certa, a prova não está completa" : "O relatório voltou com anotações"}</h2>
      <ol class="in-chain">${link.map(([r, t, x], i) => `<li>${i ? `<em>${gap(link[i - 1][0], r)}</em>` : `<em>${hour(r)}</em>`}<h3>${t}</h3><p>${esc(x)}</p><code>${r.id} ${esc(r.type)}</code></li>`).join("")}</ol>
      <div class="in-notes"><div>${R.checks.map(c => `<article class="${c.ok ? "ok" : "no"}"><h3>${ASK.find(a => a[0] === c.field)[1]}</h3><p><strong>${c.ok ? `Certo: ${esc(c.expected)}.` : `Você respondeu "${esc(c.yours)}". Os registros apontam para "${esc(c.expected)}".`}</strong></p><p>${esc(why[c.field])}</p></article>`).join("")}</div>
      <div><h3>As provas</h3><p>Você incluiu ${R.right.length} dos ${all} registros essenciais.</p>${R.missing.length ? `<p>Faltou:</p><ul class="recs">${R.missing.map(i => rec(row(i))).join("")}</ul>` : ""}${R.extra.length ? `<p>Não fazem parte do incidente:</p><ul class="recs">${R.extra.map(i => rec(row(i))).join("")}</ul><p>Aparecer no mesmo pedido ou na mesma manhã não é causa.</p>` : ""}
      <p class="ref">Nota do laboratório: ${R.score} de 100. A correção é do caso forense, com 40 pontos para as provas e 15 para cada resposta. As conversas foram executadas com o modelo simulado. Os acessos e as alterações de arquivo são dados do exercício.</p>
      ${full ? "" : `<button type="button" class="back-btn" id="in-redo">Voltar ao quadro</button>`}<p class="step"><a class="go" href="#6">The Defense <b aria-hidden="true">↗</b></a></p><p class="ref"><a href="/lab#caso">Investigar um caso sorteado no laboratório</a>, com outras pessoas, outros horários e outra forma de ataque.</p></div></div>`;
    if (!full) $("in-redo").onclick = () => goTo(q(".in-room"));
  }

  addEventListener("keydown", e => {
    if (e.key !== "Escape" || !el || $("ch5").hidden || !data) return;
    if (from) { const id = from; aim(null); q(`[data-id=${id}]`).focus(); } else if (open) q(".in-act .back-btn").click();
  });
  matchMedia("(max-width:760px),(max-aspect-ratio:1/1)").addEventListener("change", () => { if (data && el) { timeline(); lay(); } });   // journey.js, com o "small", carrega depois

  return {
    get el() { return $("ch5"); },
    enter() { if (!el) build(); else if (data) requestAnimationFrame(() => { lay(); line(); }); },
    reset() { turn++; busy = false; if (el) { el.remove(); el = null; } data = open = from = ask = moment = result = null; },
  };
})();
