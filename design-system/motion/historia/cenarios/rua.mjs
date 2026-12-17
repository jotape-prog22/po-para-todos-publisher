// Rua do comércio com três mercados: Azul, Mercadão e Verde. Opções: { tarde }. Chão das pessoas: y = 1560. O Mercadão fica no meio (x 250–830).
import { P } from "../paleta.mjs";
import { elipse, caixa, poli, traco, vertical, texto, FONTE } from "../desenho.mjs";
import { hash } from "../../util.mjs";
import { itemDe, MERCADOS } from "../objetos/compras.mjs";
function loja(ctx, x, w, y0, m, grande) {
  const c = P[m.cor], base = 1400;
  caixa(ctx, x, y0, w, base - y0, [18, 18, 0, 0], P.parede); caixa(ctx, x, y0, w, 26, 8, P.paredeEscura); ctx.save(); ctx.globalAlpha *= 0.35; for (let k = x + 24; k < x + w - 10; k += 60) caixa(ctx, k, y0 + 40, 26, base - y0 - 40, 0, P.paredeEscura); ctx.restore();
  const ph = grande ? 130 : 104; caixa(ctx, x + 18, y0 + 46, w - 36, ph, 20, P.marinho); caixa(ctx, x + 26, y0 + 54, w - 52, ph - 16, 14, c); texto(ctx, m.nome, x + w / 2, y0 + 46 + ph / 2 + 4, { tam: grande ? 84 : 50, cor: P.branco, fonte: FONTE.titulo, max: w - 84 });
  // vitrine com o que ele vende, porta e toldo
  const vy = y0 + ph + 170, vh = base - 90 - vy, pw = grande ? 170 : 124, vw = w - pw - 70;
  caixa(ctx, x + 22, vy, vw, vh, 12, P.madeiraEscura); caixa(ctx, x + 34, vy + 12, vw - 24, vh - 24, 6, P.janela);
  const col = grande ? 2 : 1, lin = Math.ceil(m.itens.length / col); m.itens.forEach((n, i) => { const cx = x + 22 + (vw * ((i % col) + 0.5)) / col, cy = vy + 22 + ((vh - 30) * (Math.floor(i / col) + 0.5)) / lin; caixa(ctx, cx - vw / col / 2 + 20, cy + 46 * (grande ? 1.35 : 1), vw / col - 40, 9, 4, P.madeira); itemDe(ctx, n, cx, cy, grande ? 1.35 : 0.95); });
  const px = x + w - pw - 24; caixa(ctx, px, vy, pw, base - vy, [12, 12, 0, 0], P.madeiraEscura); caixa(ctx, px + 12, vy + 12, pw - 24, base - vy - 12, [8, 8, 0, 0], P.vidro); caixa(ctx, px + 26, vy + (base - vy) / 2, 12, 70, 6, P.amarelo);
  const n = Math.round(w / 64), lw = (w + 24) / n, ty = y0 + ph + 70; for (let i = 0; i < n; i++) { const a = x - 12 + i * lw; caixa(ctx, a, ty, lw + 1, 70, 0, i % 2 ? P.branco : c); elipse(ctx, a + lw / 2, ty + 70, lw / 2, 20, i % 2 ? P.branco : c); }
}
export function desenhar(ctx, t, { tarde = false } = {}) {
  ctx.fillStyle = vertical(ctx, 0, 1150, tarde ? P.ceuTarde : P.ceu, tarde ? P.ceuTardeClaro : P.ceuClaro); ctx.fillRect(-400, -300, 1900, 1700);
  elipse(ctx, tarde ? 160 : 900, tarde ? 560 : 330, 84, 84, P.sol);
  for (const [x, y, e] of [[140, 350, 1], [760, 470, 0.8], [1120, 260, 1.1]]) { const nx = ((x + t * 8 + 240) % 1600) - 240; ctx.save(); ctx.globalAlpha = 0.9; for (const [a, b, r] of [[-50, 8, 34], [-8, -12, 46], [42, 4, 36]]) elipse(ctx, nx + a * e, y + b * e, r * e, r * e, P.branco); ctx.restore(); }
  for (let i = 0; i < 9; i++) { const h = 300 + hash(i, 5) * 300, x = -360 + i * 200; caixa(ctx, x, 1300 - h, 180, h, 10, [P.predio, P.predio3, P.predio2][i % 3]); for (let a = 0; a < 3; a++) for (let l = 0; l < 4; l++) caixa(ctx, x + 22 + a * 50, 1330 - h + l * 62, 30, 38, 5, P.janela); }
  loja(ctx, -190, 400, 700, MERCADOS.azul); loja(ctx, 870, 400, 700, MERCADOS.verde); loja(ctx, 240, 600, 520, MERCADOS.mercadao, true);
  ctx.fillStyle = P.calcada; ctx.fillRect(-400, 1396, 1900, 260); for (let x = -400; x < 1500; x += 130) traco(ctx, [[x, 1400], [x - 60, 1650]], 4, P.metal); traco(ctx, [[-400, 1500], [1500, 1500]], 4, P.metal);
  caixa(ctx, -400, 1650, 1900, 34, 0, P.metalEscuro); ctx.fillStyle = P.asfalto; ctx.fillRect(-400, 1682, 1900, 800); for (let x = -360; x < 1500; x += 260) caixa(ctx, x, 1800, 150, 18, 9, P.faixa);
}
