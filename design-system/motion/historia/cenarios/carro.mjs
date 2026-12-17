// Corrida de táxi-perua vista de lado: a cidade passa atrás, as pessoas ficam nas janelas e a lataria vem na frente delas.
// opcoes: { velocidade: 300 (px/s; 0 = parado), entardecer: true, noite: true }. Pessoas: escala ≈ 0.9, y ≈ 1478, x = 190, 468 ou 746 (uma por janela); o motorista já vem desenhado.
import { P } from "../paleta.mjs";
import { elipse, caixa, traco, poli, texto, vertical, FONTE } from "../desenho.mjs";
import { hash, TAU } from "../../util.mjs";

const JAN = [[62, 256], [340, 256], [618, 256]], TOPO = 806, PEITORIL = 1156, CHAO = 1520;
const volta = (x, n) => ((x % n) + n) % n;

// Lataria inteira (sem as janelas): traseira arredondada à esquerda, frente inclinada à direita.
function contorno(ctx) {
  ctx.moveTo(96, 744); ctx.lineTo(892, 744); ctx.quadraticCurveTo(960, 748, 990, 820); ctx.lineTo(1046, 1030); ctx.quadraticCurveTo(1076, 1130, 1076, 1230); ctx.lineTo(1076, 1390);
  ctx.quadraticCurveTo(1076, 1430, 1036, 1430); ctx.lineTo(44, 1430); ctx.quadraticCurveTo(4, 1430, 4, 1390); ctx.lineTo(4, 850); ctx.quadraticCurveTo(6, 748, 96, 744); ctx.closePath();
}
function janelas(ctx) {
  for (const [x, w] of JAN) ctx.roundRect(x, TOPO, w, PEITORIL - TOPO, 40);
  ctx.moveTo(896, TOPO + 24); ctx.quadraticCurveTo(896, TOPO, 918, TOPO); ctx.quadraticCurveTo(940, TOPO + 4, 950, 840); ctx.lineTo(1010, 1060); ctx.quadraticCurveTo(1022, 1110, 1024, PEITORIL); ctx.lineTo(920, PEITORIL); ctx.quadraticCurveTo(896, PEITORIL, 896, PEITORIL - 24); ctx.closePath();
}

export function desenhar(ctx, t, o = {}) {
  const v = o.velocidade ?? 300, d = t * v, ceu = o.noite ? [P.marinho, P.azulEscuro] : o.entardecer ? [P.ceuTarde, P.ceuTardeClaro] : [P.ceu, P.ceuClaro];
  ctx.fillStyle = vertical(ctx, 0, 1250, ...ceu); ctx.fillRect(-300, -300, 1680, 1800);
  if (o.noite) for (let i = 0; i < 40; i++) elipse(ctx, -280 + hash(i, 1) * 1640, -260 + hash(i, 2) * 900, 4, 4, P.branco);
  const sx = 830, sy = 300; elipse(ctx, sx, sy, 84, 84, o.noite ? P.creme : P.sol); ctx.save(); ctx.globalAlpha = 0.22; elipse(ctx, sx, sy, 126 + Math.sin(t * 1.4) * 6, 126 + Math.sin(t * 1.4) * 6, o.noite ? P.creme : P.sol); ctx.restore();
  for (let i = 0; i < 4; i++) { const x = volta(i * 470 - d * 0.04 - t * 8, 1880) - 400, y = 250 + hash(i, 6) * 300; ctx.save(); ctx.globalAlpha = o.noite ? 0.2 : 0.9; for (const [a, b, r] of [[-60, 8, 36], [-18, -14, 50], [38, -6, 42], [80, 12, 28]]) elipse(ctx, x + a, y + b, r, r, P.branco); caixa(ctx, x - 92, y + 8, 200, 32, 16, P.branco); ctx.restore(); }
  for (let i = 0; i < 5; i++) elipse(ctx, volta(i * 440 - d * 0.1, 2200) - 400, 1180, 330, 330 + hash(i, 8) * 170, i % 2 ? P.morro : P.morroLonge);
  // prédios em duas distâncias
  const cores = [P.predio, P.predio3, P.predio2];
  for (const [f, passo, esc, n, op] of [[0.28, 250, 0.8, 9, 0.6], [0.6, 300, 1, 8, 1]]) for (let i = 0; i < n; i++) {
    const x = volta(i * passo - d * f, n * passo) - 500, h = (380 + hash(i, 5, f) * 330) * esc, w = (f < 0.5 ? 200 : 236);
    ctx.save(); ctx.globalAlpha = op; caixa(ctx, x, 1400 - h, w, h, 14, cores[(i + (f < 0.5 ? 1 : 0)) % 3]); caixa(ctx, x - 8, 1400 - h, w + 16, 22, 8, P.madeiraClara);
    for (let a = 0; a < 3; a++) for (let l = 0; l < Math.floor(h / 92); l++) caixa(ctx, x + 26 + a * (w / 3.2), 1400 - h + 46 + l * 84, 42, 50, 8, hash(i, a, l) > 0.7 ? P.sol : P.janela);
    ctx.restore();
  }
  // calçada, meio-fio e rua
  ctx.fillStyle = P.calcada; ctx.fillRect(-300, 1330, 1680, 120);
  for (let i = 0; i < 7; i++) { const x = volta(i * 330 - d, 2310) - 500; caixa(ctx, x - 9, 1150, 18, 220, 6, P.madeiraEscura); elipse(ctx, x, 1120, 92, 86, P.morro); elipse(ctx, x - 30, 1092, 44, 38, P.alface); }
  caixa(ctx, -300, 1440, 1680, 26, 0, P.metal); ctx.fillStyle = P.asfalto; ctx.fillRect(-300, 1466, 1680, 900);
  for (let i = 0; i < 8; i++) caixa(ctx, volta(i * 270 - d * 1.25, 2160) - 500, 1690, 160, 22, 11, P.faixa);
  // por dentro da perua: fundo claro, janela do outro lado e encostos
  elipse(ctx, 540, CHAO + 8, 560, 26, P.sombra);
  ctx.save(); ctx.beginPath(); janelas(ctx); ctx.clip(); ctx.fillStyle = P.metalEscuro; ctx.fillRect(0, 780, 1080, 400);
  ctx.fillStyle = o.noite ? P.azulEscuro : P.ceuClaro; for (const [x, w] of JAN) { ctx.beginPath(); ctx.roundRect(x + 18, TOPO + 20, w - 36, 190, 24); ctx.fill(); } ctx.fillRect(900, TOPO + 20, 200, 200);
  for (const [x, w] of JAN) { caixa(ctx, x - 6, 1000, w * 0.62, 220, 36, P.tomate); caixa(ctx, x + 12, 930, w * 0.42, 110, 30, P.tomate); }
  ctx.restore();
  // motorista de boné, de perfil
  ctx.save(); ctx.beginPath(); janelas(ctx); ctx.clip(); const b = Math.sin(t * 3) * 2;
  caixa(ctx, 872, 1080 + b, 110, 200, 44, P.azul); elipse(ctx, 926, 1012 + b, 48, 54, P.madeiraClara); elipse(ctx, 974, 1020 + b, 12, 10, P.madeiraClara); elipse(ctx, 902, 1018 + b, 10, 14, P.madeira);
  ctx.fillStyle = P.marinho; ctx.beginPath(); ctx.moveTo(876, 1000 + b); ctx.quadraticCurveTo(880, 944 + b, 930, 946 + b); ctx.quadraticCurveTo(972, 950 + b, 976, 992 + b); ctx.lineTo(1004, 1000 + b); ctx.lineTo(1000, 1010 + b); ctx.closePath(); ctx.fill(); elipse(ctx, 950, 1010 + b, 6, 8, P.tinta);
  traco(ctx, [[1016, 1156], [984, 1092]], 12, P.tinta); traco(ctx, [[916, 1130 + b], [986, 1112]], 24, P.azul); elipse(ctx, 990, 1108, 16, 16, P.madeiraClara); ctx.restore();
}

export function frente(ctx, t, o = {}) {
  const v = o.velocidade ?? 300, giro = (t * v * 1.25) / 92;
  caixa(ctx, 34, 1424, 1012, 82, 26, P.calcadaEscura); caixa(ctx, 60, 1424, 960, 40, 10, P.tinta);   // assoalho e sombra, que escondem os pés de quem está dentro
  ctx.save(); ctx.beginPath(); contorno(ctx); janelas(ctx); ctx.clip("evenodd");
  ctx.fillStyle = P.branco; ctx.fillRect(-20, 700, 1120, 500); ctx.fillStyle = P.amarelo; ctx.fillRect(-20, 1188, 1120, 300); ctx.fillStyle = "rgba(14,40,65,.1)"; ctx.fillRect(-20, 1378, 1120, 80); ctx.fillStyle = "rgba(14,40,65,.07)"; ctx.fillRect(-20, 740, 1120, 26);
  for (let i = 0; i < 46; i++) for (let l = 0; l < 2; l++) { ctx.fillStyle = (i + l) % 2 ? P.tinta : P.creme; ctx.fillRect(-10 + i * 24, 1176 + l * 22, 24, 22); }
  ctx.restore();
  ctx.save(); ctx.beginPath(); janelas(ctx); ctx.strokeStyle = P.metalEscuro; ctx.lineWidth = 12; ctx.stroke(); ctx.restore();
  // brilho no vidro, porta, maçaneta, farol e letreiro do teto
  ctx.save(); ctx.globalAlpha = 0.16; ctx.beginPath(); janelas(ctx); ctx.clip(); for (const [x] of JAN) poli(ctx, [[x + 190, 800], [x + 236, 800], [x + 120, 1160], [x + 74, 1160]], P.branco); ctx.restore();
  traco(ctx, [[606, 1230], [606, 1400], [884, 1400], [884, 1230]], 5, "rgba(14,40,65,.28)"); caixa(ctx, 636, 1256, 70, 18, 9, P.tinta);
  texto(ctx, "VAI JUNTO", 450, 1290, { tam: 52, cor: P.marinho, fonte: FONTE.titulo });
  elipse(ctx, 1058, 1262, 20, 34, P.recheio); caixa(ctx, 0, 1256, 18, 70, 8, P.vermelho); caixa(ctx, 1010, 1372, 78, 34, 14, P.metal); caixa(ctx, -8, 1372, 70, 34, 14, P.metal);
  caixa(ctx, 350, 674, 220, 72, 18, P.amarelo); caixa(ctx, 330, 734, 260, 16, 8, P.tinta); texto(ctx, "TÁXI", 460, 713, { tam: 50, cor: P.marinho, fonte: FONTE.titulo });
  for (const x of [226, 866]) { ctx.save(); ctx.beginPath(); ctx.arc(x, 1428, 114, Math.PI, TAU); ctx.fillStyle = P.tinta; ctx.fill(); ctx.restore(); elipse(ctx, x, 1428, 92, 92, P.tinta); elipse(ctx, x, 1428, 50, 50, P.metal); ctx.save(); ctx.translate(x, 1428); ctx.rotate(giro); for (let k = 0; k < 3; k++) { ctx.rotate(TAU / 6); caixa(ctx, -6, -46, 12, 92, 5, P.metalEscuro); } ctx.restore(); elipse(ctx, x, 1428, 15, 15, P.tinta); }
  if (v > 0) for (let i = 0; i < 4; i++) { const f = (t * 2.2 + i / 4) % 1, y = 1250 + i * 46; ctx.save(); ctx.globalAlpha = 0.6 * (1 - f); traco(ctx, [[-20 - f * 90, y], [-90 - f * 130, y]], 10, P.branco); ctx.restore(); }
}
