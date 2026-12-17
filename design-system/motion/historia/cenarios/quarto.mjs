// Quarto da Bia: cama com colcha, janela de dia, guarda-roupa aberto, cartazes e tapete. Chão das pessoas: y ≈ 1560.
// opcoes: { bagunca: false } (roupas espalhadas na cama e no chão)
import { P } from "../paleta.mjs";
import { elipse, caixa, traco, poli, vertical } from "../desenho.mjs";
import { hash } from "../../util.mjs";

const camiseta = (ctx, x, y, e, cor, giro = 0) => { ctx.save(); ctx.translate(x, y); ctx.rotate(giro); ctx.scale(e, e); poli(ctx, [[-54, -60], [-112, -24], [-86, 24], [-58, 8], [-58, 92], [58, 92], [58, 8], [86, 24], [112, -24], [54, -60], [0, -38]], cor); ctx.restore(); };

export function desenhar(ctx, t, o = {}) {
  // parede lilás com bolinhas e chão de madeira
  ctx.fillStyle = P.branco; ctx.fillRect(-300, -300, 1680, 1700); ctx.save(); ctx.globalAlpha = 0.3; ctx.fillStyle = P.roxo; ctx.fillRect(-300, -300, 1680, 1700); ctx.restore();
  ctx.save(); ctx.globalAlpha = 0.28; for (let l = 0; l < 16; l++) for (let c = 0; c < 15; c++) elipse(ctx, -290 + c * 120 + (l % 2) * 60, -260 + l * 104, 11, 11, P.branco); ctx.restore();
  ctx.fillStyle = P.madeiraClara; ctx.fillRect(-300, 1350, 1680, 1000); caixa(ctx, -300, 1326, 1680, 30, 0, P.branco);
  for (let l = 0; l < 9; l++) { traco(ctx, [[-300, 1424 + l * 74], [1380, 1424 + l * 74]], 4, P.madeira); for (let i = 0; i < 5; i++) { const x = -300 + i * 400 + hash(l, i + 3) * 300; traco(ctx, [[x, 1424 + l * 74], [x, 1424 + (l + 1) * 74]], 4, P.madeira); } }
  // janela de dia
  caixa(ctx, 380, 440, 330, 400, 18, P.branco); ctx.save(); ctx.beginPath(); ctx.roundRect(402, 462, 286, 356, 8); ctx.clip(); ctx.fillStyle = vertical(ctx, 462, 818, P.ceu, P.ceuClaro); ctx.fillRect(402, 462, 286, 356);
  elipse(ctx, 620, 540, 42, 42, P.sol); ctx.save(); ctx.globalAlpha = 0.28; elipse(ctx, 620, 540, 64 + Math.sin(t * 1.5) * 5, 64 + Math.sin(t * 1.5) * 5, P.sol); ctx.restore(); const n = ((t * 12) % 420) + 340; for (const [a, b, r] of [[0, 0, 24], [28, -12, 30], [60, 0, 24]]) elipse(ctx, n + a, 630 + b, r, r * 0.8, P.branco); elipse(ctx, 440, 850, 170, 100, P.morroLonge); elipse(ctx, 650, 870, 170, 110, P.morro); ctx.restore();
  caixa(ctx, 537, 462, 16, 356, 0, P.branco); caixa(ctx, 402, 640, 286, 14, 0, P.branco); caixa(ctx, 356, 832, 378, 26, 8, P.creme);
  for (const l of [-1, 1]) { const b = 545 + l * 196, v = Math.sin(t * 1.2 + l) * 8; ctx.fillStyle = P.amarelo; ctx.beginPath(); ctx.moveTo(b, 418); ctx.lineTo(b - l * 108, 418); ctx.quadraticCurveTo(b - l * (92 + v), 640, b - l * 34, 872); ctx.lineTo(b, 872); ctx.fill(); traco(ctx, [[b - l * 34, 440], [b - l * (26 + v * 0.4), 830]], 6, P.massa); } traco(ctx, [[316, 412], [774, 412]], 14, P.madeiraEscura);
  // cartazes à esquerda: o grafo da marca e uma nota musical
  ctx.save(); ctx.translate(120, 560); ctx.rotate(-0.04); caixa(ctx, -104, -140, 208, 280, 8, P.marinho); const g = [[-50, 40], [56, 4], [4, -62]]; traco(ctx, [...g, g[0]], 10, P.verde); for (const p of g) elipse(ctx, ...p, 20, 20, P.verde); caixa(ctx, -62, 88, 124, 16, 8, P.branco); ctx.restore();
  ctx.save(); ctx.translate(250, 800); ctx.rotate(0.06); caixa(ctx, -70, -80, 140, 160, 8, P.tomate); traco(ctx, [[-22, 36], [-22, -40], [34, -52], [34, 22]], 10, P.creme); elipse(ctx, -36, 38, 19, 14, P.creme, -0.3); elipse(ctx, 20, 24, 19, 14, P.creme, -0.3); ctx.restore();
  // guarda-roupa aberto, com cabides
  caixa(ctx, 810, 390, 620, 960, 18, P.madeira); caixa(ctx, 834, 414, 560, 900, 10, P.madeiraEscura); ctx.save(); ctx.globalAlpha = 0.4; caixa(ctx, 834, 414, 560, 900, 10, P.tinta); ctx.restore(); traco(ctx, [[834, 480], [1390, 480]], 12, P.metal);
  ["azul", "amarelo", "verde", "rosa", "laranja"].forEach((c, i) => { const x = 902 + i * 106, b = Math.sin(t * 1.4 + i) * 0.02; traco(ctx, [[x, 480], [x, 512]], 6, P.metal); camiseta(ctx, x, 604, 1, P[c], b); caixa(ctx, x - 58, 690, 116, 120 + (i % 2) * 50, 10, P[c]); });
  caixa(ctx, 834, 960, 560, 18, 0, P.madeira); for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) caixa(ctx, 860 + i * 180, 924 - k * 32, 150, 30, 12, P[["creme", "azul", "rosa", "verdeSuave", "amarelo"][(i * 2 + k) % 5]]);
  caixa(ctx, 846, 1000, 536, 140, 12, P.madeira); caixa(ctx, 846, 1156, 536, 150, 12, P.madeira); for (const y of [1060, 1220]) caixa(ctx, 1050, y, 120, 18, 9, P.amarelo);
  // cama
  caixa(ctx, -330, 900, 120, 450, 30, P.madeiraEscura); caixa(ctx, -260, 1240, 900, 110, 18, P.madeiraEscura); caixa(ctx, -250, 1090, 880, 180, 46, P.branco); caixa(ctx, -220, 1010, 250, 130, 50, P.ceuClaro); caixa(ctx, 10, 1070, 640, 230, 40, P.verde); ctx.save(); ctx.beginPath(); ctx.roundRect(10, 1070, 640, 230, 40); ctx.clip(); for (let i = 0; i < 6; i++) caixa(ctx, 60 + i * 120, 1060, 40, 260, 0, P.verdeSuave); ctx.restore(); caixa(ctx, 10, 1066, 640, 40, 20, P.creme);
  if (o.bagunca !== false) { camiseta(ctx, 120, 1060, 0.95, P.laranja, 0.5); camiseta(ctx, 330, 1074, 0.9, P.roxo, -0.9); camiseta(ctx, 520, 1060, 0.85, P.ceu, 0.2); }
  // tapete
  elipse(ctx, 540, 1600, 640, 140, P.laranja); elipse(ctx, 540, 1596, 596, 122, P.creme); elipse(ctx, 540, 1594, 500, 98, P.laranja); elipse(ctx, 540, 1592, 452, 82, P.creme);
}
