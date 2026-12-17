// Área de serviço: cobogó com o céu atrás, varal de teto, tanque, prateleira e a torre lavadora + secadora. Chão das pessoas: y ≈ 1500.
// opcoes: { lava: false, seca: false (máquinas paradas; padrão é girando), maquinas: false, entardecer: true }
import { P } from "../paleta.mjs";
import { elipse, caixa, traco, texto, vertical, FONTE } from "../desenho.mjs";
import { TAU, hash } from "../../util.mjs";
import { pecaDe, COR_DA_ROUPA } from "../objetos/roupa.mjs";

// Tambor visto de frente: água e espuma na lavadora, calor na secadora; as peças giram quando ligada.
export function tamborDe(ctx, x, y, r, modo, t, ligada = true) {
  const a = ligada ? t * (modo === "lava" ? 3.4 : 4.6) : 0.5;
  elipse(ctx, x, y, r * 1.24, r * 1.24, P.metalEscuro); elipse(ctx, x, y, r * 1.13, r * 1.13, P.branco); elipse(ctx, x, y, r, r, P.tinta);
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r * 0.96, 0, TAU); ctx.clip();
  ctx.fillStyle = modo === "lava" ? P.azulEscuro : P.feijao; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  if (modo === "seca" && ligada) { ctx.globalAlpha = 0.5 + 0.12 * Math.sin(t * 5); elipse(ctx, x, y + r * 0.5, r * 1.05, r * 0.8, P.laranja); ctx.globalAlpha = 1; }
  const cores = modo === "lava" ? [["uniforme", P.roxo], ["camisetas", P.alface], ["toalhas", P.recheio]] : [["toalhas", P.laranja], ["camisetas", P.verde], ["toalhas", P.rosa]];
  cores.forEach(([tipo, cor], i) => {
    const b = a + (i * TAU) / 3, px = ligada ? x + Math.cos(b) * r * 0.45 : x + (i - 1) * r * 0.5, py = ligada ? y + Math.sin(b) * r * 0.45 : y + r * 0.55;
    pecaDe(ctx, tipo, px, py, r / 115, b * 1.3, cor);
  });
  if (modo === "lava") {
    ctx.globalAlpha = 0.5; ctx.fillStyle = P.ceu; ctx.beginPath(); ctx.moveTo(x - r, y + r);
    for (let k = 0; k <= 12; k++) ctx.lineTo(x - r + (k * r) / 6, y + r * 0.15 + Math.sin(k * 0.9 + (ligada ? t * 6 : 0)) * r * 0.07); ctx.lineTo(x + r, y + r); ctx.fill(); ctx.globalAlpha = 1;
    for (let i = 0; i < 7; i++) elipse(ctx, x - r * 0.8 + i * r * 0.27, y + r * 0.13 + Math.sin(t * 5 + i) * r * 0.05, r * (0.07 + hash(i, 4) * 0.07), r * (0.07 + hash(i, 4) * 0.07), P.branco);
  }
  ctx.globalAlpha = 0.28; traco(ctx, [[x - r * 0.62, y - r * 0.25], [x - r * 0.2, y - r * 0.68]], r * 0.13, P.branco); ctx.restore();
}

function maquina(ctx, x, y, w, h, modo, t, ligada) {
  const tr = ligada ? Math.sin(t * 38) * 1.6 : 0; ctx.save(); ctx.translate(tr, 0);
  caixa(ctx, x - 8, y - 4, w + 16, h + 12, 34, P.metalEscuro); caixa(ctx, x, y, w, h, 28, P.branco); caixa(ctx, x, y + h - 34, w, 34, [0, 0, 28, 28], P.metal);
  caixa(ctx, x + 20, y + 18, w - 40, 78, 20, modo === "lava" ? P.azul : P.laranja);
  texto(ctx, modo === "lava" ? "LAVA" : "SECA", x + 44, y + 59, { tam: 48, cor: P.branco, fonte: FONTE.titulo, alinha: "left" });
  elipse(ctx, x + w - 66, y + 57, 26, 26, P.branco); const g = ligada ? t * 1.5 : -0.8; traco(ctx, [[x + w - 66, y + 57], [x + w - 66 + Math.cos(g) * 17, y + 57 + Math.sin(g) * 17]], 8, P.tinta);
  elipse(ctx, x + w - 118, y + 57, 10, 10, ligada ? P.sol : P.metalEscuro);
  tamborDe(ctx, x + w / 2, y + 102 + (h - 136) / 2, (h - 164) / 2 / 1.2, modo, t, ligada);
  ctx.restore();
}

export function desenhar(ctx, t, o = {}) {
  ctx.fillStyle = P.creme; ctx.fillRect(-300, -300, 1680, 1200);
  // cobogó: grade de tijolo vazado com o céu e o sol atrás
  const X = -80, Y = 520, L = 118;
  ctx.fillStyle = vertical(ctx, Y, Y + 480, o.entardecer ? P.ceuTarde : P.ceu, o.entardecer ? P.ceuTardeClaro : P.ceuClaro); ctx.fillRect(X, Y, L * 6, L * 4);
  elipse(ctx, 470, 640, 60, 60, P.sol); elipse(ctx, 90, 1010, 280, 120, P.morroLonge); elipse(ctx, 460, 1030, 300, 110, P.morro);
  const n = ((t * 14) % 900) - 200; for (const [a, b, r] of [[0, 0, 34], [40, -18, 42], [86, 0, 34]]) elipse(ctx, n + a, 760 + b, r, r * 0.8, P.branco);
  for (let l = 0; l < 4; l++) for (let c = 0; c < 6; c++) {
    const x = X + c * L, y = Y + l * L; ctx.fillStyle = P.predio2; ctx.beginPath(); ctx.rect(x, y, L + 0.5, L + 0.5);
    for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) { const px = x + L / 2 + dx * 26, py = y + L / 2 + dy * 26; ctx.moveTo(px + 22, py); ctx.arc(px, py, 22, 0, TAU, true); }
    ctx.fill("evenodd"); ctx.strokeStyle = "rgba(14,40,65,.14)"; ctx.lineWidth = 4; ctx.strokeRect(x, y, L, L);
  }
  ctx.strokeStyle = P.madeiraClara; ctx.lineWidth = 22; ctx.strokeRect(X, Y, L * 6, L * 4);
  // azulejos da meia parede
  ctx.fillStyle = P.ceuClaro; ctx.fillRect(-300, 1000, 1680, 520);
  for (let l = 0; l < 5; l++) for (let c = 0; c < 17; c++) { const x = -300 + c * 100 + (l % 2) * 50, y = 1022 + l * 100; caixa(ctx, x + 4, y + 4, 92, 92, 8, hash(l, c) > 0.8 ? P.ceu : P.branco); }
  caixa(ctx, -300, 994, 1680, 28, 0, P.azul);
  // chão de ladrilho
  ctx.fillStyle = P.areia; ctx.fillRect(-300, 1500, 1680, 900); caixa(ctx, -300, 1484, 1680, 24, 0, P.metalEscuro);
  for (let l = 0; l < 6; l++) for (let c = -1; c < 10; c++) if ((l + c) % 2) { ctx.fillStyle = P.paredeEscura; ctx.beginPath(); const y0 = 1508 + l * 130, k = 1 + l * 0.12, k2 = 1 + (l + 1) * 0.12, q = (v, e) => 540 + (v - 4.5) * 200 * e; ctx.moveTo(q(c, k), y0); ctx.lineTo(q(c + 1, k), y0); ctx.lineTo(q(c + 1, k2), y0 + 130); ctx.lineTo(q(c, k2), y0 + 130); ctx.fill(); }
  // varal de teto, com as peças balançando
  for (const x of [40, 1040]) traco(ctx, [[x, -300], [x, 196]], 8, P.metalEscuro);
  traco(ctx, [[-300, 196], [1380, 196]], 14, P.madeira);
  [[-160, "toalhas", P.rosa], [20, "camisetas", P.tomate], [290, "toalhas", P.ceu], [500, "meia", P.laranja], [590, "meia", P.roxo], [750, "camisetas", P.azul], [960, "toalhas", P.recheio], [1180, "camisetas", P.verde]].forEach(([x, tipo, cor], i) => {
    const g = Math.sin(t * 1.6 + i * 1.3) * 0.06; ctx.save(); ctx.translate(x, 198); ctx.rotate(g); pecaDe(ctx, tipo, 0, tipo === "meia" ? 46 : 88, tipo === "meia" ? 1 : 1.5, 0, cor);
    for (const l of tipo === "meia" ? [0] : [-42, 42]) caixa(ctx, l - 6, -14, 12, 40, 5, P.madeiraEscura); ctx.restore();
  });
  // tanque e torneira pingando
  caixa(ctx, -60, 1150, 360, 60, 18, P.metal); caixa(ctx, -40, 1200, 320, 300, [0, 0, 40, 40], P.metal); ctx.save(); ctx.globalAlpha = 0.5; for (let i = 0; i < 5; i++) caixa(ctx, 0, 1240 + i * 44, 230, 12, 6, P.metalEscuro); ctx.restore();
  traco(ctx, [[110, 1010], [110, 1070], [160, 1070], [160, 1096]], 18, P.metalEscuro); caixa(ctx, 84, 1040, 52, 16, 8, P.vermelho);
  const g = (t * 0.9) % 1; elipse(ctx, 160, 1104 + g * g * 50, 6, 9, P.azul);
  if (o.maquinas !== false) {
    maquina(ctx, 676, 560, 380, 440, "seca", t, o.seca !== false); maquina(ctx, 676, 1012, 380, 470, "lava", t, o.lava !== false);
    // sabão e amaciante em cima da torre
    caixa(ctx, 706, 430, 120, 128, 12, P.vermelho); caixa(ctx, 718, 460, 96, 48, 8, P.branco); texto(ctx, "SABÃO", 766, 486, { tam: 26, cor: P.vermelho, fonte: FONTE.titulo });
    caixa(ctx, 900, 452, 84, 106, 22, P.rosa); caixa(ctx, 922, 424, 40, 34, 8, P.azul);
  }
}
