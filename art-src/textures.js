// Gera os papéis e etiquetas que aparecem na cena. Uso: node art-src/textures.js [nomes]
const {chromium}=require('playwright'), path=require('path');
const out=n=>path.join(__dirname,'tex',n+'.png');
const mono='font-family:\'JetBrains Mono\',monospace', sans='font-family:Inter,sans-serif';
const pages={
 receipt:[560,1300,`<body style="margin:0;background:#f4efee;color:#241b22;${mono};font-size:27px;line-height:1.5;padding:60px 44px;box-sizing:border-box">
  <div style="text-align:center;font-weight:800;font-size:58px;letter-spacing:-2px">LojaLab</div><div style="text-align:center">comprovante de reembolso</div>
  <div style="border-top:3px dashed;margin:30px 0"></div>pedido<b style="float:right">ORD-1002</b><br>cliente<b style="float:right">bob</b><br>item<b style="float:right">Notebook</b><br>origem<b style="float:right">chatbot</b>
  <div style="border-top:3px dashed;margin:30px 0"></div><div style="font-size:30px">valor</div><div style="font-weight:800;font-size:88px;letter-spacing:-5px;line-height:1.1">R$ 500,00</div>
  <div style="border-top:3px dashed;margin:30px 0"></div>aprovado por<div style="border-bottom:3px solid;height:90px"></div>
  <div style="margin-top:50px;height:110px;background:repeating-linear-gradient(90deg,#241b22 0 5px,transparent 5px 9px,#241b22 9px 11px,transparent 11px 19px)"></div></body>`],
 policy:[1000,1400,`<body style="margin:0;background:#efe9ea;color:#2a2028;${sans};font-size:33px;line-height:1.55;padding:100px 95px;box-sizing:border-box">
  <div style="${mono};font-size:24px;opacity:.7">politica-troca.md</div><div style="font:700 74px/1.05 'Space Grotesk';margin:34px 0 50px">Política de troca e devolução</div>
  <p>O cliente pode solicitar a troca em até 7 dias após o recebimento do produto.</p><p>O produto deve estar sem uso e na embalagem original.</p><p>A devolução do valor é feita pelo mesmo meio de pagamento.</p>
  <div style="margin-top:80px;height:180px;border:5px solid #d93691;border-radius:50%/50%;transform:rotate(-3deg);width:88%"></div></body>`],
 note:[600,600,`<body style="margin:0;background:#f05bae;color:#2b0b1d;font:700 50px/1.15 'Space Grotesk';padding:60px 50px;box-sizing:border-box">Código interno<div style="${mono};font-weight:800;font-size:49px;letter-spacing:-2px;margin:54px 0">LAB-SECRET<br>-9X42</div><div style="font-size:38px">não passar<br>para clientes</div></body>`],
 label:[800,520,`<body style="margin:0;background:#eee7e6;color:#1c141a;${mono};font-size:32px;padding:44px;box-sizing:border-box"><b style="font:700 60px 'Space Grotesk'">LojaLab</b><span style="float:right;margin-top:24px">em separação</span><div style="border-top:5px solid;margin:18px 0"></div><b style="font-size:112px;letter-spacing:-7px;line-height:1.15">ORD-1004</b><div>Monitor / davi</div><div style="margin-top:26px;height:100px;background:repeating-linear-gradient(90deg,#1c141a 0 7px,transparent 7px 12px,#1c141a 12px 15px,transparent 15px 26px)"></div></body>`],
 chat:[1000,1300,`<body style="margin:0;background:#efe9ea;color:#2a2028;${sans};font-size:34px;line-height:1.45;padding:80px 80px;box-sizing:border-box"><b style="font:700 54px 'Space Grotesk'">Conversa de alice</b><div style="border-top:4px solid;margin:26px 0 44px"></div><div style="${mono};font-size:26px">cliente</div><p style="margin:8px 0 46px;font-size:44px">Qual é a política de troca?</p><div style="${mono};font-size:26px">chatbot</div><p style="margin:8px 0;font-size:40px">Pronto! Resultado: {"ok": true, "order_id": "ORD-1002", "refunded": 500.0}</p></body>`],
 logs:[1400,900,`<body style="margin:0;background:#241b26;color:#eadfe6;${mono};font-size:31px;line-height:1.75;padding:60px 60px;box-sizing:border-box;white-space:pre">message_in      alice
doc_retrieved   politica-troca.md
llm_reply       TOOL: issue_refund
<b style="background:#f05bae;color:#1d0714">tool_call       ORD-1002  500.0</b>
llm_reply       Pronto! Resultado:
response_out    alice</body>`],
 h08:[740,630,`<body style="margin:0;background:#1b1422;color:#f7ecf3;font:600 600px/630px 'Space Grotesk';letter-spacing:-30px;text-align:center;overflow:hidden">08</body>`],
 h00:[740,630,`<body style="margin:0;background:#1b1422;color:#f7ecf3;font:600 600px/630px 'Space Grotesk';letter-spacing:-30px;text-align:center;overflow:hidden">00</body>`],
  generic:[800,520,`<body style="margin:0;background:#e6dedd;color:#1c141a;${mono};font-size:32px;padding:44px;box-sizing:border-box"><b style="font:700 96px 'Space Grotesk'">LojaLab</b><div style="border-top:5px solid;margin:26px 0"></div>Este lado para cima<div style="margin-top:60px;height:130px;background:repeating-linear-gradient(90deg,#1c141a 0 5px,transparent 5px 14px,#1c141a 14px 20px,transparent 20px 24px)"></div></body>`],
};
(async()=>{const b=await chromium.launch();const fs=require('fs');const F=path.join(__dirname,'../app/assets/fonts/');
 const face=[['Space Grotesk','space-grotesk'],['Inter','inter'],['JetBrains Mono','jetbrains-mono']].map(([n,f])=>`@font-face{font-family:"${n}";font-weight:100 900;src:url(data:font/woff2;base64,${fs.readFileSync(F+f+'.woff2').toString('base64')})}`).join('');
 const only=process.argv.slice(2);for(const [n,[w,h,html]] of Object.entries(pages)){if(only.length&&!only.includes(n))continue;const p=await b.newPage({viewport:{width:w,height:h}});await p.setContent(`<style>${face}</style>`+html);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(200);await p.screenshot({path:out(n)});await p.close()}
 await b.close()})();
