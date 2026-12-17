// Noite, rio e uma ponte de corda entre dois barrancos. Opções: { tabuleiro: 1010 (y da ponte), margem: 1330 (y do gramado da frente; false = sem gramado) }
// Quem atravessa pisa em y = tabuleiro; quem espera na frente, em y ≈ margem + 60. Barrancos: x < 300 e x > 780.
import { P } from "../paleta.mjs";
import { elipse, caixa, traco, poli, vertical } from "../desenho.mjs";
import { hash } from "../../util.mjs";
const alfa = (ctx, a, fn) => { ctx.save(); ctx.globalAlpha *= a; fn(); ctx.restore(); };
const LX = 540;   // a lua, no meio do rio
export const BARRANCO = { e: 300, d: 780 };

export function desenhar(ctx, t, { tabuleiro: Y = 1010, margem = false } = {}) {
  ctx.fillStyle = vertical(ctx, 0, Y + 200, P.marinho, P.azulEscuro); ctx.fillRect(-300, -300, 1680, 2600);
  for (let i = 0; i < 70; i++) alfa(ctx, 0.35 + 0.5 * Math.abs(Math.sin(t * 1.3 + i * 2.1)), () => elipse(ctx, -280 + hash(i, 2) * 1640, -200 + hash(i, 7) * (Y + 20), 2 + hash(i, 4) * 3, 2 + hash(i, 4) * 3, P.branco));
  alfa(ctx, 0.13, () => elipse(ctx, LX, 660, 150, 150, P.faixa)); elipse(ctx, LX, 660, 74, 74, P.faixa); alfa(ctx, 0.5, () => { elipse(ctx, LX - 22, 642, 15, 15, P.areia); elipse(ctx, LX + 22, 684, 20, 20, P.areia); elipse(ctx, LX + 18, 628, 8, 8, P.areia); });
  // morros e cidade ao longe
  ctx.fillStyle = P.tinta; ctx.beginPath(); ctx.moveTo(-300, Y + 60); ctx.quadraticCurveTo(0, Y - 210, 260, Y - 60); ctx.bezierCurveTo(360, Y - 40, 390, Y - 250, 500, Y - 260); ctx.bezierCurveTo(610, Y - 250, 640, Y - 60, 760, Y - 40); ctx.quadraticCurveTo(1000, Y - 190, 1400, Y - 30); ctx.lineTo(1400, Y + 300); ctx.lineTo(-300, Y + 300); ctx.fill();
  for (let i = 0; i < 46; i++) alfa(ctx, 0.6 + 0.4 * Math.sin(t * 2 + i), () => caixa(ctx, 310 + hash(i, 3) * 460, Y - 20 + hash(i, 8) * 150, 8, 11, 2, i % 3 ? P.janela : P.amarelo));
  // rio, com o reflexo da lua
  ctx.fillStyle = vertical(ctx, Y + 160, Y + 620, P.azul, P.marinho); ctx.fillRect(-300, Y + 170, 1680, 1500);
  for (let i = 0; i < 26; i++) { const y = Y + 200 + i * 26, x = 120 + hash(i, 6) * 840 + Math.sin(t * 0.9 + i) * 26; alfa(ctx, 0.28, () => caixa(ctx, x - 60, y, 70 + hash(i, 9) * 110, 7, 4, P.ceu)); }
  for (let i = 0; i < 9; i++) alfa(ctx, 0.4, () => caixa(ctx, LX - 60 - (i % 3) * 14 + Math.sin(t * 1.4 + i) * 10, Y + 200 + i * 30, 90 + (i % 2) * 40, 9, 5, P.faixa));
  // barrancos
  for (const [x0, x1, s] of [[-300, BARRANCO.e, 1], [1380, BARRANCO.d, -1]]) {
    poli(ctx, [[x0, Y], [x1 - s * 6, Y], [x1 + s * 4, Y + 60], [x1 - s * 34, Y + 170], [x1 - s * 8, Y + 290], [x1 - s * 60, Y + 460], [x0, Y + 460]], P.madeiraEscura);
    poli(ctx, [[x1 - s * 6, Y], [x1 + s * 4, Y + 60], [x1 - s * 34, Y + 170], [x1 - s * 8, Y + 290], [x1 - s * 60, Y + 460], [x1 - s * 120, Y + 460], [x1 - s * 74, Y + 280], [x1 - s * 100, Y + 160], [x1 - s * 60, Y + 50]], P.feijao);
    const a = Math.min(x0, x1), w = Math.abs(x1 - x0); caixa(ctx, a, Y - 8, w, 38, 16, P.morro); for (let k = 0; k < 24; k++) { const gx = a + 10 + k * (w / 24); if (gx > -60 && gx < 1140) poli(ctx, [[gx, Y - 4], [gx + 8, Y - 24 - hash(k, 2) * 12], [gx + 16, Y - 4]], P.morro); }
  }
  // ponte de corda: postes, cordas e tábuas
  const a = BARRANCO.e - 26, b = BARRANCO.d + 26, cai = (x) => Math.sin(((x - a) / (b - a)) * Math.PI) * 16;
  for (const alt of [132]) { const pts = []; for (let x = a; x <= b; x += 20) pts.push([x, Y - alt + cai(x) * 2.4]); traco(ctx, pts, 8, P.madeira); }
  for (let x = a + 34; x < b; x += 46) traco(ctx, [[x, Y - 132 + cai(x) * 2.4], [x, Y + cai(x)]], 4, P.madeira);
  for (let x = a; x < b - 10; x += 32) caixa(ctx, x, Y - 2 + cai(x), 27, 18, 5, hash(x, 1) > 0.5 ? P.madeiraClara : P.madeira);
  for (const x of [a, b]) { caixa(ctx, x - 13, Y - 176, 26, 190, 8, P.madeiraClara); elipse(ctx, x, Y - 178, 18, 12, P.madeira); }
  if (margem) gramado(ctx, margem);
}

function gramado(ctx, Y) {
  ctx.fillStyle = P.morro; ctx.beginPath(); ctx.moveTo(-300, Y + 30); ctx.quadraticCurveTo(540, Y - 50, 1380, Y + 30); ctx.lineTo(1380, 2300); ctx.lineTo(-300, 2300); ctx.fill();
  ctx.save(); ctx.globalAlpha *= 0.28; ctx.fillStyle = P.marinho; ctx.fillRect(-300, Y + 190, 1680, 1200); ctx.restore();
  for (let k = 0; k < 40; k++) { const x = -60 + hash(k, 3) * 1200, y = Y + 30 + hash(k, 5) * 320; poli(ctx, [[x, y], [x + 7, y - 26], [x + 14, y]], P.morroLonge); }
}
