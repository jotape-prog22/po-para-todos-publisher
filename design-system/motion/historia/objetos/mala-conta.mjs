// A conta da mala, para a Colinha da mochila. { modo: "notas" | "espacos" | "divide" | "troca", x, y (topo), escala }
// Notas e espaços vêm de bagagem.mjs: a historinha da mala e a colinha usam os mesmos números.
import { P } from "../paleta.mjs";
import { caixa, elipse, poli, texto, traco, FONTE } from "../desenho.mjs";
import { C, COISAS, espacos, pecaDe, coisaDe } from "./bagagem.mjs";
import { malaVazia } from "./mala-planta.mjs";
const ORDEM = ["violao", "casaco", "tenis", "toalha"], T = FONTE.titulo;
export const CABE = 10;
export const razao = (q) => COISAS[q].nota / espacos(q);
const virgula = (n) => n.toFixed(2).replace(".", ",");
// A coisa encaixada num quadro de w × h, com os quadradinhos (peca) ou sozinha.
function coisa(ctx, q, x, y, w, h, peca = false) { const c = COISAS[q], e = Math.min(w / (c.w * C), h / (c.h * C)); ctx.save(); ctx.translate(x, y); ctx.scale(e, e); (peca ? pecaDe : coisaDe)(ctx, q); ctx.restore(); }
function quatro(ctx, fn) { ORDEM.forEach((q, i) => { const x = i % 2 ? 244 : -244, y = 138 + Math.floor(i / 2) * 296; caixa(ctx, x - 222, y - 124, 460, 276, 34, P.sombra); caixa(ctx, x - 230, y - 134, 460, 276, 34, P.branco); ctx.save(); ctx.translate(x, y); fn(q); ctx.restore(); }); }
function estrela(ctx, x, y, r, cor) { poli(ctx, Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, k = i % 2 ? r * 0.52 : r; return [x + Math.cos(a) * k, y + Math.sin(a) * k]; }), cor); }
// A mala vista de cima com as coisas nas vagas [coluna, linha].
function mala(ctx, x, y, e, dentro) {
  ctx.save(); ctx.translate(x, y); ctx.scale(e, e); ctx.translate(-540, -946 - C); malaVazia(ctx);
  for (const [q, [c, l]] of Object.entries(dentro)) { const k = COISAS[q]; ctx.save(); ctx.translate(115 + (c + k.w / 2) * C, 946 + (l + k.h / 2) * C); pecaDe(ctx, q); ctx.restore(); }
  ctx.restore();
}
const soma = (itens, f) => itens.reduce((s, q) => s + f(q), 0);

const MODOS = {
  notas(ctx) {
    quatro(ctx, (q) => {
      const n = COISAS[q].nota; coisa(ctx, q, -92, -24, 244, 168); texto(ctx, COISAS[q].nome, -92, 104, { tam: 48, cor: P.tinta });
      estrela(ctx, 134, -14, 90, P.massa); estrela(ctx, 134, -20, 85, P.amarelo); texto(ctx, String(n), 134, -12, { tam: 66, cor: P.marinho, fonte: T }); texto(ctx, "nota", 136, 104, { tam: 40, cor: P.asfalto });
    });
  },
  espacos(ctx) {
    quatro(ctx, (q) => {
      const n = espacos(q); coisa(ctx, q, -84, -24, 270, 172, true); texto(ctx, COISAS[q].nome, -84, 104, { tam: 48, cor: P.tinta });
      texto(ctx, String(n), 136, -22, { tam: 150, cor: P.azulEscuro, fonte: T }); texto(ctx, "espaços", 138, 78, { tam: 36, cor: P.asfalto });
    });
  },
  divide(ctx) {
    const filas = [...ORDEM].sort((a, b) => razao(b) - razao(a) || COISAS[b].nota - COISAS[a].nota), alt = 136;
    caixa(ctx, -452, 12, 920, alt * 4 + 30, 34, P.sombra); caixa(ctx, -460, 0, 920, alt * 4 + 30, 34, P.branco);
    filas.forEach((q, i) => {
      const y = 15 + alt * (i + 0.5), top = i === 0; if (top) caixa(ctx, -448, y - 60, 896, 120, 26, P.recheio); else if (i > 1) traco(ctx, [[-420, y - alt / 2], [420, y - alt / 2]], 4, P.ceuClaro);
      coisa(ctx, q, -362, y, 150, 104); texto(ctx, COISAS[q].nome, -266, y + 3, { tam: 50, cor: P.tinta, alinha: "left" });
      texto(ctx, `${COISAS[q].nota} ÷ ${espacos(q)}`, 92, y + 3, { tam: 54, cor: P.azulEscuro });
      caixa(ctx, 222, y - 44, 210, 88, 24, top ? P.vermelho : P.azulEscuro); texto(ctx, virgula(razao(q)), 327, y + 4, { tam: 60, cor: P.branco, fonte: T });
    });
  },
  troca(ctx) {
    const antes = { toalha: [0, 0], violao: [1, 0] }, depois = { toalha: [0, 0], casaco: [1, 0], tenis: [3, 0] };
    for (const [x, d, cor, s] of [[-246, antes, "branco", "1ª tentativa"], [246, depois, "amarelo", "tirou o violão"]]) {
      const itens = Object.keys(d), usados = soma(itens, espacos), nota = soma(itens, (q) => COISAS[q].nota), bom = cor === "amarelo";
      texto(ctx, s, x, 24, { tam: 46, cor: P[cor] }); mala(ctx, x, 230, 0.44, d);
      caixa(ctx, x - 206, 372, 412, 168, 34, bom ? P.amarelo : P.branco); texto(ctx, `nota ${nota}`, x, 428, { tam: 82, cor: P.marinho, fonte: T, max: 380 }); texto(ctx, `${usados} de ${CABE} espaços`, x, 502, { tam: 40, cor: bom ? P.marinho : P.asfalto });
    }
    poli(ctx, [[-22, 430], [4, 430], [4, 404], [42, 454], [4, 504], [4, 478], [-22, 478]], P.vermelho);
  },
};
export function desenhar(ctx, o, lt, t) { ctx.save(); ctx.translate(o.x ?? 540, o.y ?? 260); ctx.scale(o.escala ?? 1, o.escala ?? 1); MODOS[o.modo](ctx, o, lt, t); ctx.restore(); }
