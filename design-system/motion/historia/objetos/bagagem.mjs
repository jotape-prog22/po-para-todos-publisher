// O que a Bia quer levar, visto de cima e feito de quadradinhos: cada coisa ocupa um número de espaços da mala.
// Usado pela mala em planta, pela mochila e pelas combinações. C = lado de um espaço; a origem do desenho é o centro da coisa.
import { P } from "../paleta.mjs";
import { elipse, caixa, traco, poli, texto, FONTE } from "../desenho.mjs";
import { TAU } from "../../util.mjs";
export const C = 170;
export const COISAS = {
  violao: { nome: "violão", nota: 10, w: 3, h: 2, cor: "laranja", casas: [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]], vaga: [0, 0] },
  casaco: { nome: "casaco", nota: 8, w: 3, h: 2, cor: "roxo", casas: [[0, 0], [1, 0], [0, 1], [1, 1], [2, 1]], vaga: [1, 0] },
  tenis: { nome: "tênis", nota: 5, w: 2, h: 2, cor: "verde", casas: [[0, 0], [1, 0], [1, 1]], vaga: [3, 0] },
  toalha: { nome: "toalha", nota: 4, w: 1, h: 2, cor: "rosa", casas: [[0, 0], [0, 1]], vaga: [0, 0] },
};
export const espacos = (q) => COISAS[q].casas.length;

// O violão deitado, braço para a direita, ~490 de comprimento, centrado.
export function violaoDe(ctx) {
  ctx.save(); ctx.translate(-20, 0);
  const corpo = (d) => { ctx.beginPath(); ctx.moveTo(-222 - d, 0); ctx.bezierCurveTo(-226 - d, -150 - d, -92, -134 - d, -74, -78 - d * 0.6); ctx.bezierCurveTo(-58, -104 - d, 34 + d, -112 - d, 36 + d, 0); ctx.bezierCurveTo(34 + d, 112 + d, -58, 104 + d, -74, 78 + d * 0.6); ctx.bezierCurveTo(-92, 134 + d, -226 - d, 150 + d, -222 - d, 0); ctx.closePath(); };
  ctx.fillStyle = P.madeiraEscura; corpo(8); ctx.fill(); ctx.fillStyle = P.massa; corpo(-4); ctx.fill();
  caixa(ctx, 10, -19, 190, 38, 4, P.madeiraEscura); for (let i = 0; i < 6; i++) caixa(ctx, 44 + i * 26, -19, 4, 38, 0, P.areia);
  elipse(ctx, -40, 0, 36, 36, P.madeiraEscura); elipse(ctx, -40, 0, 28, 28, P.tinta); caixa(ctx, -152, -42, 20, 84, 5, P.madeiraEscura);
  poli(ctx, [[198, -20], [268, -34], [272, 34], [198, 20]], P.madeira); for (const x of [214, 236, 258]) for (const l of [-1, 1]) elipse(ctx, x, l * 40, 9, 9, P.metal);
  for (const y of [-12, -4, 4, 12]) traco(ctx, [[-142, y], [206, y * 0.9]], 2.4, P.creme);
  ctx.restore();
}
function casacoDe(ctx) {   // dobrado: corpo em 2×2 e uma manga esticada embaixo, à direita
  ctx.save(); ctx.translate(-C / 2, 0);
  traco(ctx, [[60, 66], [218, 82]], 104, P.azulEscuro); caixa(ctx, 196, 28, 46, 112, 16, P.marinho);
  ctx.fillStyle = P.azul; ctx.beginPath(); ctx.roundRect(-148, -144, 290, 290, 44); ctx.fill(); caixa(ctx, -148, 100, 290, 46, 20, P.azulEscuro);
  poli(ctx, [[-70, -144], [66, -144], [0, -52]], P.marinho); poli(ctx, [[-92, -150], [-32, -150], [-4, -58], [-42, -44]], P.ceu); poli(ctx, [[88, -150], [28, -150], [2, -58], [38, -44]], P.ceu);
  traco(ctx, [[0, -48], [0, 140]], 7, P.azulEscuro); for (const y of [-16, 34, 84]) { elipse(ctx, 20, y, 12, 12, P.amarelo); elipse(ctx, 20, y, 4, 4, P.massaEscura); }
  traco(ctx, [[-106, 40], [-48, 34]], 9, P.azulEscuro); traco(ctx, [[60, 34], [112, 40]], 9, P.azulEscuro); ctx.restore();
}
function umTenis(ctx) {   // de cima, bico para a direita, ~226 × 92
  caixa(ctx, -116, -47, 232, 94, 47, P.branco); ctx.fillStyle = P.vermelho; ctx.beginPath(); ctx.roundRect(-108, -39, 208, 78, 39); ctx.fill(); elipse(ctx, 74, 0, 32, 35, P.creme);
  caixa(ctx, -96, -27, 92, 54, 27, P.tinta); for (const x of [10, 28, 46]) traco(ctx, [[x, -22], [x + 8, 22]], 7, P.branco);
}
function tenisDe(ctx) {
  ctx.save(); ctx.translate(-48, -108); umTenis(ctx); ctx.restore(); ctx.save(); ctx.translate(86, 52); ctx.rotate(TAU / 4); umTenis(ctx); ctx.restore();
}
function toalhaDe(ctx) {   // enrolada, em pé
  caixa(ctx, -66, -150, 132, 300, 46, P.rosa); for (const y of [-96, -66, 64, 94]) caixa(ctx, -66, y, 132, 14, 0, P.branco);
  ctx.save(); ctx.globalAlpha *= 0.25; caixa(ctx, 26, -150, 40, 300, 30, P.marinho); ctx.restore(); elipse(ctx, 0, -140, 66, 26, P.creme); ctx.strokeStyle = P.rosa; ctx.lineWidth = 7; ctx.beginPath(); ctx.ellipse(0, -140, 42, 15, 0, 0, TAU * 0.9); ctx.stroke(); ctx.beginPath(); ctx.ellipse(0, -140, 18, 6, 0, 0, TAU * 0.8); ctx.stroke();
}
export const coisaDe = (ctx, q) => ({ violao: violaoDe, casaco: casacoDe, tenis: tenisDe, toalha: toalhaDe })[q](ctx);

// A peça: os quadradinhos pintados e a coisa por cima. erro: 0..1, avermelha.
export function pecaDe(ctx, q, erro = 0) {
  const c = COISAS[q], ox = (-c.w * C) / 2, oy = (-c.h * C) / 2;
  const tem = (x, y) => c.casas.some((p) => p[0] === x && p[1] === y);
  const pinta = (cor) => { for (const [x, y] of c.casas) { caixa(ctx, ox + x * C + 7, oy + y * C + 7, C - 14, C - 14, 26, cor); if (tem(x + 1, y)) caixa(ctx, ox + x * C + C / 2, oy + y * C + 7, C, C - 14, 0, cor); if (tem(x, y + 1)) caixa(ctx, ox + x * C + 7, oy + y * C + C / 2, C - 14, C, 0, cor); if (tem(x + 1, y) && tem(x, y + 1) && tem(x + 1, y + 1)) caixa(ctx, ox + x * C + C / 2, oy + y * C + C / 2, C, C, 0, cor); } };
  pinta(P[c.cor]); ctx.save(); ctx.globalAlpha *= 0.55; pinta(P.creme); ctx.restore(); coisaDe(ctx, q);
  if (erro > 0) { ctx.save(); ctx.globalAlpha *= 0.45 * erro; pinta(P.vermelho); ctx.restore(); }
}
