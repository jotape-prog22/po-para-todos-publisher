// A ceia da Dona Cida, para a Colinha do caminho crítico. { modo: "peru" | "lista" | "depende" | "soma" | "relogio", x, y, escala }
// Os tempos (minutos) ficam aqui, num lugar só: os quatro desenhos contam a mesma história.
import { P } from "../paleta.mjs";
import { caixa, elipse, poli, texto, traco, FONTE } from "../desenho.mjs";
import { hash } from "../../util.mjs";
import { vapor } from "./panela.mjs";

export const PERU = [["temperar", 30, "laranja"], ["assar", 180, "madeiraEscura"], ["descansar", 20, "massaEscura"]];
export const RESTO = [["arroz", 30, "creme"], ["farofa", 25, "massa"], ["salada", 20, "alface"]];
export const TOTAL = PERU.reduce((s, p) => s + p[1], 0);
const CEIA = 21 * 60, hora = (m) => `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, "0") : ""}`;

export function peruDe(ctx, x, y, e = 1, t = null, cru = false) {
  const [cF, cM, cL, cB] = cru ? [P.rosa, P.areia, P.creme, P.branco] : [P.madeiraEscura, P.massaEscura, P.massa, P.recheio];
  ctx.save(); ctx.translate(x, y); ctx.scale(e, e);
  elipse(ctx, 0, 6, 250, 22, P.sombra); elipse(ctx, 0, -8, 250, 34, P.metalEscuro); elipse(ctx, 0, -16, 238, 28, P.metal);
  for (let i = 0; i < 12; i++) { const a = -208 + i * 38; elipse(ctx, a, -24 - hash(i, 2) * 8, 34, 17, i % 2 ? P.alface : P.morro, (hash(i, 4) - 0.5) * 0.8); }
  for (const a of [-178, -120, 128, 186]) { elipse(ctx, a, -38, 19, 19, P.tomate); elipse(ctx, a - 6, -45, 5, 5, P.rosa); }
  // corpo, peito, coxas e pontinhas
  elipse(ctx, 0, -98, 178, 92, cF); elipse(ctx, 0, -106, 174, 88, cM); elipse(ctx, -18, -128, 128, 58, cL); ctx.save(); ctx.globalAlpha = 0.55; elipse(ctx, -52, -154, 58, 17, cB, -0.18); ctx.restore();
  for (const l of [-1, 1]) {
    ctx.save(); ctx.translate(l * 112, -78); ctx.rotate(l * -0.5);
    caixa(ctx, l > 0 ? 34 : -134, -15, 100, 26, 13, P.creme); elipse(ctx, l * 130, -13, 16, 14, P.creme); elipse(ctx, l * 130, 8, 16, 14, P.creme);
    elipse(ctx, 0, 0, 84, 52, cF); elipse(ctx, -l * 2, -6, 80, 47, cM); elipse(ctx, -l * 12, -20, 44, 18, cL); ctx.restore();
  }
  for (const [a, b] of [[-20, -70], [30, -88], [60, -120], [-70, -96], [8, -118]]) traco(ctx, [[a, b], [a + 12, b + 6]], 5, P.madeiraEscura);
  if (t != null) vapor(ctx, 0, -210, t, { e: 1.1, forca: 0.9 });
  ctx.restore();
}
function tigela(ctx, x, y, e, tipo) {
  ctx.save(); ctx.translate(x, y); ctx.scale(e, e);
  const c = { arroz: [P.branco, P.creme], farofa: [P.massa, P.recheio], salada: [P.alface, P.morro] }[tipo];
  for (let i = 0; i < 9; i++) elipse(ctx, -34 + (i % 5) * 17 + (i > 4 ? 8 : 0), -8 - (i > 4 ? 15 : 0) - hash(i, 3) * 5, 16, tipo === "salada" ? 10 : 13, c[i % 2], hash(i, 1) * 2);
  if (tipo === "salada") for (const a of [-20, 12]) elipse(ctx, a, -20, 9, 9, P.tomate); if (tipo === "farofa") for (const a of [-22, 4, 24]) elipse(ctx, a, -18, 5, 5, P.tomate);
  ctx.fillStyle = P.azul; ctx.beginPath(); ctx.moveTo(-56, -4); ctx.lineTo(56, -4); ctx.quadraticCurveTo(50, 42, 20, 44); ctx.lineTo(-20, 44); ctx.quadraticCurveTo(-50, 42, -56, -4); ctx.fill(); caixa(ctx, -60, -10, 120, 13, 6, P.azulEscuro);
  ctx.restore();
}
function icone(ctx, nome, x, y, e = 1) {
  if (["arroz", "farofa", "salada"].includes(nome)) return tigela(ctx, x, y, e, nome);
  ctx.save(); ctx.translate(x, y); ctx.scale(e, e);
  if (nome === "temperar") {   // peru cru e o saleiro
    peruDe(ctx, -6, 36, 0.24, null, true);
    ctx.translate(44, -36); ctx.rotate(-2.3); caixa(ctx, -12, -20, 24, 40, 7, P.azul); caixa(ctx, -13, -28, 26, 13, 5, P.metalEscuro); ctx.restore(); ctx.save(); ctx.translate(x, y); ctx.scale(e, e);
    for (const [a, b] of [[16, -24], [6, -14], [24, -10], [-4, -26]]) elipse(ctx, a, b, 3.4, 3.4, P.tinta);
  } else if (nome === "assar") {   // dentro do forno
    caixa(ctx, -62, -48, 124, 96, 14, P.metalEscuro); caixa(ctx, -52, -28, 104, 68, 10, P.feijao); caixa(ctx, -52, 22, 104, 18, 8, P.laranja); peruDe(ctx, 0, 30, 0.18); for (const a of [-40, -22]) elipse(ctx, a, -38, 5, 5, P.branco);
  } else { peruDe(ctx, 0, 40, 0.24); texto(ctx, "z", 36, -22, { tam: 30, cor: P.azul, fonte: FONTE.titulo }); texto(ctx, "z", 56, -40, { tam: 24, cor: P.azul, fonte: FONTE.titulo }); }
  ctx.restore();
}
const tempo = (m) => (m >= 60 ? (m % 60 ? `${Math.floor(m / 60)}h${m % 60}` : `${m / 60} h`) : `${m} min`);

const MODOS = {
  peru(ctx, o, lt, t) { peruDe(ctx, 0, 0, 1, o.vapor === false ? null : t); },
  lista(ctx) {
    const linhas = [...PERU.map((p) => [p[0] === "descansar" ? "deixar descansar" : `${p[0]} o peru`, p[1], p[0]]), ...RESTO.map((p) => [p[0], p[1], p[0]])], alt = 92;
    caixa(ctx, -452, 12, 920, alt * 6 + 40, 30, P.sombra); caixa(ctx, -460, 0, 920, alt * 6 + 40, 30, P.branco); caixa(ctx, -460, 0, 22, alt * 6 + 40, [30, 0, 0, 30], P.vermelho);
    linhas.forEach(([n, m, ic], i) => {
      const y = 66 + i * alt; if (i) traco(ctx, [[-410, y - alt / 2], [430, y - alt / 2]], 4, P.ceuClaro);
      icone(ctx, ic, -366, y, 0.82); texto(ctx, n, -288, y + 2, { tam: 48, cor: P.tinta, alinha: "left" });
      caixa(ctx, 208, y - 34, 216, 68, 20, m > 60 ? P.vermelho : P.azulEscuro); texto(ctx, tempo(m), 316, y + 3, { tam: 44, cor: P.branco, fonte: FONTE.titulo });
    });
  },
  depende(ctx) {
    const bloco = (x, y, w, nome, ic, cor, letra) => { caixa(ctx, x - w / 2 + 5, y - 92, w, 200, 30, P.sombra); caixa(ctx, x - w / 2, y - 100, w, 200, 30, P[cor]); icone(ctx, ic, x, y - 26, 1.16); texto(ctx, nome, x, y + 62, { tam: 42, cor: P[letra], max: w - 24 }); };
    texto(ctx, "um espera o outro", -452, 8, { tam: 44, cor: P.amarelo, alinha: "left" });
    PERU.forEach(([n], i) => { const x = -318 + i * 318; if (i < 2) { traco(ctx, [[x + 130, 150], [x + 178, 150]], 16, P.amarelo); poli(ctx, [[x + 172, 118], [x + 206, 150], [x + 172, 182]], P.amarelo); } });
    PERU.forEach(([n], i) => bloco(-318 + i * 318, 150, 240, n, n, "branco", "tinta"));
    texto(ctx, "não esperam ninguém", -452, 318, { tam: 44, cor: P.ceuClaro, alinha: "left" });
    RESTO.forEach(([n], i) => bloco(-318 + i * 318, 460, 240, n, n, "ceuClaro", "tinta"));
  },
  soma(ctx) {
    const X0 = -456, k = 912 / TOTAL, linha = (nome, partes, y, soma, forte) => {
      if (forte) texto(ctx, nome, X0, y - 50, { tam: 52, cor: P.amarelo, alinha: "left" });
      let x = X0; const alt = forte ? 120 : 88;
      for (const [n, m, cor] of partes) { const w = m * k; caixa(ctx, x, y, w - 5, alt, 16, P[cor]); if (w > 200) texto(ctx, `${n} ${m}`, x + w / 2, y + alt / 2 + 2, { tam: 52, cor: P.branco }); else if (partes.length > 1) texto(ctx, String(m), x + w / 2 - 2, y + alt / 2 + 2, { tam: 44, cor: P.branco, max: w - 16 }); x += w; }
      if (forte) { ctx.strokeStyle = P.amarelo; ctx.lineWidth = 9; ctx.beginPath(); ctx.roundRect(X0 - 8, y - 8, TOTAL * k + 11, alt + 16, 22); ctx.stroke(); }
      if (soma) { icone(ctx, nome, x + 66, y + alt / 2, 0.8); texto(ctx, `${nome} ${soma}`, x + 134, y + alt / 2 + 2, { tam: 48, cor: P.branco, alinha: "left" }); }
    };
    linha("peru", PERU, 70, null, true);
    caixa(ctx, 130, -22, 334, 84, 20, P.amarelo); texto(ctx, `${TOTAL} min`, 297, 18, { tam: 52, cor: P.marinho, fonte: FONTE.titulo });
    RESTO.forEach((p, i) => linha(p[0], [p], 238 + 118 * i, `${p[1]}`));
  },
  relogio(ctx) {
    const X0 = -456, k = 912 / TOTAL, ini = CEIA - TOTAL, px = (m) => X0 + (m - ini) * k, alt = 112;
    for (let m = Math.ceil(ini / 60) * 60; m <= CEIA; m += 60) { traco(ctx, [[px(m), 110], [px(m), 480]], 4, "rgba(255,255,255,.2)"); texto(ctx, hora(m), Math.min(px(m), 420), 520, { tam: 44, cor: P.ceuClaro }); }
    traco(ctx, [[X0, 480], [456, 480]], 8, P.branco);
    caixa(ctx, X0, 8, 268, 84, 22, P.amarelo); texto(ctx, hora(ini), X0 + 134, 53, { tam: 62, cor: P.marinho, fonte: FONTE.titulo }); poli(ctx, [[X0 + 12, 88], [X0 + 62, 88], [X0 + 8, 122]], P.amarelo); texto(ctx, "comece o peru", X0 + 290, 52, { tam: 46, cor: P.amarelo, alinha: "left" });
    let x = X0; for (const [n, m, cor] of PERU) { const w = m * k; caixa(ctx, x, 126, w - 5, alt, 16, P[cor]); if (w > 120) texto(ctx, n, x + w / 2, 126 + alt / 2 + 2, { tam: 46, cor: P.branco }); x += w; }
    ctx.strokeStyle = P.amarelo; ctx.lineWidth = 9; ctx.beginPath(); ctx.roundRect(X0 - 8, 118, TOTAL * k + 11, alt + 16, 22); ctx.stroke();
    // o resto, um de cada vez, dentro da folga
    const folga = RESTO.reduce((s, r) => s + r[1], 0); let m0 = CEIA - folga;
    ctx.setLineDash([16, 14]); ctx.strokeStyle = P.ceuClaro; ctx.lineWidth = 5; ctx.beginPath(); ctx.roundRect(px(ini + 30), 290, px(CEIA) - px(ini + 30), alt + 48, 24); ctx.stroke(); ctx.setLineDash([]);
    texto(ctx, "folga", px(ini + 30) + 36, 372, { tam: 48, cor: P.ceuClaro, alinha: "left" });
    for (const [n, m, cor] of RESTO) { const a = px(m0), w = m * k; caixa(ctx, a, 316, w - 6, alt, 16, P[cor]); ctx.save(); ctx.translate(a + w / 2 - 2, 316 + alt / 2); icone(ctx, n, 0, -6, 0.66); ctx.restore(); m0 += m; }
  },
};
export function desenhar(ctx, o, lt, t) { ctx.save(); ctx.translate(o.x ?? 540, o.y ?? 270); ctx.scale(o.escala ?? 1, o.escala ?? 1); MODOS[o.modo ?? "peru"](ctx, o, lt, t); ctx.restore(); }
