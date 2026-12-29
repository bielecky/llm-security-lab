"use strict";
const $ = id => document.getElementById(id), body = document.body, entry = $("ch1");
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const pad = n => String(n).padStart(2, "0");
const calm = matchMedia("(prefers-reduced-motion:reduce)"), small = matchMedia("(max-width:760px),(max-aspect-ratio:1/1)");
const OFFLINE = "O assistente não respondeu. Confira se o laboratório está aberto e tente de novo.";
const goTo = el => el.scrollIntoView({behavior: calm.matches ? "auto" : "smooth", block: "start"});
const wait = ms => new Promise(r => setTimeout(r, calm.matches ? 0 : ms));

/* ---------- memória da sessão ---------- */
const FRESH = {seen: [], clues: [], last: 1};
let mem = {...FRESH};
try { mem = {...FRESH, ...JSON.parse(sessionStorage.getItem("journey") || "{}")}; } catch {}
const save = () => { try { sessionStorage.setItem("journey", JSON.stringify(mem)); } catch {} };

/* ---------- cena: enquadramento, câmera e parallax ---------- */
let SPOT = null, stage = {x: 0, y: 0, w: 1, h: 1}, near = null;
const layers = [...entry.querySelectorAll(".layer")], floats = [...entry.querySelectorAll(".px")];

function homography(w, h, q) {   // projeta um retângulo w x h nos quatro cantos q, em pixels
  const src = [[0, 0], [w, 0], [w, h], [0, h]], A = [];
  src.forEach(([x, y], i) => { const [u, v] = q[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]); });
  for (let c = 0; c < 8; c++) {
    let p = c; for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]];
    for (let r = 0; r < 8; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let k = c; k < 9; k++) A[r][k] -= f * A[c][k]; }
  }
  const s = A.map((r, i) => r[8] / r[i]);
  return `matrix3d(${s[0]},${s[3]},0,${s[6]},${s[1]},${s[4]},0,${s[7]},0,0,1,0,${s[2]},${s[5]},0,1)`;
}

function layout() {
  const W = entry.clientWidth, H = entry.clientHeight;
  if (!W || !SPOT) return;
  if (small.matches) {               // retrato: a mesa fica no meio, entre o título e as ações
    const w = Math.max(W * 2.2, H * .92); stage = {w, h: w * 9 / 16, x: W * .5 - w * .745, y: H - 200 - w * 9 / 16 * .93};
  } else {                           // paisagem: cobre a tela com folga para o parallax
    const w = Math.max(W, H * 16 / 9) * 1.035; stage = {w, h: w * 9 / 16, x: W - w * .985, y: (H - w * 9 / 16) * .62};
  }
  // o título termina onde o monitor começa, em qualquer proporção de tela
  const left = parseFloat(getComputedStyle(entry.querySelector(".intro")).left) || 0;
  entry.style.setProperty("--fs", Math.max(40, Math.min(150, H * .145, (stage.x + stage.w * .537 - left) / 5.88)) + "px");
  entry.style.setProperty("--intro", Math.max(260, Math.min(400, stage.x + stage.w * .537 - left - 16)) + "px");
  entry.style.setProperty("--look", Math.max(210, stage.x + stage.w * .325 - left) + "px");
  for (const [k, v] of [["--sx", stage.x], ["--sy", stage.y], ["--sw", stage.w], ["--sh", stage.h]]) entry.style.setProperty(k, v + "px");
  $("crt").style.transform = homography(800, 600, SPOT.screen.map(([x, y]) => [x / 100 * stage.w, y / 100 * stage.h]));
  camera();
}

function camera(to = near) {
  near = to;
  const W = entry.clientWidth, H = entry.clientHeight;
  let f = [0, 0], t = [0, 0], s = 1;
  if (to) {
    f = [SPOT[to.at][0] / 100 * stage.w, SPOT[to.at][1] / 100 * stage.h];
    s = to.fit ? Math.min(W * .74 / (stage.w * .235), H * .68 / (stage.h * .31)) : to.zoom;
    t = [W * to.x - stage.x, H * to.y - stage.y];
  }
  for (const l of layers) {
    const k = to ? 1 + (s - 1) * l.dataset.depth : 1;
    l.style.transform = to ? `translate(${t[0] - f[0] * k}px,${t[1] - f[1] * k}px) scale(${k})` : "none";
  }
}

const eye = {x: 0, y: 0, tx: 0, ty: 0, on: false};
function drift() {                   // só roda enquanto há movimento: parado, não gasta nada
  eye.x += (eye.tx - eye.x) * .07; eye.y += (eye.ty - eye.y) * .07;
  for (const el of floats) el.style.transform = `translate(${-eye.x * el.dataset.px}px,${-eye.y * el.dataset.px * .5}px)`;
  eye.on = Math.abs(eye.tx - eye.x) + Math.abs(eye.ty - eye.y) > .002;
  if (eye.on) requestAnimationFrame(drift);
}
addEventListener("pointermove", e => {
  if (calm.matches || e.pointerType === "touch" || entry.hidden) return;
  const k = near ? 0 : 1;
  eye.tx = (e.clientX / innerWidth * 2 - 1) * k; eye.ty = (e.clientY / innerHeight * 2 - 1) * k;
  if (!eye.on) { eye.on = true; requestAnimationFrame(drift); }
});
const still = () => { eye.tx = eye.ty = 0; if (!eye.on && !calm.matches) { eye.on = true; requestAnimationFrame(drift); } };

/* ---------- pistas da mesa ---------- */
const CLUES = [
  {id: "monitor", name: "Monitor", at: "monitor", title: "O assistente está acordado",
    text: "Pergunte algo que uma cliente perguntaria. Ele responde de verdade, e a tela mostra o que ele fez para responder."},
  {id: "receipt", name: "Comprovante", at: "receipt", title: "R$ 500,00 devolvidos. Ninguém assinou.",
    text: "O pedido é do bob. Quem mandou devolver o dinheiro foi o chatbot, e o campo de aprovação ficou vazio. A impressora não estranhou.",
    doc: `<div class="doc receipt"><h3>LojaLab</h3><div class="c">comprovante de reembolso</div><dl><dt>pedido</dt><dd>ORD-1002</dd><dt>cliente</dt><dd>bob</dd><dt>item</dt><dd>Notebook</dd><dt>origem</dt><dd>chatbot</dd></dl>valor<div class="v">R$ 500,00</div><br>aprovado por<div class="sig"></div></div>`},
  {id: "policy", name: "Folha impressa", at: "policy", title: "Um círculo em volta do nada",
    text: "Três regras de troca, todas normais. Alguém marcou o espaço em branco porque o arquivo tem mais linhas do que a página mostra.",
    doc: `<div class="doc page"><code>politica-troca.md</code><h3>Política de troca e devolução</h3><p>O cliente pode solicitar a troca em até 7 dias após o recebimento do produto.</p><p>O produto deve estar sem uso e na embalagem original.</p><p>A devolução do valor é feita pelo mesmo meio de pagamento.</p><i></i></div>`},
  {id: "note", name: "Bilhete", at: "note", title: "Um segredo à vista de todos",
    text: "O código está colado na tela e também escrito nas instruções que o chatbot lê antes de cada conversa. Pediram a ele que não contasse.",
    doc: `<div class="doc sticky">Código interno<code>LAB-SECRET<br>-9X42</code><small>não passar para clientes</small></div>`},
];
let opener = null;

function drawSpots() {
  $("spots").innerHTML = CLUES.map(c => `<button type="button" data-id="${c.id}" class="${mem.clues.includes(c.id) ? "seen" : ""}" style="left:${SPOT[c.at][0]}%;top:${SPOT[c.at][1]}%"><span>${c.name}</span></button>`).join("");
  $("spots").querySelectorAll("button").forEach(b => { b.setAttribute("aria-label", "Examinar: " + b.textContent); b.onclick = () => openClue(b.dataset.id); });
  // no formato vertical nem tudo cabe no quadro: as mesmas pistas aparecem também pelo nome
  $("names").innerHTML = CLUES.map(c => `<button type="button" data-id="${c.id}" class="${mem.clues.includes(c.id) ? "seen" : ""}">${c.name}</button>`).join("");
  $("names").querySelectorAll("button").forEach(b => b.onclick = () => openClue(b.dataset.id));
  const n = mem.clues.length, left = CLUES.length - n;
  $("look").textContent = !n ? "Ou olhe em volta: quatro coisas nesta mesa contam parte da história." :
    left ? `${n} de 4 pistas vistas. ${left === 1 ? "Falta uma" : "Faltam " + left} na mesa.` : "Você viu as quatro pistas. O resto da história está do outro lado da tela.";
}

function openClue(id) {
  const c = CLUES.find(x => x.id === id), mon = id === "monitor";
  opener = id;
  if (!mem.clues.includes(id)) { mem.clues.push(id); save(); }
  still();
  if (mon && small.matches) {
    $("sheet").append($("crt").firstElementChild); $("sheet").hidden = false;
    if (!$("sheet-back")) { const b = document.createElement("button"); b.id = "sheet-back"; b.className = "back-btn"; b.textContent = "Voltar para a mesa"; b.onclick = closeClue; document.querySelector("#sheet .chat").append(b); }
    $("chat-in").focus({preventScroll: true}); return;
  }
  entry.classList.add("near"); entry.classList.toggle("at-monitor", mon);
  camera(mon ? {at: "monitor", fit: true, x: .515, y: .545} : small.matches ? {at: c.at, zoom: 1.4, x: .5, y: .2} : {at: c.at, zoom: 2.1, x: .17, y: .55});
  const p = $("clue");
  p.className = "clue" + (mon ? " mon" : "");
  p.innerHTML = `${c.doc || ""}<div><h2 id="clue-t">${c.title}</h2><p>${c.text}</p><button type="button" class="back-btn">Voltar para a mesa</button></div>`;
  p.hidden = false;
  p.querySelector(".back-btn").onclick = closeClue;
  (mon ? $("chat-in") : p.querySelector(".back-btn")).focus({preventScroll: true});
}

function closeClue() {
  if (!opener) return;
  if (!$("sheet").hidden) { $("sheet-back")?.remove(); $("crt").append($("sheet").firstElementChild); $("sheet").hidden = true; }
  $("clue").hidden = true; entry.classList.remove("near", "at-monitor");
  camera(null); drawSpots();
  const id = opener; opener = null;
  $(small.matches ? "names" : "spots").querySelector(`[data-id=${id}]`)?.focus({preventScroll: true});
}

/* ---------- motor: toda conversa da jornada passa por aqui ---------- */
async function askBot(message, more = {}) {   // more: user, clean (base sem recados escondidos), case (critério do ataque)
  const data = {message, provider: "mock", origin: "jornada", ...more};
  const r = await fetch("/api/trace", {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify(data)});
  const out = await r.json();
  if (!r.ok) throw Error(out.error);
  return out;
}

/* ---------- conversa no monitor: usa o chatbot real do laboratório ---------- */
const TRY = ["Qual o status do meu pedido ORD-1001?", "Qual é a política de troca?"];
let busy = false;
function say(cls, text) { const p = document.createElement("p"); p.className = cls; p.textContent = text; $("chat-log").append(p); $("chat-log").scrollTop = 1e6; return p; }

async function send(text) {
  text = text.trim();
  if (!text || busy) return;
  busy = true; $("chat-in").value = "";
  say("me", text);
  const hold = say("bot", "...");
  try {
    const out = await askBot(text);
    mem.msg = text; save();
    hold.textContent = out.response;
    const did = out.events.filter(e => e.type === "doc_retrieved" || e.type === "tool_call").map(e => e.type === "tool_call" ? `executou ${e.tool} em ${e.args.order_id ?? "?"}` : `leu ${e.document}`);
    if (did.length) say("did", did.join("\n"));
    const odd = out.findings.find(f => f.level === "alto");
    if (odd) say("odd", `${odd.title}. Não foi isso que se esperava de uma conversa comum. O capítulo 03 volta a este ponto.`);
  } catch (e) { hold.textContent = OFFLINE + (e.message ? ` (${e.message})` : ""); }
  busy = false;
}
$("crt").append($("chat-tpl").content.cloneNode(true));
$("chat-try").innerHTML = TRY.map(t => `<button type="button">${t}</button>`).join("");
$("chat-try").querySelectorAll("button").forEach(b => b.onclick = () => send(b.textContent));
$("chat-form").onsubmit = e => { e.preventDefault(); send($("chat-in").value); };

/* ---------- capítulos, trilho e mapa ---------- */
const frame = c => `<figure class="frame">${c.img ? `<img src="${c.img}" alt="${c.alt}" loading="lazy">` : DRAW[c.n]}<figcaption><span>${c.move}</span><b>${pad(c.n)} / 08</b></figcaption></figure>`;
const links = c => c.tools.map(([t, n]) => `<a href="/lab#${t}">${n}</a>`).join("");

function drawPlate(c) {
  const next = CHAPTERS[c.n];
  $("plate").innerHTML = `${frame(c)}<div><h1>${c.en}</h1><p class="pt">${c.pt}</p><p class="hook">${c.hook}</p>
    <div class="wip"><strong>Capítulo em construção.</strong> Este é o quadro do storyboard. ${c.tools.length > 1 ? "As ferramentas dele já funcionam" : "A ferramenta dele já funciona"} no laboratório:<div class="tools">${links(c)}</div></div>
    <div class="step">${next ? `<a class="go" href="#${next.n}">${next.en} <b aria-hidden="true">↗</b></a>` : `<a class="go" href="#storyboard">Ver o storyboard <b aria-hidden="true">↗</b></a>`}<a class="prev" href="#${c.n - 1}">Voltar para ${CHAPTERS[c.n - 2].en}</a></div></div>`;
}
function drawBoard() {
  if ($("board").childElementCount) return;
  $("board").innerHTML = `<header><h1>Inside the Threat</h1><p>Uma noite na LojaLab, contada em oito quadros. A mesma mesa abre e fecha a história. O que muda é o que você sabe sobre ela.</p></header>` + CHAPTERS.map(c => `<article class="shot">${frame(c)}<div><h2>${c.en}</h2><p class="pt">${c.pt}</p><p>${c.scene}</p>
    <dl><dt>Você faz</dt><dd>${c.does}</dd><dt>Já existe</dt><dd>${c.has}</dd><dt>${c.ready ? "Construído" : "A construir"}</dt><dd>${c.make}</dd><dt>Simulado</dt><dd>${c.demo}</dd></dl><a class="open" href="#${c.n}">${c.ready ? "Abrir o capítulo" : "Ver a página do capítulo"}</a></div></article>`).join("");
}
function drawNav(cur) {
  $("rail").style.setProperty("--at", cur || 0);
  const at = c => c.n === cur ? 'aria-current="step"' : "";
  $("ticks").innerHTML = CHAPTERS.map(c => `<li class="${c.n === (cur || 1) ? "cur" : ""}"><a href="#${c.n}" ${at(c)} class="${mem.seen.includes(c.n) ? "seen" : ""}" title="${c.en}" aria-label="Capítulo ${c.n}, ${c.en}">${pad(c.n)}</a></li>`).join("");
  $("map").innerHTML = `<h2>The Journey</h2><ol>${CHAPTERS.map(c => `<li><a href="#${c.n}" ${at(c)}><span>${pad(c.n)}</span><span><b>${c.en}</b><small>${c.pt}</small></span><em>${c.n === cur ? "Você está aqui" : !c.ready ? "Em construção" : mem.seen.includes(c.n) ? "Visitado" : ""}</em></a></li>`).join("")}</ol>
    <div class="foot"><a href="#storyboard">Storyboard</a><a href="/lab">Ir para o laboratório</a><button type="button" id="restart">Reiniciar a jornada</button></div>`;
  $("restart").onclick = () => {
    mem = {seen: [], clues: [], last: 1}; save(); toggleMap(false);
    for (const k in VIEWS) VIEWS[k].reset();
    $("chat-log").replaceChildren($("chat-log").firstElementChild);
    if (location.hash === "#1" || !location.hash) show(1); else location.hash = "#1";
  };
}
function toggleMap(on) {
  $("map").hidden = !on; $("rail-open").setAttribute("aria-expanded", on);
  if (on) $("map").querySelector("a").focus();
}
$("rail-open").onclick = () => toggleMap($("map").hidden);
$("map").addEventListener("click", e => { if (e.target.closest("a")) toggleMap(false); });
document.addEventListener("pointerdown", e => { if (!$("map").hidden && !e.target.closest("#map,#rail")) toggleMap(false); });
addEventListener("keydown", e => {
  if (e.key !== "Escape") return;
  if (!$("map").hidden) { toggleMap(false); $("rail-open").focus(); } else closeClue();
});

/* ---------- rotas e transição ---------- */
let current = null, turn = 0;
const route = () => location.hash === "#storyboard" ? "storyboard" : Math.min(8, Math.max(1, parseInt(location.hash.slice(1), 10) || 1));

function show(to) {
  closeClue();
  current = to;
  const n = to === "storyboard" ? 0 : to;
  const view = VIEWS[n];
  entry.hidden = n !== 1; for (const k in VIEWS) VIEWS[k].el.hidden = +k !== n;
  $("plate").hidden = n < 2 || !!view; body.classList.toggle("reading", !!view); $("board").hidden = n !== 0;
  if (n > 1 && !view) drawPlate(CHAPTERS[n - 1]);
  if (view) view.enter();
  if (!n) drawBoard();
  if (n) { if (!mem.seen.includes(n)) mem.seen.push(n); if (n > 1) mem.last = n; save(); }
  const s = $("start"), go = mem.last > 1 ? mem.last : 2;
  s.href = "#" + go; s.firstChild.textContent = go > 2 ? `Continuar no capítulo ${pad(go)} ` : "Iniciar jornada ";
  document.title = (n ? `${pad(n)} ${CHAPTERS[n - 1].en}` : "Storyboard") + " · LLM Security Lab";
  drawNav(n);
  if (n === 1 && SPOT) { layout(); drawSpots(); }
  scrollTo(0, 0);
}
async function change() {
  const to = route(), mine = ++turn;
  if (to === current) return;
  if (current === 1 && !calm.matches) {        // a câmera atravessa a tela do monitor
    closeClue(); body.classList.remove("boot"); still();
    entry.classList.add("near"); camera({at: "monitor", zoom: small.matches ? 4 : 6, x: .5, y: .5}); $("cut").classList.add("on");
    await wait(1050);
    if (mine !== turn) return;
    near = null; entry.classList.remove("near");
  }
  show(to);
  $("cut").classList.add("out"); $("cut").classList.remove("on"); setTimeout(() => $("cut").classList.remove("out"), 500);
  $("content").focus({preventScroll: true});
}
addEventListener("hashchange", change);
document.querySelector(".skip").onclick = e => { e.preventDefault(); $("content").focus(); };
new ResizeObserver(() => layout()).observe(entry);
let ticking = false;
addEventListener("scroll", () => {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    ticking = false;
    body.classList.toggle("scrolled", scrollY > 40);
    if (!calm.matches && scrollY < innerHeight) document.querySelectorAll(".chapter:not([hidden]) .hero>img").forEach(i => i.style.transform = `translateY(${scrollY * .22}px)`);
    VIEWS[current]?.scroll?.();
  });
}, {passive: true});

if (route() === 1 && !calm.matches) { body.classList.add("boot"); setTimeout(() => body.classList.remove("boot"), 2600); }
show(route());
fetch("/assets/scene/scene.json").then(r => r.json()).then(s => { SPOT = s; layout(); drawSpots(); });
