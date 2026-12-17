// Ponto de ônibus na orla: céu, Pão de Açúcar, prédios, calçadão de ondas e a rua. Chão das pessoas: y = 1560.
import { P } from "../paleta.mjs";
import { elipse, caixa, traco, vertical, texto } from "../desenho.mjs";
import { hash } from "../../util.mjs";

function nuvem(ctx, x, y, e) { ctx.globalAlpha = 0.9; for (const [a, b, r] of [[-60, 8, 38], [-18, -14, 52], [38, -6, 44], [80, 12, 30]]) elipse(ctx, x + a * e, y + b * e, r * e, r * e, P.branco); caixa(ctx, x - 92 * e, y + 8 * e, 200 * e, 34 * e, 17 * e, P.branco); ctx.globalAlpha = 1; }

export function desenhar(ctx, t, { tarde = false } = {}) {
  ctx.fillStyle = vertical(ctx, 0, 1150, tarde ? P.ceuTarde : P.ceu, tarde ? P.ceuTardeClaro : P.ceuClaro); ctx.fillRect(-300, -300, 1680, 1600);
  elipse(ctx, 850, 420, 96, 96, P.sol); ctx.globalAlpha = 0.25; elipse(ctx, 850, 420, 140 + Math.sin(t) * 6, 140 + Math.sin(t) * 6, P.sol); ctx.globalAlpha = 1;
  nuvem(ctx, ((t * 9 + 160) % 1600) - 240, 520, 1.2); nuvem(ctx, ((t * 6 + 1000) % 1600) - 240, 690, 0.8);
  // morros: Urca e Pão de Açúcar, com o cabo do bondinho
  ctx.fillStyle = P.morroLonge; ctx.beginPath(); ctx.moveTo(-300, 1120); ctx.quadraticCurveTo(-60, 900, 190, 1000); ctx.quadraticCurveTo(330, 1050, 420, 1120); ctx.fill();
  ctx.fillStyle = P.morro; ctx.beginPath(); ctx.moveTo(230, 1130); ctx.bezierCurveTo(300, 1010, 330, 760, 450, 740); ctx.bezierCurveTo(560, 730, 590, 900, 650, 1130); ctx.fill();
  ctx.fillStyle = P.morroLonge; ctx.beginPath(); ctx.moveTo(560, 1130); ctx.quadraticCurveTo(700, 930, 860, 985); ctx.quadraticCurveTo(1010, 1030, 1400, 930); ctx.lineTo(1400, 1130); ctx.fill();
  traco(ctx, [[450, 742], [800, 968]], 3, P.metalEscuro);
  const b = (t * 0.035) % 1; caixa(ctx, 450 + 350 * b - 14, 746 + 226 * b, 28, 18, 5, P.vermelho);
  // prédios ao fundo
  const cores = [P.predio, P.predio3, P.predio2];
  for (let i = 0; i < 9; i++) {
    const x = -280 + i * 190, h = 150 + hash(i, 5) * 210; if (i >= 3 && i <= 4) continue;
    caixa(ctx, x, 1230 - h, 168, h + 40, 12, cores[i % 3]);
    for (let a = 0; a < 3; a++) for (let l = 0; l < Math.floor(h / 62); l++) caixa(ctx, x + 22 + a * 46, 1230 - h + 24 + l * 58, 30, 36, 6, P.janela);
  }
  for (const x of [-150, 330, 640, 1180]) { caixa(ctx, x - 8, 1140, 16, 110, 6, P.madeiraEscura); elipse(ctx, x, 1110, 72, 66, P.morro); elipse(ctx, x - 26, 1090, 34, 30, "#78BC90"); }
  // calçadão de ondas
  ctx.fillStyle = P.calcada; ctx.fillRect(-300, 1230, 1680, 420);
  ctx.save(); ctx.beginPath(); ctx.rect(-300, 1256, 1680, 366); ctx.clip();
  ctx.strokeStyle = P.calcadaEscura; ctx.globalAlpha = 0.8;
  for (let k = 0; k < 4; k++) { ctx.lineWidth = 20 + k * 6; ctx.beginPath(); for (let x = -300; x <= 1400; x += 12) { const y = 1290 + k * 92 + Math.sin(x / (46 + k * 10)) * (15 + k * 5); x === -300 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke(); }
  ctx.restore(); ctx.globalAlpha = 1;
  // meio-fio e rua
  caixa(ctx, -300, 1622, 1680, 34, 0, P.metal); ctx.fillStyle = P.asfalto; ctx.fillRect(-300, 1656, 1680, 700);
  for (let x = -260; x < 1400; x += 260) caixa(ctx, x, 1800, 150, 18, 9, P.faixa);
  // abrigo e placa
  caixa(ctx, 590, 900, 480, 34, 14, P.azulEscuro); caixa(ctx, 620, 934, 18, 620, 6, P.metalEscuro); caixa(ctx, 1030, 934, 18, 620, 6, P.metalEscuro);
  ctx.fillStyle = P.vidro; ctx.fillRect(638, 960, 392, 420); caixa(ctx, 650, 1400, 370, 24, 10, P.madeira); caixa(ctx, 690, 1424, 18, 120, 4, P.metalEscuro); caixa(ctx, 962, 1424, 18, 120, 4, P.metalEscuro);
  caixa(ctx, 106, 820, 18, 740, 6, P.metalEscuro); elipse(ctx, 115, 800, 84, 84, P.azul); elipse(ctx, 115, 800, 70, 70, P.branco);
  caixa(ctx, 68, 766, 94, 60, 12, P.azul); caixa(ctx, 76, 774, 78, 24, 5, P.ceuClaro); elipse(ctx, 88, 828, 9, 9, P.tinta); elipse(ctx, 142, 828, 9, 9, P.tinta);
}
