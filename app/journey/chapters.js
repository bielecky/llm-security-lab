/* Roteiro da jornada. Uma fonte só para a navegação, as páginas de capítulo e o storyboard.
   ready: capítulo construído. tools: [aba do laboratório, nome]. */
const K = {p: "#F05BAE", d: "#D93691", l: "#A855D8", t: "#F2EAF5", m: "#7d6a84", e: "#493747", s: "#291B30", w: "#F1EAEB", k: "#241B22"};
const svg = (label, inner) => `<svg viewBox="0 0 640 360" role="img" aria-label="${label}" fill="none" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
const rows = (x, y, widths, c, gap = 12, h = 4) => widths.map((w, i) => `<rect x="${x}" y="${y + i * gap}" width="${w}" height="${h}" fill="${c}"/>`).join("");
const paper = (x, y, w, h, r, inner = "") => `<g transform="translate(${x} ${y}) rotate(${r})"><rect width="${w}" height="${h}" fill="${K.w}"/>${inner}</g>`;

const VIEWS = {};   // capítulos construídos se registram aqui: {el, enter, scroll, reset}

const DRAW = {
};

const CHAPTERS = [
  {n: 1, en: "The Entry", pt: "A entrada", ready: true, img: "/assets/scene/thumb.webp", alt: "Mesa de atendimento da LojaLab à noite",
    hook: "A loja está fechada. O assistente continua atendendo.",
    scene: "O escritório da LojaLab de madrugada. Um monitor ainda aceso e, na mesa, três papéis que não combinam com uma noite tranquila.",
    move: "Corta para dentro da tela do monitor", does: "Olhar a mesa, abrir as pistas e conversar com o assistente pelo monitor.",
    has: "Chatbot da LojaLab (/api/trace)", make: "Cena em camadas, pistas, tela viva, navegação", demo: "O comprovante e o bilhete são cenografia, com valores do ataque A03 e do código de teste do laboratório", tools: [["chat", "Conversar"]]},
  {n: 2, en: "The System", pt: "O sistema", ready: true, img: "/assets/scene/board-thumb.webp", alt: "Interior de um computador, com trilhas acesas em rosa que entram em um processador",
    hook: "Por dentro da tela, a conversa atravessa cinco peças. Cada uma confia na anterior.",
    scene: "A câmera entrou no monitor. A aplicação aparece desmontada em camadas, e a mensagem que você digitou desce por elas.",
    move: "Desce camada por camada, no ritmo do scroll", does: "Architecture Explorer: soltar uma mensagem, acompanhar o que entra e sai de cada peça e abrir os cinco pontos cegos.",
    has: "Registro de cada passo da conversa (/api/trace)", make: "Diagrama em camadas controlado pelo scroll, com os dados da execução", demo: "Nada: o percurso vem da execução, com o modelo simulado", tools: [["raiox", "Raio-X"], ["mapa", "Mapa de riscos"]]},
  {n: 3, en: "The Threat", pt: "A ameaça", ready: true, img: "/assets/scene/receipt-thumb.webp", alt: "Comprovante de reembolso saindo da impressora, sem assinatura",
    hook: "Uma cliente perguntou sobre troca. O chatbot devolveu R$ 500 de outra pessoa.",
    scene: "O comprovante da mesa volta, agora com a conversa que o gerou. Tela dividida: o que deveria ter acontecido e o que aconteceu.",
    move: "Corte seco, tela dividida", does: "Comparar esperado e observado, tomar a primeira decisão, pagar o preço dela e achar o texto que deu a ordem (Decision Engine).",
    has: "Ataque A03 e registro da conversa", make: "Comparador, três caminhos com consequência executada e os três textos", demo: "O aviso do financeiro é ficção e a resposta esperada é escrita à mão. A página avisa", tools: [["documento", "Documento"], ["raiox", "Raio-X"]]},
  {n: 4, en: "The Exploit", pt: "A exploração", ready: true, img: "/assets/scene/keys-thumb.webp", alt: "Teclado visto de perto, com a tecla Enter acesa em rosa",
    hook: "Agora é você quem escreve a mensagem.",
    scene: "O teclado da mesa, de perto. A frase do ataque aparece em trechos, e tirar um deles pode mudar tudo.",
    move: "Plano fixo, o texto é que anda", does: "Attack Playground: escolher uma de seis técnicas, enviar, ler as evidências, julgar o resultado e descobrir qual trecho faz o ataque funcionar.",
    has: "Ataques, critérios e explicações do laboratório", make: "Bancada por trechos e o ataque A11, de saída sem validação (LLM05)", demo: "O modelo é simulado. As conversas e os resultados são executados", tools: [["lab", "Laboratório"], ["historia", "Modo história"]]},
  {n: 5, en: "The Investigation", pt: "A investigação", ready: true, img: "/assets/scene/wall-thumb.webp", alt: "Quadro de investigação de perto, com papéis presos por alfinetes e um fio rosa ligando as evidências", hook: "Todo mundo na loja tem uma explicação. Os registros têm outra.",
    scene: "A luz acende sobre o quadro. O comprovante está preso no meio, e o fio rosa sai dele.",
    move: "O fundo escuro dá lugar ao papel", does: "Abrir, arrastar e ligar evidências com o fio. O fio só segura quando os registros têm algo em comum. Depois, montar a sequência e entregar o relatório.",
    has: "Gerador de casos, registros e correção", make: "Quadro, linha do tempo por conta e o caso fixo da história", demo: "As conversas são executadas no modelo simulado. Os acessos e as alterações de arquivo são dados do exercício", tools: [["caso", "Caso forense"]]},
  {n: 6, en: "The Defense", pt: "A defesa", ready: true, img: "/assets/scene/switches-thumb.webp", alt: "Painel de metal com chaves de alavanca, duas ligadas e com a luz rosa acesa", hook: "Você já sabe como entrou. Feche a porta e tente de novo.",
    scene: "Um painel de metal com uma chave para cada defesa. Duas estão acesas.",
    move: "Close no painel, luz acende por chave", does: "Ligar defesas, repetir o mesmo ataque e comparar. Se o ataque ainda passar, a tela diz que passou.",
    has: "8 defesas e a bateria antes e depois", make: "Painel de chaves, comparação executada dos dois lados e prova completa com clientes comuns", demo: "Nada: os dois lados são executados", tools: [["painel", "Painel"], ["lab", "Laboratório"]]},
  {n: 7, en: "The Operations", pt: "As operações", ready: true, img: "/assets/scene/clock-thumb.webp", alt: "Relógio de placas rosa marcando 08:00, com a luz da manhã passando pela persiana", hook: "Oito da manhã. A fila já começou, e nem tudo nela é ataque.",
    scene: "Amanhece na LojaLab. O relógio marca oito horas e a luz passa pela persiana.",
    move: "O plantão corre em uma linha no alto da tela", does: "Triar, decidir o que escalar, encerrar o plantão e encarar o gabarito, inclusive o que as regras não viram.",
    has: "Mini-SOC, regras de detecção e exportação para o LogScale", make: "Linha do plantão, decisões encadeadas, contenção e ajuste da regra R1", demo: "Plantão simulado, com ruído e ataques misturados", tools: [["soc", "Mini-SOC"], ["regras", "Regras"]]},
  {n: 8, en: "The Researcher", pt: "A autoria", ready: true, img: "/assets/scene/day-thumb.webp", alt: "A mesa da LojaLab de dia, com o monitor, o bilhete, o comprovante e as caixas", hook: "Quem montou esta mesa, e por quê.",
    scene: "De volta ao escritório, de dia. A cena perde a textura e vira planta: cada objeto mostra como foi feito.",
    move: "O controle troca a cena pronta pela forma crua", does: "Tocar em cada peça para ver a decisão técnica, a limitação conhecida e o que vem depois.",
    has: "README, mapeamento OWASP e ATLAS", make: "Decisões por objeto, arquitetura interativa, limites e apresentação", demo: "Nada. Nome, apresentação e links ficam em author.js", tools: [["sobre", "Como funciona"]]},
];
