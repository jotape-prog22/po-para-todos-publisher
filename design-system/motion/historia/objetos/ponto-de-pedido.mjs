// Quando comprar de novo: café, ração e fralda. { modo: "gasto" | "dias" | "multiplica" | "folga" | "risco", x, y (topo), escala }
// Os números ficam aqui, num lugar só.
import { P } from "../paleta.mjs";
import { caixa, elipse, poli, texto, traco, FONTE } from "../desenho.mjs";
import { poteDe, alturaNoPote } from "./pote.mjs";
import { caminhao } from "./consumo.mjs";
const T = FONTE.titulo;
export const ITENS = [["café", 100, 3, 100, " g"], ["ração", 200, 2, 200, " g"], ["fraldas", 6, 2, 4, ""]];
export const ponto = ([, d, p, f]) => d * p + f;
function osso(ctx, x, y, e, cor) { ctx.save(); ctx.translate(x, y); ctx.scale(e, e); ctx.rotate(-0.4); caixa(ctx, -30, -9, 60, 18, 8, P[cor]); for (const l of [-1, 1]) for (const k of [-1, 1]) elipse(ctx, l * 32, k * 9, 13, 13, P[cor]); ctx.restore(); }
function racao(ctx, nivel = 1) {   // saco de ração, base em (0, 0), 180 × 220
  poli(ctx, [[-82, 0], [82, 0], [90, -196], [-90, -196]], P.morro); poli(ctx, [[-82, 0], [-48, 0], [-52, -196], [-90, -196]], P.verde); poli(ctx, [[-90, -196], [90, -196], [78, -226], [-78, -226]], P.alface);
  caixa(ctx, -58, -152, 116, 96, 20, P.creme); osso(ctx, 0, -104, 1, "madeira"); texto(ctx, "RAÇÃO", 0, -28, { tam: 34, cor: P.branco, fonte: T, max: 150 });
}
function fralda(ctx) { ctx.fillStyle = P.branco; ctx.beginPath(); ctx.moveTo(-84, -70); ctx.lineTo(84, -70); ctx.lineTo(80, -28); ctx.quadraticCurveTo(34, -20, 26, 30); ctx.lineTo(-26, 30); ctx.quadraticCurveTo(-34, -20, -80, -28); ctx.closePath(); ctx.fill(); ctx.strokeStyle = P.ceu; ctx.lineWidth = 6; ctx.lineJoin = "round"; ctx.stroke(); for (const l of [-1, 1]) caixa(ctx, l * 58 - 22, -64, 44, 22, 6, P.ceu); }
function pilhaDeFraldas(ctx, n = 4) { for (let k = 0; k < n; k++) { caixa(ctx, -84, -44 - k * 42, 168, 40, 18, k % 2 ? P.ceuClaro : P.branco); caixa(ctx, 34, -38 - k * 42, 28, 28, 8, P.ceu); ctx.strokeStyle = P.ceu; ctx.lineWidth = 5; ctx.beginPath(); ctx.roundRect(-84, -44 - k * 42, 168, 40, 18); ctx.stroke(); } }
function icone(ctx, i, x, y, e = 1) {   // base em (x, y)
  ctx.save(); ctx.translate(x, y); ctx.scale(e, e);
  if (i === 0) poteDe(ctx, 160, 200, { nivel: 0.75, rotulo: "CAFÉ" }); else if (i === 1) racao(ctx); else pilhaDeFraldas(ctx, 5);
  ctx.restore();
}
function linhas(ctx, fn, alt = 188) { ITENS.forEach((it, i) => { const y = i * alt; caixa(ctx, -452, y + 12, 920, alt - 22, 32, P.sombra); caixa(ctx, -460, y, 920, alt - 22, 32, P.branco); icone(ctx, i, -362, y + alt - 40, 0.62); ctx.save(); ctx.translate(0, y + (alt - 22) / 2); fn(it, i); ctx.restore(); }); }
const num = (n, u) => `${n}${u}`;
// parcela: número grande com legenda embaixo
const parcela = (ctx, x, s, leg, { w = 210, cor = null, tinta = "marinho" } = {}) => { if (cor) caixa(ctx, x - w / 2, -70, w, 140, 26, P[cor]); texto(ctx, s, x, -16, { tam: 68, cor: P[tinta], fonte: T, max: w - 22 }); texto(ctx, leg, x, 42, { tam: 34, cor: P[cor ? tinta : "asfalto"], max: w - 10 }); };
const sinal = (ctx, x, s) => texto(ctx, s, x, -12, { tam: 66, cor: P.azulEscuro, fonte: T });

const MODOS = {
  gasto(ctx) {   // três colunas, uma para cada coisa
    ITENS.forEach(([n, d, , , u], i) => { const x = (i - 1) * 312; caixa(ctx, x - 140, 12, 296, 560, 36, P.sombra); caixa(ctx, x - 148, 0, 296, 560, 36, P.branco); icone(ctx, i, x, 286, i === 2 ? 1.15 : 1.08); texto(ctx, n, x, 348, { tam: 52, cor: P.tinta }); caixa(ctx, x - 128, 396, 256, 144, 28, P.azulEscuro); texto(ctx, num(d, u), x, 448, { tam: 82, cor: P.amarelo, fonte: T, max: 236 }); texto(ctx, "por dia", x, 508, { tam: 40, cor: P.branco }); });
  },
  dias(ctx, o, lt, t) {
    linhas(ctx, ([, , p], i) => {
      texto(ctx, `${p} dias`, 356, 4, { tam: 60, cor: P.vermelho, fonte: T, max: 190 }); const x0 = -226, d = 132; caixa(ctx, x0 - 20, 34, p * d + 40, 14, 7, P.asfalto);
      for (let k = 0; k <= p; k++) elipse(ctx, x0 + k * d, 41, 16, 16, k ? P.amarelo : P.metal); for (let k = 1; k <= p; k++) texto(ctx, `dia ${k}`, x0 + k * d, -4 - (k === p ? 0 : 0), { tam: 34, cor: P.asfalto }); caminhao(ctx, x0 + 6, 36, 0.66, 0, false); if (i) caixa(ctx, x0 + 6 - 48, 36 - 60, 46, 36, 0, P.laranja);
    });
  },
  multiplica(ctx) { linhas(ctx, ([, d, p, , u]) => { parcela(ctx, -170, num(d, u), "por dia"); sinal(ctx, -32, "×"); parcela(ctx, 66, String(p), "dias", { w: 130 }); sinal(ctx, 164, "="); parcela(ctx, 322, num(d * p, u), "até chegar", { w: 240, cor: "ceuClaro" }); }); },
  folga(ctx) { linhas(ctx, (it) => { const [, d, p, f, u] = it; parcela(ctx, -190, num(d * p, u), "até chegar", { w: 196 }); sinal(ctx, -68, "+"); parcela(ctx, 46, num(f, u), "de folga", { w: 176, cor: "recheio" }); sinal(ctx, 166, "="); parcela(ctx, 324, num(ponto(it), u), "compre aqui", { w: 244, cor: "vermelho", tinta: "branco" }); }); },
  risco(ctx) {   // o pote grande com o risco na altura certa
    const W = 380, H = 480, X = -230, B = 580, MAX = 1000, g = ponto(ITENS[0]), y = B + alturaNoPote(H, g / MAX);
    ctx.save(); ctx.translate(X, B); poteDe(ctx, W, H, { nivel: g / MAX, rotulo: null, risco: g / MAX }); ctx.restore();
    poli(ctx, [[0, y], [70, y - 44], [70, y + 44]], P.vermelho); caixa(ctx, 60, y - 130, 400, 260, 36, P.vermelho); texto(ctx, `${g} g`, 260, y - 60, { tam: 104, cor: P.branco, fonte: T, max: 360 }); texto(ctx, "chegou aqui?", 260, y + 36, { tam: 46, cor: P.branco }); texto(ctx, "compre hoje", 260, y + 90, { tam: 42, cor: P.amarelo });
  },
};
export function desenhar(ctx, o, lt, t) { ctx.save(); ctx.translate(o.x ?? 540, o.y ?? 260); ctx.scale(o.escala ?? 1, o.escala ?? 1); MODOS[o.modo](ctx, o, lt, t); ctx.restore(); }
