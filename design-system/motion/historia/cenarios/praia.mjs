// Praia carioca: mar, morros, areia. Opções: { cedo (sol baixo), noite, fogos } (a noite de 31 de dezembro). Chão das pessoas: de y = 1250 (longe) a 1800 (perto).
import { P } from "../paleta.mjs";
import { elipse, caixa, traco, vertical } from "../desenho.mjs";
import { hash, TAU } from "../../util.mjs";
const alfa = (ctx, a, fn) => { ctx.save(); ctx.globalAlpha *= a; fn(); ctx.restore(); };
export function fogo(ctx, x, y, r, cor, k = 0.8, semente = 1) {   // k: 0 nasce, 1 aberto
  const n = 18; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + semente, q = r * k * (0.82 + hash(i, semente) * 0.3), c = Math.cos(a), s = Math.sin(a), cai = r * 0.1 * k; alfa(ctx, 0.95 - k * 0.2, () => traco(ctx, [[x + c * q * 0.34, y + s * q * 0.34], [x + c * q * 0.8, y + s * q * 0.8 + cai * 0.5]], 7, P[cor])); elipse(ctx, x + c * q, y + s * q + cai, 8, 8, i % 3 ? P[cor] : P.branco); }
  alfa(ctx, 0.2, () => elipse(ctx, x, y, r * 0.95, r * 0.95, P[cor])); elipse(ctx, x, y, 10, 10, P.branco);
}
export function desenhar(ctx, t, { cedo = false, noite = false, fogos = false } = {}) {
  const [a, b] = noite ? [P.marinho, P.azulEscuro] : cedo ? [P.ceuTarde, P.ceuTardeClaro] : [P.ceu, P.ceuClaro];
  ctx.fillStyle = vertical(ctx, 0, 1080, a, b); ctx.fillRect(-400, -300, 1900, 1500);
  if (noite) for (let i = 0; i < 60; i++) alfa(ctx, 0.4 + 0.5 * Math.abs(Math.sin(t + i * 2)), () => elipse(ctx, -380 + hash(i, 2) * 1860, -280 + hash(i, 7) * 1100, 2 + hash(i, 4) * 3, 2 + hash(i, 4) * 3, P.branco));
  else { const sy = cedo ? 960 : 440; alfa(ctx, 0.28, () => elipse(ctx, 830, sy, 150, 150, P.sol)); elipse(ctx, 830, sy, 94, 94, P.sol); for (const [x, y, e] of [[200, 560, 1.1], [620, 420, 0.8], [1060, 640, 0.9]]) alfa(ctx, 0.9, () => { const nx = ((x + t * 7 + 240) % 1600) - 240; for (const [p, q, r] of [[-54, 8, 34], [-10, -14, 48], [44, 2, 38]]) elipse(ctx, nx + p * e, y + q * e, r * e, r * e, P.branco); }); }
  if (fogos) [[170, 560, 190, "amarelo", 1], [520, 430, 230, "rosa", 2.1], [900, 600, 200, "verdeSuave", 3.3], [700, 760, 130, "ceu", 4.2], [330, 800, 120, "laranja", 5.4], [1080, 360, 150, "amarelo", 6]].forEach(([x, y, r, c, s]) => fogo(ctx, x, y, r, c, fogos === true ? 0.75 + 0.25 * Math.sin(t * 1.7 + s * 2) : 0.9, s));
  const longe = noite ? P.tinta : P.morroLonge, perto = noite ? P.contorno : P.morro;
  ctx.fillStyle = longe; ctx.beginPath(); ctx.moveTo(-400, 1090); ctx.quadraticCurveTo(-120, 880, 120, 1010); ctx.quadraticCurveTo(230, 1060, 330, 1090); ctx.fill();
  ctx.fillStyle = perto; ctx.beginPath(); ctx.moveTo(120, 1092); ctx.bezierCurveTo(190, 1000, 210, 800, 320, 780); ctx.bezierCurveTo(430, 780, 450, 930, 520, 1092); ctx.fill();
  if (noite) for (let i = 0; i < 40; i++) alfa(ctx, 0.7, () => caixa(ctx, -300 + hash(i, 3) * 1600, 1040 + hash(i, 8) * 40, 9, 12, 2, i % 3 ? P.janela : P.amarelo));
  ctx.fillStyle = vertical(ctx, 1080, 1260, noite ? P.azulEscuro : P.azul, noite ? P.marinho : P.ceu); ctx.fillRect(-400, 1080, 1900, 220);
  for (let i = 0; i < 16; i++) alfa(ctx, noite ? 0.35 : 0.6, () => caixa(ctx, -380 + hash(i, 6) * 1800 + Math.sin(t + i) * 20, 1096 + hash(i, 2) * 110, 60 + hash(i, 9) * 90, 7, 4, P.branco));
  // espuma e areia
  const borda = (d) => { ctx.beginPath(); ctx.moveTo(-400, 2500); ctx.lineTo(-400, 1238 + d); for (let x = -400; x <= 1500; x += 20) ctx.lineTo(x, 1234 + d + Math.sin(x / 90 + t * 0.8) * 10); ctx.lineTo(1500, 2500); ctx.fill(); };
  ctx.fillStyle = noite ? P.metal : P.branco; borda(0); ctx.fillStyle = noite ? P.madeiraEscura : P.massa; alfa(ctx, 0.5, () => borda(16)); ctx.fillStyle = noite ? P.madeira : P.areia; borda(34);
  for (let i = 0; i < 90; i++) alfa(ctx, 0.5, () => elipse(ctx, -380 + hash(i, 3) * 1860, 1300 + hash(i, 5) * 760, 5 + hash(i, 6) * 7, 3, noite ? P.madeiraEscura : P.madeiraClara));
}
