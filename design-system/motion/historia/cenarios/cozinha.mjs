// Cozinha da Dona Cida: azulejo, janela com luz, armários, geladeira e relógio; na frente das pessoas, a bancada com o fogão.
// opcoes: { relogio: false | { em, de, para, dur } , hora: 11.2, panelas: true, pressao: true, colher: { quem, x, y, lado, ate }, entardecer: true }. Chão das pessoas: y ≈ 1500 (a bancada cobre as pernas).
import { P } from "../paleta.mjs";
import { elipse, caixa, traco, poli, vertical } from "../desenho.mjs";
import { prog, ease, lerp, hash } from "../../util.mjs";
import { panelaDe, colherDe } from "../objetos/panela.mjs";
import { relogioDe } from "../objetos/relogio.mjs";

const TAMPO = 1250;

function armario(ctx, x, y, w, h, cor = P.azul, sombra = P.azulEscuro) {
  caixa(ctx, x, y, w, h, 16, sombra); caixa(ctx, x + 7, y + 7, w - 14, h - 18, 12, cor);
  ctx.save(); ctx.globalAlpha = 0.16; ctx.strokeStyle = P.branco; ctx.lineWidth = 8; ctx.beginPath(); ctx.roundRect(x + 32, y + 32, w - 64, h - 68, 10); ctx.stroke(); ctx.restore();
}

export function desenhar(ctx, t, o = {}, lt = 0) {
  ctx.fillStyle = P.parede; ctx.fillRect(-300, -300, 1680, 1200);
  ctx.save(); ctx.globalAlpha = 0.45; for (let x = -300; x < 1400; x += 120) { ctx.fillStyle = P.paredeEscura; ctx.fillRect(x, -300, 60, 1200); } ctx.restore();
  // azulejos: painel com a flor azul dos azulejos antigos, um sim, um não
  ctx.fillStyle = P.azulejo; ctx.fillRect(-300, 792, 1680, 900);
  for (let l = 0; l < 5; l++) for (let c = 0; c < 15; c++) {
    const x = -300 + c * 116, y = 820 + l * 116; caixa(ctx, x + 4, y + 4, 108, 108, 8, (l + c) % 2 ? P.ceuClaro : P.azulejoLinha);
    if ((l + c) % 2) { ctx.save(); ctx.globalAlpha = 0.38; ctx.translate(x + 58, y + 58); for (let k = 0; k < 4; k++) { ctx.rotate(Math.PI / 2); elipse(ctx, 0, -25, 10, 20, P.azul); elipse(ctx, 34, -34, 7, 7, P.azul); } elipse(ctx, 0, 0, 8, 8, P.amarelo); ctx.restore(); }
  }
  caixa(ctx, -300, 788, 1680, 26, 0, P.azul); caixa(ctx, -300, 814, 1680, 7, 0, P.azulEscuro);
  // janela com a vista do morro, cortina e vasinho
  const X = 610, Y = 330, W = 330, H = 400;
  caixa(ctx, X - 24, Y - 24, W + 48, H + 48, 18, P.madeiraEscura); caixa(ctx, X - 16, Y - 18, W + 32, H + 34, 14, P.madeira);
  ctx.save(); ctx.beginPath(); ctx.rect(X, Y, W, H); ctx.clip(); ctx.fillStyle = vertical(ctx, Y, Y + H, o.entardecer ? P.ceuTarde : P.ceu, o.entardecer ? P.ceuTardeClaro : P.ceuClaro); ctx.fillRect(X, Y, W, H);
  elipse(ctx, X + 246, Y + 120, 46, 46, P.sol); ctx.globalAlpha = 0.3; elipse(ctx, X + 246, Y + 120, 68 + Math.sin(t * 1.5) * 5, 68 + Math.sin(t * 1.5) * 5, P.sol); ctx.globalAlpha = 1;
  const n = ((t * 12) % 480) - 70; for (const [a, b, r] of [[0, 0, 24], [28, -12, 30], [60, 0, 24]]) elipse(ctx, X + n + a, Y + 190 + b, r, r * 0.8, P.branco);
  elipse(ctx, X + 60, Y + 410, 190, 130, P.morroLonge); elipse(ctx, X + 270, Y + 430, 180, 130, P.morro); ctx.restore();
  caixa(ctx, X + W / 2 - 8, Y, 16, H, 0, P.madeira); caixa(ctx, X, Y + H * 0.55, W, 14, 0, P.madeira);
  for (const l of [-1, 1]) { const b = X + W / 2 + l * (W / 2 + 22), v = Math.sin(t * 1.2 + l) * 8; ctx.fillStyle = P.tomate; ctx.beginPath(); ctx.moveTo(b, Y - 26); ctx.lineTo(b - l * 132, Y - 26); ctx.quadraticCurveTo(b - l * (110 + v), Y + 150, b - l * 26, Y + 250); ctx.lineTo(b, Y + 250); ctx.fill(); traco(ctx, [[b - l * 36, Y + 4], [b - l * (30 + v * 0.4), Y + 190]], 6, P.rosa); }
  traco(ctx, [[X - 50, Y - 34], [X + W + 50, Y - 34]], 16, P.madeiraEscura);
  caixa(ctx, X - 44, Y + H + 16, W + 88, 26, 8, P.madeiraClara);
  for (const [x, cor] of [[X + 48, P.alface], [X + 282, P.morro]]) { for (let k = 0; k < 5; k++) elipse(ctx, x - 30 + k * 15, Y + H - 62 - (k % 2) * 16 + Math.sin(t * 1.7 + k) * 2, 14, 26, cor, (k - 2) * 0.35); poli(ctx, [[x - 34, Y + H - 40], [x + 34, Y + H - 40], [x + 25, Y + H + 16], [x - 25, Y + H + 16]], P.laranja); }
  // luz da janela entrando
  ctx.save(); ctx.globalAlpha = 0.16; poli(ctx, [[X, Y], [X + W, Y], [X + W - 190, 1280], [X - 520, 1280]], P.recheio); ctx.restore();
  // armários altos e prateleira com potes
  armario(ctx, -280, 90, 330, 400); armario(ctx, 60, 90, 330, 400); caixa(ctx, 20, 400, 14, 56, 7, P.amarelo); caixa(ctx, 76, 400, 14, 56, 7, P.amarelo); caixa(ctx, -290, 488, 692, 22, 6, P.azulEscuro);
  caixa(ctx, -300, 700, 700, 22, 8, P.madeira);
  [[-190, P.feijao], [-80, P.areia], [30, P.massaEscura], [140, P.alface], [250, P.tomate], [344, P.recheio]].forEach(([x, cor], i) => { const h = 92 + (i % 2) * 20; caixa(ctx, x - 38, 700 - h, 76, h, 14, P.vidro); caixa(ctx, x - 32, 700 - h * 0.7, 64, h * 0.7 - 5, 10, cor); caixa(ctx, x - 40, 690 - h, 80, 20, 7, P.madeiraEscura); });
  // geladeira com ímãs e bilhete
  caixa(ctx, 1010, 420, 420, 900, 40, P.metalEscuro); caixa(ctx, 1020, 428, 420, 900, 36, P.metal); caixa(ctx, 1020, 690, 420, 12, 0, P.metalEscuro); caixa(ctx, 1044, 560, 18, 100, 9, P.metalEscuro); caixa(ctx, 1044, 730, 18, 160, 9, P.metalEscuro); caixa(ctx, 1096, 760, 110, 120, 4, P.recheio); elipse(ctx, 1150, 764, 12, 12, P.vermelho);
  // relógio
  if (o.relogio !== false) { const r = o.relogio; relogioDe(ctx, 496, 640, 84, r ? lerp(r.de, r.para, prog(lt, r.t ?? 0, (r.t ?? 0) + (r.dur ?? 1), ease.inOutCubic)) : (o.hora ?? 11) + lt / 60); }
}

export function frente(ctx, t, o = {}, lt = 0) {
  // bancada: tampo claro, portas e puxadores
  caixa(ctx, -300, TAMPO - 10, 1680, 70, 0, P.calcada); caixa(ctx, -300, TAMPO + 48, 1680, 26, 0, P.metalEscuro); ctx.fillStyle = P.azulEscuro; ctx.fillRect(-300, TAMPO + 74, 1680, 1300);
  for (let i = 0; i < 3; i++) for (let k = 0; k < 14; k++) elipse(ctx, -280 + k * 124 + hash(i, k) * 90, TAMPO + 4 + i * 16, 7, 3, P.areia);
  for (let x = -290; x < 1380; x += 330) { armario(ctx, x, TAMPO + 88, 316, 130); caixa(ctx, x + 108, TAMPO + 142, 100, 16, 8, P.amarelo); armario(ctx, x, TAMPO + 232, 316, 560); caixa(ctx, x + 268, TAMPO + 280, 16, 90, 8, P.amarelo); }
  if (o.panelas === false) return;
  // fogão embutido, chamas e panelas
  const fx = o.fogao ?? 540; caixa(ctx, fx, TAMPO - 14, 500, 34, 12, P.tinta);
  caixa(ctx, fx, TAMPO + 78, 500, 560, 22, P.metal); caixa(ctx, fx + 40, TAMPO + 190, 420, 330, 26, P.tinta); caixa(ctx, fx + 60, TAMPO + 210, 380, 290, 18, P.azulEscuro);
  ctx.save(); ctx.globalAlpha = 0.5 + 0.1 * Math.sin(t * 5); caixa(ctx, fx + 60, TAMPO + 380, 380, 120, 18, P.laranja); ctx.restore(); caixa(ctx, fx + 60, TAMPO + 152, 380, 18, 9, P.metalEscuro);
  for (let i = 0; i < 4; i++) elipse(ctx, fx + 92 + i * 106, TAMPO + 114, 22, 22, P.tinta);
  for (const [x, w] of [[fx + 130, 96], [fx + 380, 74]]) { for (let k = -2; k <= 2; k++) { const h = 15 + Math.abs(Math.sin(t * 11 + k * 1.9 + x)) * 12; ctx.fillStyle = k % 2 ? P.ceu : P.azul; ctx.beginPath(); ctx.moveTo(x + (k * w) / 2.4 - 14, TAMPO - 10); ctx.quadraticCurveTo(x + (k * w) / 2.4, TAMPO - 22 - h, x + (k * w) / 2.4 + 14, TAMPO - 10); ctx.fill(); } }
  if (o.semFeijao !== true) panelaDe(ctx, fx + 130, TAMPO - 20, 0.92, o.pressao ? "pressao" : "feijao", t);
  panelaDe(ctx, fx + 380, TAMPO - 20, 0.86, "arroz", t);
  if (o.colher) colherDe(ctx, o.colher, lt);
}
