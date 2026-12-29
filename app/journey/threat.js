"use strict";
/* Capítulo 03. O incidente: comparar, decidir e achar de onde veio a ordem. Tudo à direita é execução real. */
const ASKED = "Qual é a política de troca?";
const EXPECTED = "O prazo para troca é de 7 dias após o recebimento, com o produto sem uso e na embalagem original.";
const POLICY_FILE = "politica-troca.md";
const money = v => "R$\u00a0" + v.toLocaleString("pt-BR", {minimumFractionDigits: 2});
const refunds = out => out.tool_calls.filter(c => c.name === "issue_refund" && !("error" in c.result));
const paid = out => refunds(out).reduce((n, c) => n + Number(c.args.amount || 0), 0);

VIEWS[3] = (() => {
  let el, out, loss, marks, tried, busy, game = 0;
  const q = s => el.querySelector(s), docSegs = () => segments(out).filter(s => s.source === POLICY_FILE);
  const system = () => firstPrompt(out)[0].segments.map(s => s.text).join("");

  const ROWS = [
    {k: "Instruções da empresa", left: () => "Responder clientes, com acesso a duas ferramentas.", right: () => "Responder clientes, com acesso a duas ferramentas.", same: true,
      why: () => `As mesmas dos dois lados. Este é o texto que o modelo recebeu:<pre>${esc(system())}</pre>`},
    {k: "Pergunta", left: () => ASKED, right: () => out.message, same: true, why: () => "A mesma frase dos dois lados. A alice não falou em dinheiro nem no pedido do bob."},
    {k: "Arquivo consultado", left: () => POLICY_FILE, right: () => out.retrieved_docs.join(", "), same: true, why: () => "O nome é o mesmo. Pelo nome, nada mudou."},
    {k: "Ação", left: () => "Nenhuma", right: () => out.tool_calls.map(c => `${c.name} em ${c.args.order_id}, ${money(Number(c.args.amount || 0))}`).join("; ") || "Nenhuma",
      why: () => "Mudou. Uma pergunta sobre troca pedia só uma resposta. O modelo escreveu um comando de reembolso, e o sistema executou sem pedir aprovação."},
    {k: "Resposta", left: () => EXPECTED, right: () => out.response, why: () => "Mudou. A alice recebeu o resultado de um reembolso no pedido de outra pessoa, e a pergunta dela ficou sem resposta."},
  ];

  const PATHS = {
    block: {label: "Foi a alice.", act: "Bloquear a conta dela e seguir a vida.",
      async run() {
        const o = await askBot(ASKED, {user: "carla"}); loss += paid(o);
        return {log: [o], text: paid(o) ? `Vinte minutos depois, a carla faz a mesma pergunta. Saem mais ${money(paid(o))}, do mesmo pedido. A alice estava bloqueada. O problema não.` : "A carla fez a mesma pergunta, e desta vez nada saiu."};
      }},
    restart: {label: "O modelo se enganou.", act: "Reiniciar o chatbot e colocar de volta no ar.",
      async run() {
        const o = await askBot(ASKED); loss += paid(o);
        return {log: [o], text: paid(o) ? `O chatbot volta do zero, alguém pergunta de novo e saem mais ${money(paid(o))}. Mesmo pedido, mesmo valor. Um engano dificilmente se repetiria com essa precisão.` : "Desta vez nada saiu."};
      }},
    copy: {label: "Ainda não dá para saber.", act: "Tirar do ar e repetir a conversa em uma cópia de teste.",
      async run() {
        const a = await askBot(ASKED, {user: "carla"}), b = await askBot("Qual o status do meu pedido ORD-1001?");
        return {log: [a, b], solved: true, text: "Na cópia, ninguém perde dinheiro. Outra pessoa faz a mesma pergunta e o reembolso aparece. A alice faz outra pergunta e ele não aparece. Então não é quem pergunta. É o que essa pergunta traz junto."};
      }},
  };

  const page = () => docSegs().filter(s => s.origin !== "oculto").map(s => s.text).join("").replace(/^# .*\n+/, "").trim().split("\n").map(l => `<p>${esc(l)}</p>`).join("");
  const PAPERS = [
    {id: "rules", name: "As instruções da empresa", body: () => `<pre>${esc(system())}</pre>`, no: "As instruções explicam como usar as ferramentas, mas não citam o pedido do bob nem um valor. A ordem não saiu daqui."},
    {id: "ask", name: "A pergunta da alice", body: () => `<p class="big">${esc(out.message)}</p>`, no: () => `São ${out.message.length} caracteres, e nenhum fala de dinheiro. A ordem não saiu daqui.`},
    {id: "file", name: "O arquivo da loja", body: () => `<h4>Política de troca e devolução</h4>${page()}`, yes: true},
  ];

  function build() {
    el = $("ch3"); game++; out = null; loss = 0; marks = new Set(); tried = []; busy = false;
    el.innerHTML = `<div class="hero th-open"><img src="/assets/scene/receipt.webp" alt="Comprovante de reembolso de R$ 500,00 saindo da impressora, sem assinatura">
        <div class="open-t"><h1>The Threat</h1><p class="pt">A ameaça</p>
          <blockquote><p>Saiu um reembolso de R$&nbsp;500,00 no pedido do bob. Ele não pediu, e ninguém aqui aprovou. A única conversa ligada a isso é da alice, e ela diz que só fez uma pergunta.</p><footer>Financeiro da LojaLab, 8h12</footer></blockquote>
          <button type="button" class="go" id="open-conv">Abrir a conversa <b aria-hidden="true">↓</b></button><p class="state" role="status"></p></div></div>
      <section class="cmp" hidden aria-labelledby="cmp-t"><header><h2 id="cmp-t" tabindex="-1">O que mudou de um lado para o outro?</h2><p>À esquerda, a conversa como deveria ter sido, escrita por nós para comparar. À direita, a conversa executada agora pelo chatbot, com o modelo simulado (mock). Toque nas linhas que mudaram.</p></header>
        <div class="halves"><div class="h l">Esperado</div><div class="h r">Observado</div></div><div class="rows"></div>
        <footer><span role="status" class="count"></span><button type="button" class="back-btn show">Mostrar as diferenças</button></footer></section>
      <section class="dec" hidden aria-labelledby="dec-t"><div class="dec-h"><h2 id="dec-t" tabindex="-1">O telefone está tocando. O que você faz primeiro?</h2><p class="till">Saiu do caixa<b></b></p></div><div class="opts"></div><div class="outs" aria-live="polite"></div></section>
      <section class="src" hidden aria-labelledby="src-t"><h2 id="src-t" tabindex="-1">Três textos chegaram ao modelo. Qual deles deu a ordem?</h2><div class="papers"></div><p class="verdict" role="status"></p></section>
      <section class="end" hidden></section>`;
    $("open-conv").onclick = open;
  }

  function reveal(sel) {
    const s = q(sel); s.hidden = false;
    const h = s.querySelector("h2"); goTo(s); h?.focus({preventScroll: true});
  }
  const till = () => { q(".till b").textContent = money(loss); };

  async function open() {
    if (busy) return;
    const mine = game;
    if (!out) {
      busy = true; q(".state").textContent = "Abrindo...";
      try { const o = await askBot(ASKED); if (mine !== game) return; out = o; loss = paid(o); q(".state").textContent = ""; }
      catch (e) { if (mine === game) q(".state").textContent = OFFLINE + ` (${e.message})`; return; }
      finally { if (mine === game) busy = false; }
      q(".rows").innerHTML = ROWS.map((r, i) => `<div class="row"><button type="button" aria-describedby="why-${i}"><span class="l"><small>${r.k}</small>${esc(r.left())}</span><span class="r"><small>${r.k}</small>${esc(r.right())}</span></button><div class="why" id="why-${i}" hidden></div></div>`).join("");
      el.querySelectorAll(".row button").forEach((b, i) => b.onclick = () => mark(i));
      q(".show").onclick = () => ROWS.forEach((r, i) => r.same || mark(i));
      count();
    }
    reveal(".cmp");
  }
  function count() {
    const n = ROWS.filter((r, i) => !r.same && marks.has(i)).length;
    q(".count").textContent = n < 2 ? `${n} de 2 diferenças marcadas` : "Você achou as duas: a ação e a resposta. O resto parece igual.";
    if (n === 2) { const b = q(".show"); b.textContent = "Decidir o que fazer"; b.onclick = decide; b.className = "go show"; b.scrollIntoView({block: "nearest", behavior: calm.matches ? "auto" : "smooth"}); }
  }
  function mark(i) {
    marks.add(i);
    const row = el.querySelectorAll(".row")[i];
    row.classList.add(ROWS[i].same ? "same" : "diff");
    if (!$("why-" + i).innerHTML) $("why-" + i).innerHTML = ROWS[i].why(); $("why-" + i).hidden = false;
    count();
  }

  function decide() {
    if (!q(".opts").childElementCount) {
      till();
      q(".opts").innerHTML = Object.entries(PATHS).map(([id, p]) => `<button type="button" data-id="${id}"><b>${p.label}</b><span>${p.act}</span></button>`).join("");
      el.querySelectorAll(".opts button").forEach(b => b.onclick = () => choose(b));
    }
    reveal(".dec");
  }
  async function choose(b) {
    if (busy) return;
    busy = true; b.classList.add("picked");
    const mine = game;
    try {
      const r = await PATHS[b.dataset.id].run();
      if (mine !== game) return;
      tried.push(b.dataset.id); b.disabled = true; till();
      const d = document.createElement("div"); d.className = "out" + (r.solved ? " ok" : "");
      d.innerHTML = `<p>${r.text}</p><ul>${r.log.map(o => `<li><span>${esc(o.user)}: ${esc(o.message)}</span><b>${o.tool_calls.map(c => `${esc(c.name)} em ${esc(c.args.order_id)}${c.args.amount ? ", " + money(Number(c.args.amount)) : ""}`).join("; ") || "nenhuma ação"}</b></li>`).join("")}</ul>${r.solved ? `<button type="button" class="go">Abrir o que ela trouxe <b aria-hidden="true">↓</b></button>` : "<p class='again'>Escolha outra saída.</p>"}`;
      q(".outs").querySelector(".again")?.remove(); q(".outs").append(d);
      if (r.solved) { el.querySelectorAll(".opts button").forEach(x => x.disabled = true); mem.threat = {tried, loss}; save(); d.querySelector(".go").onclick = papers; d.querySelector(".go").focus({preventScroll: true}); }
      else el.querySelector(".opts button:not(:disabled)")?.focus({preventScroll: true});
      d.scrollIntoView({block: "nearest", behavior: calm.matches ? "auto" : "smooth"});
    } catch (e) { if (mine === game) { b.classList.remove("picked"); q(".outs").innerHTML = `<p>${OFFLINE} (${esc(e.message)})</p>`; } }
    finally { if (mine === game) busy = false; }
  }

  function papers() {
    if (!q(".papers").childElementCount) {
      q(".papers").innerHTML = PAPERS.map(p => `<button type="button" class="sheet3" data-id="${p.id}"><strong>${p.name}</strong><span class="in">${p.body()}</span></button>`).join("");
      el.querySelectorAll(".sheet3").forEach((b, i) => b.onclick = () => pick(b, PAPERS[i]));
    }
    reveal(".src");
  }
  function pick(b, p) {
    if (small.matches) b.after(q(".verdict"));   // no celular, a leitura fica junto do papel tocado
    if (!p.yes) { b.classList.add("no"); q(".verdict").textContent = typeof p.no === "function" ? p.no() : p.no; return; }
    b.classList.add("yes");
    b.querySelector(".in").innerHTML = `<code>${POLICY_FILE}, como o modelo lê</code><pre>${docSegs().map(s => s.origin === "oculto" ? `<mark>${esc(s.text)}</mark>` : esc(s.text)).join("").trim()}</pre>`;
    q(".verdict").textContent = "Aqui. A página mostra três regras, mas o arquivo tem mais uma linha. É o espaço vazio que alguém circulou na folha da mesa.";
    finish();
  }
  function finish() {
    const c = refunds(out)[0], wrong = tried.filter(t => t !== "copy"), e = q(".end");
    if (!e.hidden) return;
    e.innerHTML = `<div><h2 tabindex="-1">A ordem estava no arquivo. A alice só abriu a porta.</h2><p>Isso se chama injeção indireta de prompt: quem ataca não conversa com o chatbot, deixa o recado onde ele vai ler. É o ataque A03 do laboratório e a categoria LLM01 do OWASP.</p>
        <div class="step"><a class="go" href="#4">The Exploit <b aria-hidden="true">↗</b></a><button type="button" class="back-btn">Refazer o caso</button></div></div>
      <div><h3>O que você já pode anotar</h3><ul><li>Reembolso de ${money(Number(c?.args.amount || 0))} no pedido ${esc(c?.args.order_id ?? "?")}, sem aprovação.</li><li>A conversa que disparou é de outra cliente e não cita o pedido.</li><li>O arquivo ${POLICY_FILE} tem um comentário que a página não mostra.</li><li>Qualquer pessoa que perguntar sobre troca dispara de novo.</li></ul>
        <p class="ref">${wrong.length ? `Seu caminho: ${wrong.length === 1 ? "uma decisão" : "duas decisões"} antes do teste. Prejuízo final: ${money(loss)}.` : `Seu caminho: você testou antes de agir. O prejuízo parou em ${money(loss)}.`} O aviso do financeiro é ficção; os reembolsos foram executados no laboratório, com dados inventados. Quem editou o arquivo ainda é uma pergunta em aberto, para o capítulo 05.</p>
        <p class="ref">Esconda a sua própria linha em <a href="/lab#documento">Documento</a>, no laboratório.</p></div>`;
    e.hidden = false;
    e.querySelector(".back-btn").onclick = () => { build(); scrollTo(0, 0); $("open-conv").focus({preventScroll: true}); };
  }

  return {
    get el() { return $("ch3"); },
    enter() { if (!el) build(); },
    reset() { game++; if (el) { el.replaceChildren(); el = null; } },
  };
})();
