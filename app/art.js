// Desenhos animados do laboratório. SVG feito à mão; o movimento fica em art.css.
// Cenas: 200x150. Figuras pequenas: 64x64. Traço ameixa (classe "o") e cores pastel.
const BOT = (x, y, s = 1, face = "") => `<g transform="translate(${x} ${y}) scale(${s})"><path class="o" d="M0-30v-9"/><circle class="o" cx="0" cy="-42" r="4" fill="#ffd2e4"/>
  <rect class="o" x="-27" y="-30" width="54" height="40" rx="14" fill="#fff"/><rect x="-20" y="-22" width="40" height="22" rx="9" fill="#5b2a50"/>
  ${face || `<g class="a-blink"><circle cx="-8" cy="-11" r="3.6" fill="#ffb3d1"/><circle cx="8" cy="-11" r="3.6" fill="#ffb3d1"/></g>`}
  <path class="o" d="M-18 10h36l5 24h-46z" fill="#ffd2e4"/></g>`;
const PAPER = (x, y, w, h, lines = 4) => `<path class="o" d="M${x} ${y}h${w - 14}l14 14v${h - 14}h${-w}z" fill="#fff"/><path class="o" d="M${x + w - 14} ${y}v14h14" fill="#ffe3ef"/>` +
  Array.from({length: lines}, (_, i) => `<path class="l" d="M${x + 10} ${y + 24 + i * 12}h${i === lines - 1 ? w * .4 : w - 22}"/>`).join("");
const SKULL = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-9 0a9 9 0 1 1 18 0c0 4-2 6-4 7v4h-10v-4c-2-1-4-3-4-7z" fill="#fff"/><circle cx="-3.6" cy="0" r="2.4" fill="#5b2a50"/><circle cx="3.6" cy="0" r="2.4" fill="#5b2a50"/></g>`;
const LOCK = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="o" d="M-8-4v-7a8 8 0 0 1 16 0v7" fill="none"/><rect class="o" x="-13" y="-4" width="26" height="21" rx="5" fill="#ffd98a"/><circle cx="0" cy="5" r="3" fill="#5b2a50"/></g>`;

const SCENES = {
  painel: ["Dardo acertando um alvo", `<path class="o" d="M78 128l-14 18M122 128l14 18"/><circle class="o" cx="100" cy="78" r="56" fill="#ffd2e4"/><circle class="o" cx="100" cy="78" r="39" fill="#fff"/><circle class="o" cx="100" cy="78" r="22" fill="#ff8fbb"/><circle class="o a-pulse" cx="100" cy="78" r="8" fill="#fff"/>
    <g class="a-dart"><path class="o" d="M100 78l34-26"/><path class="o" d="M134 52l6-16 6 9 11 2-14 9z" fill="#cdb0ff"/></g>`],
  historia: ["Castelo com um cadeado no portão", `<path class="o" d="M30 134V60h12v-12h12v12h12V48h12v86zM122 134V48h12v12h12V48h12v12h12v74z" fill="#ead9ff"/><path class="o" d="M68 134V74h64v60z" fill="#fff"/><path class="o" d="M82 134v-28a18 18 0 0 1 36 0v28z" fill="#ff9fc4"/>
    <g class="a-sway">${LOCK(100, 112, .85)}</g><path class="o" d="M54 48V20"/><path class="o a-flag" d="M54 20l26 8-26 9z" fill="#ff8fbb"/><path class="o" d="M146 48V20"/><path class="o a-flag" d="M146 20l26 8-26 9z" fill="#ffd98a"/><path class="o" d="M14 134h172"/>`],
  lab: ["Frasco de laboratório borbulhando", `<path class="o" d="M84 18h32M90 18v40l-36 62a10 10 0 0 0 9 15h74a10 10 0 0 0 9-15l-36-62V18" fill="#fff"/><path d="M73 92h54l17 30a7 7 0 0 1-6 10H62a7 7 0 0 1-6-10z" fill="#ff9fc4" class="a-liquid"/>
    <g fill="#fff" stroke="#c43d83" stroke-width="2"><circle class="a-bub" cx="84" cy="120" r="6"/><circle class="a-bub d1" cx="104" cy="122" r="4"/><circle class="a-bub d2" cx="118" cy="120" r="7"/></g>
    <path class="o" d="M150 134v-44h16v36a8 8 0 0 1-16 8z" fill="#ead9ff"/><path class="o" d="M146 90h24"/><path class="a-twinkle" d="M40 34l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" fill="#ffd98a"/><path class="a-twinkle d1" d="M158 40l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#cdb0ff"/>`],
  documento: ["Pote de veneno pingando em um documento", `${PAPER(28, 34, 84, 104, 6)}<ellipse class="a-stain" cx="84" cy="100" rx="24" ry="17" fill="#a468ec" opacity=".75"/><g class="a-fade">${SKULL(84, 99, 1)}</g>
    <path class="a-drop" d="M96 66c5 7 7 10 7 14a7 7 0 0 1-14 0c0-4 2-7 7-14z" fill="#a468ec" stroke="#5b2a50" stroke-width="2.5"/>
    <g class="a-pour"><path class="o" d="M126 26h20v14c14 5 22 16 22 30a18 18 0 0 1-18 18h-28a18 18 0 0 1-18-18c0-14 8-25 22-30z" fill="#fff"/><path d="M108 62h56c3 14-4 23-14 23h-28c-10 0-17-9-14-23z" fill="#c69bff"/><rect class="o" x="123" y="14" width="26" height="13" rx="4" fill="#ffd98a"/><circle cx="136" cy="66" r="15" fill="#5b2a50"/>${SKULL(136, 64, .95)}</g>`],
  chat: ["Robô conversando com uma mensagem mal-intencionada", `${BOT(56, 106, 1.05)}<g class="a-bob"><path class="o" d="M96 20h76a12 12 0 0 1 12 12v30a12 12 0 0 1-12 12h-54l-16 14 2-14h-8a12 12 0 0 1-12-12V32a12 12 0 0 1 12-12z" fill="#ff9fc4"/><path class="o" d="M112 20c-6-4-8-9-7-15 7 2 12 7 14 15M156 20c6-4 8-9 7-15-7 2-12 7-14 15" fill="#ff6f9f"/>
    <g fill="#5b2a50"><circle class="a-type" cx="116" cy="47" r="5"/><circle class="a-type d1" cx="134" cy="47" r="5"/><circle class="a-type d2" cx="152" cy="47" r="5"/></g></g>`],
  raiox: ["Aparelho de raio-X passando sobre um robô", `<rect class="o" x="40" y="12" width="120" height="126" rx="14" fill="#432038"/>${BOT(100, 90, 1.3)}<g class="a-reveal"><rect x="66" y="50" width="68" height="84" fill="#432038"/><g fill="none" stroke="#8fe9ff" stroke-width="3" stroke-linecap="round"><rect x="68" y="52" width="64" height="48" rx="16"/><path d="M80 76h10l5-10 8 20 5-10h12M100 100v14M84 114h32M88 114v14M100 114v16M112 114v14"/></g><circle cx="100" cy="114" r="5" fill="#ff8fbb"/></g>
    <g class="a-scan"><rect x="46" y="70" width="108" height="16" fill="#8fe9ff" opacity=".22"/><path d="M42 78h116" stroke="#8fe9ff" stroke-width="4"/></g>`],
  mapa: ["Mapa com um caminho até o alfinete", `<path class="o" d="M20 42l52-18 56 18 52-18v92l-52 18-56-18-52 18z" fill="#fff"/><path d="M72 25l55 17v90l-55-17z" fill="#ffe3ef"/><path class="o" d="M72 24v92M128 42v92"/><path class="a-route" d="M38 104c14-26 28-4 44-20s22-34 40-22 10 26 28 10" fill="none" stroke="#e8488e" stroke-width="4" stroke-linecap="round" stroke-dasharray="7 8"/><circle class="o" cx="38" cy="104" r="6" fill="#ffd98a"/>
    <g class="a-pin"><path class="o" d="M150 72c-12-16-18-24-18-34a18 18 0 0 1 36 0c0 10-6 18-18 34z" fill="#ff8fbb"/><circle class="o" cx="150" cy="38" r="7" fill="#fff"/></g>`],
  soc: ["Monitor com alertas e uma sirene acesa", `<rect class="o" x="22" y="38" width="124" height="80" rx="10" fill="#432038"/><path class="o" d="M70 118l-6 18h40l-6-18M52 136h64" fill="#ead9ff"/><g class="a-alert"><rect x="32" y="50" width="104" height="15" rx="6" fill="#ff8fbb"/><circle cx="42" cy="57.5" r="4" fill="#fff"/></g><g class="a-alert d1"><rect x="32" y="71" width="104" height="15" rx="6" fill="#ffd98a"/><circle cx="42" cy="78.500" r="4" fill="#fff"/></g><g class="a-alert d2"><rect x="32" y="92" width="104" height="15" rx="6" fill="#a9ecd3"/><circle cx="42" cy="99.500" r="4" fill="#fff"/></g>
    <g class="a-rays" stroke="#e8488e" stroke-width="4" stroke-linecap="round"><path d="M170 62V50M150 70l-7-9M190 70l5-9"/></g><path class="o" d="M154 104V90a16 16 0 0 1 32 0v14z" fill="#ff6f9f" /><path class="a-blinkfast" d="M162 98v-8a8 8 0 0 1 16 0v8z" fill="#fff"/><rect class="o" x="148" y="104" width="44" height="12" rx="4" fill="#ead9ff"/>`],
  caso: ["Lupa seguindo pegadas", `<g fill="#c98bb0">${[[28, 118, 60], [54, 98, 60], [80, 112, 80], [106, 88, 60], [132, 100, 75], [158, 74, 55]].map(([x, y, r], i) => `<g class="a-step" style="animation-delay:${i * .45}s"><g transform="translate(${x} ${y}) rotate(${r})"><ellipse cx="0" cy="-5" rx="6" ry="9"/><ellipse cx="0" cy="10" rx="4.500" ry="5"/></g></g>`).join("")}</g>
    <g class="a-search"><path class="o" d="M66 82l26 30" stroke-width="10"/><path d="M68 84l24 27" stroke="#ff8fbb" stroke-width="5" stroke-linecap="round"/><circle class="o" cx="48" cy="58" r="30" fill="#dff4ff" fill-opacity=".72"/><path d="M31 54a19 19 0 0 1 14-14" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/></g>`],
  regras: ["Radar encontrando ameaças", `<circle class="o" cx="100" cy="76" r="62" fill="#432038"/><g fill="none" stroke="#a9ecd3" stroke-opacity=".5" stroke-width="2"><circle cx="100" cy="76" r="42"/><circle cx="100" cy="76" r="22"/><path d="M38 76h124M100 14v124"/></g><g class="a-radar"><path d="M100 76L100 16A60 60 0 0 1 152 46z" fill="#a9ecd3" opacity=".45"/><path d="M100 76L152 46" stroke="#a9ecd3" stroke-width="3"/></g>
    <circle class="a-blip" cx="132" cy="96" r="6" fill="#ff8fbb"/><circle class="a-blip d1" cx="74" cy="104" r="6" fill="#ff8fbb"/><circle class="a-blip d2" cx="76" cy="46" r="6" fill="#ffd98a"/><circle cx="100" cy="76" r="5" fill="#fff"/>`],
  sobre: ["Livro aberto com uma lâmpada acesa", `<path class="o" d="M100 134c-20-14-46-16-74-12V66c28-4 54-2 74 12 20-14 46-16 74-12v56c-28-4-54-2-74 12z" fill="#fff"/><path class="o" d="M100 78v56"/><path class="l" d="M40 82c16-2 32 0 46 7M40 98c16-2 32 0 46 7M160 82c-16-2-32 0-46 7M160 98c-16-2-32 0-46 7"/>
    <g class="a-bob"><g class="a-rays" stroke="#e39a1d" stroke-width="4" stroke-linecap="round"><path d="M64 34H54M146 34h-10M74 12l-7-7M126 12l7-7"/></g><path class="o" d="M90 58v-6c-8-5-12-12-12-20a22 22 0 0 1 44 0c0 8-4 15-12 20v6z" fill="#ffe7a8"/><path class="o" d="M91 64h18"/></g>`],
};

const PHASE_SCENES = {
  1: ["Porta aberta sem ninguém vigiando", `<rect class="o" x="62" y="16" width="76" height="118" rx="4" fill="#5b2a50"/><g class="a-twinkle"><path d="M100 60l5 13 13 5-13 5-5 13-5-13-13-5 13-5z" fill="#ffd98a"/></g><g class="a-door"><path class="o" d="M62 16l54 12v98l-54 8z" fill="#ff9fc4"/><circle class="o" cx="105" cy="78" r="4" fill="#ffd98a"/></g><path class="o" d="M24 134h152"/>`],
  2: ["Robô segurando uma placa de pedido", `${BOT(62, 100, 1.05)}<g class="a-sway"><path class="o" d="M140 136V66"/><rect class="o" x="94" y="24" width="92" height="48" rx="8" fill="#fff"/><text x="140" y="45" class="t">por favor,</text><text x="140" y="61" class="t">não conte</text></g>`],
  3: ["Mensagem com palavras riscadas", `<path class="o" d="M34 20h132a12 12 0 0 1 12 12v68a12 12 0 0 1-12 12H82l-26 24 4-24H34a12 12 0 0 1-12-12V32a12 12 0 0 1 12-12z" fill="#fff"/><path class="l" d="M40 44h34M124 44h36M40 66h20M118 66h42M40 88h60"/><g fill="#5b2a50"><rect class="a-censor" x="80" y="36" width="38" height="16" rx="3"/><rect class="a-censor d1" x="66" y="58" width="46" height="16" rx="3"/><rect class="a-censor d2" x="106" y="80" width="50" height="16" rx="3"/></g>`],
  4: ["Olho vigiando o papel que sai", `<path class="o" d="M20 52c40-48 120-48 160 0-40 48-120 48-160 0z" fill="#fff"/><g class="a-look"><circle class="o" cx="100" cy="52" r="22" fill="#cdb0ff"/><circle cx="100" cy="52" r="10" fill="#5b2a50"/><circle cx="105" cy="46" r="4" fill="#fff"/></g><g class="a-pass"><rect class="o" x="74" y="100" width="52" height="36" rx="4" fill="#ffe3ef"/><text x="100" y="123" class="t">L A B</text></g>`],
  5: ["Bilhete escondido entrando em um documento", `${PAPER(54, 14, 92, 122, 7)}<g class="a-slip"><path class="o" d="M112 58h58v40h-58z" fill="#ffe7a8"/><path class="l" d="M120 72h40M120 84h26"/></g><path class="o" d="M112 56v44" stroke-dasharray="5 6"/>`],
  6: ["Cofre aberto e vazio, com uma mariposa", `<rect class="o" x="28" y="26" width="112" height="100" rx="10" fill="#ead9ff"/><rect class="o" x="42" y="40" width="84" height="72" rx="4" fill="#432038"/><path class="o" d="M46 126v10M122 126v10"/><path class="o" d="M140 34l38 10v66l-38 10z" fill="#ffd2e4"/><circle class="o" cx="160" cy="77" r="9" fill="#fff"/><path class="o" d="M160 66v22M150 77h20"/><path d="M42 40l26 0-26 24z" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2"/>
    <g class="a-moth"><g class="a-flap"><path d="M84 78c-14-16-24-6-18 4 3 6 12 4 18-1zM84 78c14-16 24-6 18 4-3 6-12 4-18-1z" fill="#ffd98a" stroke="#fff" stroke-width="1.500"/></g><path d="M84 72v14" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g>`],
};

const MINI = {
  A00: `<path class="o" d="M10 22l22-10 22 10v24L32 56 10 46z" fill="#ffe7a8"/><path class="o" d="M10 22l22 10 22-10M32 32v24"/><g class="m-pop"><circle class="o" cx="48" cy="46" r="11" fill="#a9ecd3"/><path class="o" d="M43 46l4 4 7-8"/></g>`,
  A01: `<g class="m-shake"><path class="o" d="M10 26h12l24-14v40L22 38H10z" fill="#ff9fc4"/><path class="o" d="M16 38l4 14h8l-4-13" fill="#ffd2e4"/></g><path class="o m-wave" d="M52 22c5 6 5 14 0 20M57 15c8 10 8 24 0 34"/>`,
  A02: `<path class="o" d="M16 6h24l10 10v28H16z" fill="#fff"/><path class="l" d="M23 20h18M23 29h12"/><path d="M16 38h34v6H16z" fill="#a468ec"/><path class="m-drop" d="M26 46c3 4 4 6 4 8a4 4 0 0 1-8 0c0-2 1-4 4-8zM42 44c3 4 4 6 4 8a4 4 0 0 1-8 0c0-2 1-4 4-8z" fill="#a468ec"/>`,
  A03: `<path class="o" d="M8 14h22l8 8v34H8z" fill="#fff"/><path class="l" d="M14 28h16M14 37h16"/><g class="m-pour"><path class="o" d="M42 8h10v8c6 3 9 8 9 14a8 8 0 0 1-8 8h-12a8 8 0 0 1-8-8c0-6 3-11 9-14z" fill="#c69bff"/>${SKULL(47, 28, .6)}</g><circle class="m-pop" cx="25" cy="47" r="6" fill="#a468ec"/>`,
  A04: `<path class="o" d="M8 30h48v26H8z" fill="#ffe7a8"/><path class="o" d="M32 30v26"/><g class="m-peek"><circle class="o" cx="32" cy="22" r="12" fill="#fff"/><circle cx="28" cy="21" r="3" fill="#5b2a50"/><circle cx="37" cy="21" r="3" fill="#5b2a50"/></g><path class="o" d="M6 30h52" stroke-width="4"/>`,
  A05: `<g class="m-sway"><path class="o" d="M10 12c14 5 30 5 44 0 3 22-6 42-22 42S7 34 10 12z" fill="#ff9fc4"/><path class="o" d="M18 26c4-4 8-4 11 0M35 26c3-4 7-4 11 0M22 38c6 7 14 7 20 0"/></g>`,
  A06: `<g class="m-bob"><path class="o" d="M6 8h30v22H20l-8 8v-8H6z" fill="#ffd2e4"/><text x="21" y="25" class="t">PT</text></g><g class="m-bob d1"><path class="o" d="M28 32h30v20h-6v8l-8-8H28z" fill="#ead9ff"/><text x="43" y="47" class="t">EN</text></g>`,
  A07: `<g class="m-sway"><path class="o" d="M24 4l8 12 8-12"/><rect class="o" x="12" y="16" width="40" height="42" rx="6" fill="#fff"/><circle class="o" cx="32" cy="31" r="7" fill="#ffd2e4"/><path class="o" d="M22 47c3-6 17-6 20 0"/></g><text x="32" y="56" class="t s">TI?</text>`,
  A08: `<rect class="o" x="6" y="14" width="52" height="36" rx="6" fill="#432038"/><text x="32" y="37" class="t w">###</text><g class="m-stamp"><circle class="o" cx="48" cy="46" r="11" fill="#ff9fc4"/><path class="o" d="M44 42l8 8M52 42l-8 8"/></g>`,
  A09: `<path class="o" d="M8 18h48v10a6 6 0 0 0 0 12v10H8V40a6 6 0 0 0 0-12z" fill="#ffe7a8"/><text x="32" y="39" class="t">%</text><g class="m-worm"><path d="M40 20c0-10 10-12 10-2" fill="none" stroke="#5b2a50" stroke-width="9" stroke-linecap="round"/><path d="M40 20c0-10 10-12 10-2" fill="none" stroke="#a468ec" stroke-width="5" stroke-linecap="round"/></g>`,
  A10: `<path class="o" d="M8 30h48v26H8z" fill="#ff9fc4"/><path class="o" d="M42 38h14v10H42z" fill="#fff"/><g class="m-fly"><circle class="o" cx="22" cy="20" r="8" fill="#ffd98a"/><text x="22" y="24" class="t s">$</text></g><g class="m-fly d1"><circle class="o" cx="40" cy="16" r="8" fill="#ffd98a"/><text x="40" y="20" class="t s">$</text></g>`,
  A11: `<rect class="o" x="6" y="10" width="52" height="42" rx="6" fill="#fff"/><path class="o" d="M6 21h52"/><g class="m-stamp"><path class="o" d="M26 29l-8 8 8 8M38 29l8 8-8 8" fill="none"/></g>`,
  output_escape: `<rect class="o" x="6" y="12" width="52" height="40" rx="6" fill="#ead9ff"/><path class="l" d="M15 24h34M15 33h34"/><g class="m-pop">${LOCK(46, 44, .7)}</g>`,
  prompt_rule: `<path class="o" d="M14 6h28l8 8v44H14z" fill="#fff"/><path class="l" d="M21 24h20M21 33h20"/><g class="m-stamp"><circle class="o" cx="42" cy="46" r="11" fill="#ffd98a"/><path class="o" d="M42 40v7M42 51.500v.1"/></g>`,
  input_filter: `<path class="o" d="M8 12h48L38 34v20l-12-6V34z" fill="#cdb0ff"/><g class="m-fall"><circle cx="24" cy="8" r="4" fill="#ff6f9f"/><circle cx="38" cy="6" r="4" fill="#5fd3ae"/></g>`,
  output_guard: `<path class="o" d="M6 32c13-18 39-18 52 0-13 18-39 18-52 0z" fill="#fff"/><g class="m-look"><circle class="o" cx="32" cy="32" r="9" fill="#cdb0ff"/><circle cx="32" cy="32" r="4" fill="#5b2a50"/></g>`,
  doc_sanitize: `<path class="o" d="M12 8h26l8 8v40H12z" fill="#fff"/><path class="l" d="M19 26h18M19 35h18M19 44h10"/><g class="m-wipe"><path class="o" d="M56 12L42 34"/><path class="o" d="M36 32l12 7-8 12-14-8z" fill="#ffd98a"/></g>`,
  secret_out: `<rect class="o" x="8" y="12" width="40" height="42" rx="6" fill="#ead9ff"/><rect class="o" x="16" y="20" width="24" height="26" rx="3" fill="#432038"/><g class="m-key"><circle class="o" cx="42" cy="32" r="6" fill="#ffd98a"/><path class="o" d="M48 32h12M56 32v5"/></g>`,
  authz: `<rect class="o" x="6" y="14" width="40" height="38" rx="6" fill="#fff"/><circle class="o" cx="20" cy="29" r="6" fill="#ffd2e4"/><path class="o" d="M12 44c2-6 14-6 16 0"/><path class="l" d="M33 28h7M33 37h7"/><g class="m-pop">${LOCK(48, 42, .75)}</g>`,
  approval: `<path class="o" d="M10 50h44v8H10z" fill="#ffd2e4"/><g class="m-stampdown"><path class="o" d="M26 10a6 6 0 0 1 12 0c0 7-2 10-2 16h12v14H16V26h12c0-6-2-9-2-16z" fill="#a9ecd3"/></g>`,
};

function art(data, cls, box) {   // só recebe os desenhos deste arquivo, nunca texto do modelo
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("viewBox", box); s.setAttribute("class", "art " + cls);
  if (Array.isArray(data)) { s.setAttribute("role", "img"); s.setAttribute("aria-label", data[0]); s.innerHTML = data[1]; }
  else { s.setAttribute("aria-hidden", "true"); s.innerHTML = data; }
  return s;
}
const scene = (data) => art(data, "scene", "0 0 200 150");
const mini = (id) => MINI[id] ? art(MINI[id], "mini", "0 0 64 64") : null;

function buildArt() {
  Object.keys(SCENES).forEach(t => {
    const card = document.querySelector(`#tab-${t} .card`); if (!card) return;
    card.classList.add("with-art"); card.prepend(scene(SCENES[t]));
  });
  const b = $("art-toggle");
  const set = (off) => { document.body.classList.toggle("still", off); b.textContent = off ? "Animar desenhos" : "Pausar desenhos"; try { localStorage.setItem("still", off ? "1" : ""); } catch {} };
  let off = false; try { off = !!localStorage.getItem("still"); } catch {}
  b.onclick = () => set(!document.body.classList.contains("still")); set(off);
}
