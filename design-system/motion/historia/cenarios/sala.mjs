// Sala na noite de Natal: árvore com pisca-pisca, janela com a cidade, sofá, quadros e presentes abertos. Chão das pessoas: y ≈ 1560.
// opcoes: { arvoreX: 540 }
import { P } from "../paleta.mjs";
import { elipse, caixa, traco, poli, vertical } from "../desenho.mjs";
import { hash, TAU } from "../../util.mjs";

const LUZES = [P.vermelho, P.amarelo, P.azul, P.laranja, P.rosa];
const acesa = (t, i) => 0.45 + 0.55 * Math.max(0, Math.sin(t * 3.2 + i * 2.1));
function luz(ctx, x, y, i, t, r = 13) { const c = LUZES[i % 5]; ctx.save(); ctx.globalAlpha *= 0.28 * acesa(t, i); elipse(ctx, x, y, r * 2.5, r * 2.5, c); ctx.restore(); elipse(ctx, x, y, r, r * 1.2, c); ctx.save(); ctx.globalAlpha *= acesa(t, i); elipse(ctx, x - r * 0.25, y - r * 0.3, r * 0.4, r * 0.5, P.branco); ctx.restore(); }

function arvore(ctx, x, t) {
  ctx.save(); ctx.translate(x, 0);
  caixa(ctx, -34, 1270, 68, 120, 6, P.madeiraEscura); poli(ctx, [[-92, 1330], [92, 1330], [72, 1440], [-72, 1440]], P.tomate); caixa(ctx, -100, 1318, 200, 30, 12, P.vermelho);
  const andar = (y0, y1, w, cor) => { ctx.fillStyle = cor; ctx.beginPath(); ctx.moveTo(0, y0); ctx.quadraticCurveTo(w * 0.35, y0 + (y1 - y0) * 0.62, w, y1 - 12); const n = 6; for (let i = 0; i < n; i++) { const a = w - (2 * w * i) / n, b = w - (2 * w * (i + 1)) / n; ctx.quadraticCurveTo((a + b) / 2, y1 + 44, b, y1 - 12); } ctx.quadraticCurveTo(-w * 0.35, y0 + (y1 - y0) * 0.62, 0, y0); ctx.fill(); };
  andar(900, 1290, 300, P.morro); ctx.save(); ctx.globalAlpha = 0.16; elipse(ctx, 0, 1130, 190, 32, P.marinho); ctx.restore();
  andar(740, 1090, 244, P.morro); ctx.save(); ctx.globalAlpha = 0.16; elipse(ctx, 0, 912, 140, 26, P.marinho); ctx.restore(); andar(590, 880, 180, P.morro);
  ctx.save(); ctx.globalAlpha = 0.3; for (const [a, b, w] of [[930, 1250, 180], [770, 1050, 140], [620, 840, 96]]) { ctx.fillStyle = P.verdeSuave; ctx.beginPath(); ctx.moveTo(-6, a); ctx.quadraticCurveTo(-w * 0.45, a + (b - a) * 0.6, -w, b); ctx.quadraticCurveTo(-w * 0.4, b - 10, -6, a); ctx.fill(); } ctx.restore();
  // festão e luzes em três voltas
  [[760, 96, 34], [960, 156, 44], [1160, 214, 52]].forEach(([y, w, q], l) => { const pt = (u) => [lerpX(-w, w, u), y + Math.sin(u * Math.PI) * q - u * 34]; traco(ctx, Array.from({ length: 13 }, (_, i) => pt(i / 12)), 8, P.recheio); for (let i = 0; i <= 4 + l; i++) { const p = pt(i / (4 + l)); luz(ctx, p[0], p[1] + 8, i + l * 2, t); } });
  for (const [bx, by, c] of [[-40, 850, P.vermelho], [66, 1040, P.azul], [-118, 1090, P.amarelo], [30, 1226, P.vermelho], [-190, 1244, P.azul], [196, 1230, P.laranja]]) { elipse(ctx, bx, by, 25, 25, c); elipse(ctx, bx - 8, by - 9, 7, 7, P.branco); }
  ctx.save(); ctx.translate(0, 578); ctx.rotate(Math.sin(t * 1.6) * 0.05); ctx.save(); ctx.globalAlpha *= 0.25 + 0.1 * Math.sin(t * 3); elipse(ctx, 0, 0, 92, 92, P.sol); ctx.restore(); ctx.fillStyle = P.sol; ctx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 26 : 58, a = -TAU / 4 + (i * TAU) / 10; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.fill(); ctx.restore();
  ctx.restore();
}
const lerpX = (a, b, u) => a + (b - a) * u;

function pacote(ctx, x, y, w, h, cor, fita, aberto) {
  caixa(ctx, x, y - h, w, h, 8, cor); caixa(ctx, x + w / 2 - 13, y - h, 26, h, 0, fita);
  if (aberto) { caixa(ctx, x + 8, y - h - 6, w - 16, 18, 4, P.marinho); for (let i = 0; i < 4; i++) poli(ctx, [[x + 10 + (i * (w - 20)) / 4, y - h + 8], [x + 10 + ((i + 0.5) * (w - 20)) / 4, y - h - 34 - (i % 2) * 14], [x + 10 + ((i + 1) * (w - 20)) / 4, y - h + 8]], P.creme); }
  else { caixa(ctx, x - 8, y - h - 8, w + 16, 28, 8, cor); caixa(ctx, x + w / 2 - 13, y - h - 8, 26, 28, 0, fita); for (const l of [-1, 1]) elipse(ctx, x + w / 2 + l * 22, y - h - 20, 24, 13, fita, l * 0.4); }
}

export function desenhar(ctx, t, o = {}) {
  // parede com papel listrado e lambri
  ctx.fillStyle = P.ceuClaro; ctx.fillRect(-300, -300, 1680, 1700); ctx.save(); ctx.globalAlpha = 0.16; for (let x = -300; x < 1400; x += 140) { ctx.fillStyle = P.azul; ctx.fillRect(x, -300, 70, 1400); } ctx.restore();
  caixa(ctx, -300, 1050, 1680, 300, 0, P.creme); caixa(ctx, -300, 1040, 1680, 22, 0, P.branco); ctx.save(); ctx.globalAlpha = 0.5; for (let x = -290; x < 1400; x += 190) { ctx.strokeStyle = P.areia; ctx.lineWidth = 7; ctx.beginPath(); ctx.roundRect(x, 1090, 160, 210, 8); ctx.stroke(); } ctx.restore();
  // chão de tábuas e tapete
  ctx.fillStyle = P.madeiraClara; ctx.fillRect(-300, 1350, 1680, 1000); caixa(ctx, -300, 1330, 1680, 26, 0, P.branco);
  for (let l = 0; l < 9; l++) { traco(ctx, [[-300, 1420 + l * 74], [1380, 1420 + l * 74]], 4, P.madeira); for (let i = 0; i < 5; i++) { const x = -300 + i * 400 + hash(l, i) * 300; traco(ctx, [[x, 1420 + l * 74], [x, 1420 + (l + 1) * 74]], 4, P.madeira); } }
  elipse(ctx, 540, 1600, 660, 150, P.azulEscuro); elipse(ctx, 540, 1596, 620, 132, P.azul); ctx.save(); ctx.globalAlpha = 0.5; for (let i = 0; i < 22; i++) { const a = (i * TAU) / 22; elipse(ctx, 540 + Math.cos(a) * 560, 1596 + Math.sin(a) * 112, 13, 9, P.ceuClaro); } ctx.restore();
  // janela: noite na cidade
  caixa(ctx, -40, 440, 372, 470, 20, P.madeiraEscura); ctx.save(); ctx.beginPath(); ctx.roundRect(-18, 462, 328, 426, 10); ctx.clip(); ctx.fillStyle = vertical(ctx, 462, 888, P.marinho, P.azulEscuro); ctx.fillRect(-18, 462, 328, 426);
  for (let i = 0; i < 16; i++) { ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 2 + i * 1.7); elipse(ctx, -10 + hash(i, 2) * 310, 474 + hash(i, 7) * 200, 4, 4, P.branco); } ctx.globalAlpha = 1; elipse(ctx, 236, 540, 38, 38, P.faixa); elipse(ctx, 220, 532, 34, 34, P.marinho);
  for (let i = 0; i < 4; i++) { const h = 120 + hash(i, 5) * 120; caixa(ctx, -20 + i * 84, 890 - h, 78, h, 6, i % 2 ? P.tinta : P.calcadaEscura); for (let a = 0; a < 2; a++) for (let l = 0; l < 4; l++) if (hash(i * 9 + a, l) > 0.35) caixa(ctx, -6 + i * 84 + a * 32, 906 - h + l * 44, 19, 24, 3, P.sol); } ctx.restore();
  caixa(ctx, 138, 462, 15, 426, 0, P.madeira); caixa(ctx, -18, 660, 328, 14, 0, P.madeira); caixa(ctx, -60, 900, 412, 28, 9, P.madeiraClara);
  for (const l of [-1, 1]) { const b = 146 + l * 218, v = Math.sin(t * 1.1 + l) * 7; ctx.fillStyle = P.tomate; ctx.beginPath(); ctx.moveTo(b, 418); ctx.lineTo(b - l * 130, 418); ctx.quadraticCurveTo(b - l * (104 + v), 640, b - l * 30, 930); ctx.lineTo(b, 930); ctx.fill(); traco(ctx, [[b - l * 40, 440], [b - l * (30 + v * 0.4), 880]], 6, P.vermelho); } traco(ctx, [[-110, 412], [400, 412]], 15, P.madeiraEscura);
  // quadros à direita: retrato e o grafo da marca
  caixa(ctx, 800, 470, 220, 190, 12, P.madeiraEscura); caixa(ctx, 818, 488, 184, 154, 6, P.creme); const n = [[858, 600], [962, 560], [900, 520]]; traco(ctx, [...n, n[0]], 8, P.verde); for (const p of n) elipse(ctx, ...p, 15, 15, P.verde);
  caixa(ctx, 1048, 540, 170, 210, 12, P.madeira); caixa(ctx, 1064, 556, 138, 178, 6, P.ceu); elipse(ctx, 1133, 720, 90, 56, P.morro); elipse(ctx, 1160, 600, 22, 22, P.sol);
  // sofá
  caixa(ctx, 690, 1010, 760, 330, 60, P.azulEscuro); caixa(ctx, 710, 1030, 350, 220, 44, P.azul); caixa(ctx, 1072, 1030, 350, 220, 44, P.azul); caixa(ctx, 700, 1210, 760, 130, 34, P.azul); caixa(ctx, 660, 1110, 110, 250, 50, P.azulEscuro); ctx.save(); ctx.translate(990, 1140); ctx.rotate(0.2); caixa(ctx, -74, -74, 148, 148, 26, P.amarelo); ctx.restore();
  // varal de luzes no alto
  for (let k = 0; k < 4; k++) { const x0 = -300 + k * 420, pt = (u) => [x0 + u * 420, 190 + Math.sin(u * Math.PI) * 96]; traco(ctx, Array.from({ length: 11 }, (_, i) => pt(i / 10)), 6, P.tinta); for (let i = 1; i < 6; i++) { const p = pt(i / 6); luz(ctx, p[0], p[1] + 16, i + k, t, 16); } }
  arvore(ctx, o.arvoreX ?? 540, t);
  const ax = o.arvoreX ?? 540; pacote(ctx, ax - 250, 1450, 130, 96, P.vermelho, P.recheio, true); pacote(ctx, ax + 110, 1456, 150, 112, P.roxo, P.amarelo, true); pacote(ctx, ax - 92, 1470, 110, 72, P.azul, P.branco, false); pacote(ctx, ax + 18, 1478, 86, 60, P.laranja, P.creme, false);
}
