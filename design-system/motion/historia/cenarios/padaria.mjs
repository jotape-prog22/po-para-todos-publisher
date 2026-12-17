// Padaria do Zé: parede quente, janela, prateleiras de pães, azulejo e luminárias. Chão das pessoas: y = 1560.
// Opções: { noite, sonhos: N (na vitrine), acabou (plaquinha na vitrine), dia: 4 (folhinha na parede),
//   sonhos: { de: N, marcos: [tempos] } (um a menos a cada marco), balcao: false (sem balcão: quem desenha é o objeto "fila") }
// O balcão (frente) começa em x = 440: quem fica em x ≤ 260 aparece inteiro, do lado do freguês; quem fica em x ≈ 790, atrás dele.
import { P } from "../paleta.mjs";
import { elipse, caixa, traco, poli, vertical, texto, entra, FONTE } from "../desenho.mjs";
import { hash, TAU } from "../../util.mjs";
import { desenharSonho } from "../personagem.mjs";

const alfa = (ctx, a, fn) => { ctx.save(); ctx.globalAlpha *= a; fn(); ctx.restore(); };

function janela(ctx, t, noite) {
  caixa(ctx, 12, 496, 424, 520, 22, P.madeiraEscura);
  ctx.save(); ctx.beginPath(); ctx.roundRect(36, 520, 376, 472, 10); ctx.clip();
  ctx.fillStyle = vertical(ctx, 520, 992, noite ? P.marinho : P.ceu, noite ? P.azulEscuro : P.ceuClaro); ctx.fillRect(36, 520, 376, 472);
  if (noite) {
    ctx.fillStyle = P.faixa; ctx.beginPath(); ctx.arc(330, 606, 46, -0.9, 1.9, true); ctx.quadraticCurveTo(322, 604, 358.6, 570); ctx.fill();
    for (let i = 0; i < 14; i++) alfa(ctx, 0.5 + 0.5 * Math.sin(t * 2 + i * 1.7), () => elipse(ctx, 50 + hash(i, 2) * 350, 530 + hash(i, 7) * 230, 4, 4, P.branco));
  } else {
    elipse(ctx, 330, 606, 46, 46, P.sol); alfa(ctx, 0.25, () => elipse(ctx, 330, 606, 70 + Math.sin(t) * 4, 70 + Math.sin(t) * 4, P.sol));
    const x = ((t * 8 + 120) % 520) - 60; for (const [a, b, r] of [[0, 0, 26], [32, -12, 34], [68, 0, 26]]) elipse(ctx, x + a, 670 + b, r, r, P.branco);
  }
  const cores = noite ? [P.azulEscuro, P.tinta, P.azulEscuro] : [P.predio, P.predio3, P.predio2];
  for (let i = 0; i < 4; i++) {
    const h = 170 + hash(i, 5) * 130, px = 30 + i * 100; caixa(ctx, px, 1000 - h, 92, h, 8, cores[i % 3]);
    for (let a = 0; a < 2; a++) for (let l = 0; l < 4; l++) if (!noite || hash(i * 9 + a, l) > 0.35) caixa(ctx, px + 16 + a * 36, 1018 - h + l * 50, 22, 28, 4, noite ? P.sol : P.janela);
  }
  ctx.restore();
  caixa(ctx, 216, 520, 16, 472, 0, P.madeiraEscura); caixa(ctx, 36, 742, 376, 16, 0, P.madeiraEscura); caixa(ctx, -8, 996, 464, 32, 10, P.madeira);
}

function pao(ctx, tipo, x, y) {
  const risco = (pts) => traco(ctx, pts, 7, P.recheio);
  if (tipo === 0) { elipse(ctx, x, y - 34, 64, 40, P.massaEscura); elipse(ctx, x, y - 40, 60, 34, P.massa); for (const k of [-26, 0, 26]) risco([[x + k - 8, y - 56], [x + k + 8, y - 34]]); }
  if (tipo === 1) { for (const k of [-44, 0, 44]) { elipse(ctx, x + k, y - 24, 32, 24, P.massaEscura); elipse(ctx, x + k, y - 27, 29, 20, P.massa); risco([[x + k - 12, y - 32], [x + k + 12, y - 32]]); } elipse(ctx, x - 22, y - 60, 31, 22, P.massa); elipse(ctx, x + 22, y - 60, 31, 22, P.massa); risco([[x - 34, y - 64], [x - 10, y - 64]]); risco([[x + 10, y - 64], [x + 34, y - 64]]); }
  if (tipo === 2) { for (const [k, g] of [[-34, -0.16], [0, 0.03], [34, 0.18]]) { ctx.save(); ctx.translate(x + k, y - 40); ctx.rotate(g); caixa(ctx, -15, -100, 30, 120, 15, P.massa); for (const j of [-76, -50, -24]) traco(ctx, [[-7, j], [7, j + 10]], 5, P.recheio); ctx.restore(); } caixa(ctx, x - 62, y - 66, 124, 66, 12, P.madeira); for (const j of [-48, -28]) caixa(ctx, x - 62, y + j, 124, 7, 0, P.madeiraEscura); }
  if (tipo === 3) { caixa(ctx, x - 62, y - 58, 124, 50, 10, P.massaEscura); caixa(ctx, x - 62, y - 74, 124, 30, 14, P.creme); for (const k of [-40, 0, 40]) elipse(ctx, x + k, y - 78, 10, 10, P.vermelho); caixa(ctx, x - 74, y - 10, 148, 10, 5, P.metal); }
}

function luminaria(ctx, x, y, noite, t) {
  traco(ctx, [[x, -300], [x, y - 60]], 7, P.tinta);
  alfa(ctx, noite ? 0.2 : 0.1, () => poli(ctx, [[x - 60, y], [x + 60, y], [x + 250, y + 760], [x - 250, y + 760]], P.sol));
  alfa(ctx, (noite ? 0.34 : 0.18) + Math.sin(t * 2 + x) * 0.02, () => elipse(ctx, x, y + 8, 104, 104, P.sol));
  elipse(ctx, x, y + 6, 32, 28, P.janela);
  ctx.fillStyle = P.verde; ctx.beginPath(); ctx.moveTo(x - 84, y + 6); ctx.quadraticCurveTo(x - 70, y - 76, x, y - 78); ctx.quadraticCurveTo(x + 70, y - 76, x + 84, y + 6); ctx.closePath(); ctx.fill();
}

export function desenhar(ctx, t, { noite = false, dia = null } = {}, lt = 0) {
  ctx.fillStyle = vertical(ctx, 0, 1100, P.parede, P.paredeEscura); ctx.fillRect(-300, -300, 1680, 1640);
  alfa(ctx, 0.4, () => { for (let x = -300; x < 1380; x += 120) caixa(ctx, x, -300, 60, 1400, 0, P.paredeEscura); });
  // azulejo e rodapé
  ctx.fillStyle = P.azulejo; ctx.fillRect(-300, 1084, 1680, 256);
  for (let x = -300; x < 1380; x += 84) caixa(ctx, x, 1084, 5, 256, 0, P.azulejoLinha);
  for (let y = 1168; y < 1340; y += 84) caixa(ctx, -300, y, 1680, 5, 0, P.azulejoLinha);
  for (let i = 0; i < 20; i++) if (i % 2) elipse(ctx, -300 + i * 84 + 44, 1211, 18, 18, P.verdeSuave);
  caixa(ctx, -300, 1066, 1680, 26, 0, P.madeira); caixa(ctx, -300, 1320, 1680, 26, 0, P.madeiraEscura);
  // piso xadrez em perspectiva
  const ys = [1346, 1384, 1434, 1500, 1588, 1706, 1866, 2080, 2320], px = (k, y) => 540 + k * 168 * ((y - 1040) / 520);
  for (let l = 0; l < ys.length - 1; l++) for (let k = -14; k < 14; k++) poli(ctx, [[px(k, ys[l]), ys[l]], [px(k + 1, ys[l]) + 1, ys[l]], [px(k + 1, ys[l + 1]) + 1, ys[l + 1] + 1], [px(k, ys[l + 1]), ys[l + 1] + 1]], (k + l) % 2 ? P.areia : P.madeiraClara);
  janela(ctx, t, noite);
  // prateleiras
  caixa(ctx, 560, 560, 900, 506, 16, P.madeira); caixa(ctx, 582, 582, 900, 470, 8, P.madeiraEscura);
  [[728, [2, 1, 0, 3, 1]], [892, [0, 3, 1, 2, 0]], [1052, [1, 0, 2, 0, 3]]].forEach(([y, l]) => { l.forEach((tipo, i) => pao(ctx, tipo, 662 + i * 158, y)); caixa(ctx, 560, y, 900, 20, 4, P.madeiraClara); });
  // relógio: 20h à noite, 10h de dia
  elipse(ctx, 498, 640, 54, 54, P.madeiraEscura); elipse(ctx, 498, 640, 44, 44, P.branco);
  const h = ((noite ? 8 : 10) / 12) * TAU, m = (t * 0.12) % TAU;
  traco(ctx, [[498, 640], [498 + Math.sin(h + m / 12) * 22, 640 - Math.cos(h + m / 12) * 22]], 8, P.tinta); traco(ctx, [[498, 640], [498 + Math.sin(m) * 33, 640 - Math.cos(m) * 33]], 5, P.vermelho);
  if (dia != null) { const b = Math.sin(t * 1.6) * 0.02; ctx.save(); ctx.translate(498, 740); ctx.rotate(b); caixa(ctx, -52, 0, 104, 126, 10, P.branco); caixa(ctx, -52, 0, 104, 36, 10, P.vermelho); texto(ctx, "DIA", 0, 19, { tam: 24, cor: P.branco }); texto(ctx, String(dia), 0, 84, { tam: 70, cor: P.tinta, fonte: FONTE.titulo }); ctx.restore(); }
  // placa pendurada
  for (const x of [380, 820]) traco(ctx, [[x, -300], [x, 220]], 6, P.tinta);
  caixa(ctx, 270, 196, 660, 124, 26, P.madeiraEscura); caixa(ctx, 284, 210, 632, 96, 18, P.verde);
  texto(ctx, "PADARIA DO ZÉ", 600, 261, { tam: 62, cor: P.branco, fonte: FONTE.titulo, max: 580 });
  if (noite) alfa(ctx, 0.25, () => caixa(ctx, -300, -300, 1680, 2620, 0, P.marinho));
  luminaria(ctx, 214, 486, noite, t); luminaria(ctx, 1000, 400, noite, t);
}

export function frente(ctx, t, { noite = false, sonhos = 6, acabou = false, balcao = true } = {}, lt = 0) {
  if (!balcao) return;
  if (typeof sonhos === "object") sonhos = sonhos.de - (sonhos.marcos ?? []).filter((x) => lt >= x).length;
  alfa(ctx, 0.18, () => caixa(ctx, 420, 1690, 1000, 40, 20, P.marinho));
  // base de ripas
  caixa(ctx, 448, 1400, 960, 310, 0, P.madeira);
  for (let x = 460; x < 1400; x += 92) caixa(ctx, x, 1428, 80, 244, 10, P.madeiraClara);
  caixa(ctx, 440, 1398, 970, 24, 6, P.madeiraEscura); caixa(ctx, 440, 1686, 970, 28, 6, P.madeiraEscura);
  // vitrine: fundo, bandeja, sonhos e vidro
  caixa(ctx, 448, 1210, 960, 190, 0, P.creme); alfa(ctx, 0.5, () => caixa(ctx, 448, 1226, 960, 60, 0, P.recheio));
  caixa(ctx, 472, 1372, 620, 16, 8, P.metalEscuro); caixa(ctx, 480, 1364, 604, 12, 6, P.metal);
  for (let i = 0; i < sonhos; i++) desenharSonho(ctx, 532 + i * 99, 1328, 1.02);
  if (!sonhos) for (let i = 0; i < 16; i++) elipse(ctx, 520 + hash(i, 3) * 520, 1358 + hash(i, 8) * 6, 5, 4, P.massaEscura);
  for (let i = 0; i < 3; i++) pao(ctx, i % 2 ? 0 : 1, 1180 + i * 150, 1376);
  alfa(ctx, 0.35, () => caixa(ctx, 448, 1226, 960, 172, 0, P.vidro));
  alfa(ctx, 0.4, () => { for (const x of [500, 560, 900]) poli(ctx, [[x + 60, 1228], [x + (x === 560 ? 78 : 100), 1228], [x + (x === 560 ? 8 : 30), 1398], [x - 10, 1398]], P.branco); });
  caixa(ctx, 442, 1222, 14, 180, 4, P.metalEscuro); caixa(ctx, 426, 1188, 990, 40, 12, P.madeiraEscura); caixa(ctx, 426, 1182, 990, 22, 11, P.madeira);
  if (acabou) { const k = entra(lt, typeof acabou === "object" ? acabou.t : 0); if (k > 0) { ctx.save(); ctx.translate(778, 1290); ctx.rotate(-0.04); ctx.scale(k, k); caixa(ctx, -190, -56, 380, 112, 20, P.vermelho); caixa(ctx, -180, -46, 360, 92, 14, P.branco); texto(ctx, "ACABOU", 0, 4, { tam: 68, cor: P.vermelho, fonte: FONTE.titulo }); ctx.restore(); } }
  // boleira sobre o balcão
  caixa(ctx, 956, 1166, 168, 16, 8, P.metal); caixa(ctx, 978, 1098, 124, 70, 12, P.feijao); caixa(ctx, 978, 1092, 124, 30, 14, P.rosa); for (const x of [1000, 1040, 1080]) elipse(ctx, x, 1088, 10, 10, P.vermelho);
  alfa(ctx, 0.75, () => { ctx.fillStyle = P.vidro; ctx.beginPath(); ctx.moveTo(962, 1166); ctx.bezierCurveTo(956, 1000, 1124, 1000, 1118, 1166); ctx.closePath(); ctx.fill(); }); elipse(ctx, 1040, 1036, 13, 13, P.metalEscuro);
  if (noite) alfa(ctx, 0.14, () => caixa(ctx, 426, 1400, 990, 314, 0, P.marinho));
}
