// Monte de roupa suja. { x, y (chão), monte: "uniforme" | "camisetas" | "toalhas" | "mista", escala, cesto: true, nome: "UNIFORME", pecas: 16,
//   percurso: [{ em, x, dur, alto }] (troca de lugar pulando), segue: { …entrada do elenco, com as mesmas acoes } (monte nos braços de alguém), em, ate }
import { P } from "../paleta.mjs";
import { caixa, elipse, traco, texto, entra, some, FONTE } from "../desenho.mjs";
import { ELENCO } from "../elenco.mjs";
import { estadoDe } from "../personagem.mjs";
import { hash, prog, ease, lerp, TAU } from "../../util.mjs";

export const COR_DA_ROUPA = { uniforme: "roxo", camisetas: "verde", toalhas: "laranja" };
const TONS = { uniforme: [P.roxo, P.roxo, P.roxo], camisetas: [P.verde, P.alface, P.verdeSuave, P.branco], toalhas: [P.laranja, P.recheio, P.laranja] };

// Uma peça, centrada em (x, y), com ~120 px de largura na escala 1.
export function pecaDe(ctx, tipo, x, y, e = 1, giro = 0, cor = P[COR_DA_ROUPA[tipo]]) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(giro); ctx.scale(e, e); ctx.lineJoin = "round"; ctx.lineCap = "round";
  const contorno = () => { ctx.strokeStyle = "rgba(14,40,65,.22)"; ctx.lineWidth = 5; ctx.stroke(); };
  if (tipo === "toalhas") {
    ctx.beginPath(); ctx.roundRect(-46, -56, 92, 112, 10); ctx.fillStyle = cor; ctx.fill(); contorno();
    const faixa = cor === P.branco || cor === P.recheio ? P.laranja : P.creme; for (const [yy, h] of [[22, 12], [40, 6], [-40, 6]]) { ctx.fillStyle = faixa; ctx.fillRect(-44, yy, 88, h); }
    for (let k = 0; k < 8; k++) traco(ctx, [[-38 + k * 11, 58], [-38 + k * 11, 66]], 4, faixa);
  } else if (tipo === "meia") {
    ctx.beginPath(); ctx.moveTo(-16, -44); ctx.lineTo(16, -44); ctx.lineTo(16, 10); ctx.quadraticCurveTo(50, 16, 46, 36); ctx.quadraticCurveTo(42, 48, 18, 46); ctx.lineTo(-2, 44); ctx.quadraticCurveTo(-18, 38, -16, 14); ctx.closePath(); ctx.fillStyle = cor; ctx.fill(); contorno();
    ctx.fillStyle = P.creme; ctx.fillRect(-15, -36, 30, 9); elipse(ctx, 38, 33, 9, 11, P.creme);
  } else {
    ctx.beginPath(); ctx.moveTo(-22, -54); ctx.lineTo(-62, -36); ctx.lineTo(-74, 2); ctx.lineTo(-44, 10); ctx.lineTo(-42, 56); ctx.lineTo(42, 56); ctx.lineTo(44, 10); ctx.lineTo(74, 2); ctx.lineTo(62, -36); ctx.lineTo(22, -54); ctx.quadraticCurveTo(0, -34, -22, -54); ctx.closePath();
    ctx.fillStyle = cor; ctx.fill(); contorno();
    if (tipo === "uniforme") { ctx.strokeStyle = P.amarelo; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-22, -53); ctx.quadraticCurveTo(0, -32, 22, -53); ctx.stroke(); traco(ctx, [[-69, -8], [-46, -1]], 7, P.amarelo); traco(ctx, [[69, -8], [46, -1]], 7, P.amarelo); texto(ctx, "10", 0, 14, { tam: 46, cor: P.amarelo, fonte: FONTE.titulo }); }
    else { ctx.fillStyle = "rgba(14,40,65,.16)"; ctx.fillRect(8, -16, 24, 26); }
  }
  ctx.restore();
}

const sorteia = (monte, i) => {
  if (monte !== "mista") { const c = TONS[monte]; return [monte, c[Math.floor(hash(i, 7) * c.length)]]; }
  const tipo = ["camisetas", "toalhas", "meia", "uniforme", "camisetas"][i % 5], cores = [P.tomate, P.ceu, P.recheio, P.azul, P.rosa, P.laranja, P.branco, P.alface];
  return [tipo, tipo === "uniforme" ? P.roxo : cores[Math.floor(hash(i, 7) * cores.length)]];
};
// Monte arredondado: de baixo para cima, cada vez mais estreito. Origem na base, no meio.
export function monteDe(ctx, x, y, monte, { pecas = 16, larg = 130, alto = 250, e = 1, t = 0 } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(e, e);
  for (let i = 0; i < pecas; i++) {
    const f = pecas > 1 ? i / (pecas - 1) : 0, l = larg * Math.sqrt(1 - f * 0.9), px = (((i * 0.618) % 1) * 2 - 1) * l, py = -20 - f * alto, g = px / 190 + (hash(i, 3) - 0.5) * 1.3 + Math.sin(t * 2 + i) * 0.01;
    const [tipo, cor] = sorteia(monte, i); pecaDe(ctx, tipo, px, py, 1.12, g, cor);
  }
  ctx.restore();
}

export function desenhar(ctx, o, lt, t) {
  let x = o.x ?? 540, y = o.y ?? 1560, pulo = 0; const e = o.escala ?? 1, k = entra(lt, o.t ?? -1) * some(lt, o.ate);
  if (k <= 0) return;
  for (const p of o.percurso ?? []) { const q = prog(lt, p.t, p.t + (p.dur ?? 0.55), ease.inOutCubic); x = lerp(x, p.x, q); pulo += Math.sin(Math.PI * q) * (p.alto ?? 150); }
  if (o.segue) {   // nos braços: acompanha as mãos da pessoa, com um balanço de quem vem carregado
    const s = estadoDe(o.segue, lt), v = ELENCO[o.segue.quem], b = s.andando ? Math.abs(Math.sin(lt * 15)) * 16 : Math.sin(t * 2.4) * 3;
    x = s.x + (s.e[0] + s.d[0]) / 2 + s.olha * 20; y = s.y + ((s.e[1] + s.d[1]) / 2) * v.altura * s.escala + 60 - b;
    monteDe(ctx, x, y, o.monte ?? "mista", { pecas: o.pecas ?? 22, larg: o.larg ?? 150, alto: o.alto ?? 190, e: e * k, t });
    for (const l of [-1, 1]) elipse(ctx, x + l * 104 * s.escala, y - 24, 30 * s.escala, 27 * s.escala, v.pele);
    return;
  }
  y -= pulo; ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  if (!pulo || pulo < 4) elipse(ctx, 0, 4, 170 * e, 18, P.sombra);
  monteDe(ctx, 0, o.cesto === false ? 0 : -130 * e, o.monte, { pecas: o.pecas ?? 16, alto: o.alto ?? 180, e, t });
  if (o.cesto !== false) {
    ctx.scale(e, e); const cor = P[COR_DA_ROUPA[o.monte]] ?? P.azul;
    ctx.fillStyle = P.branco; ctx.beginPath(); ctx.moveTo(-168, -190); ctx.lineTo(168, -190); ctx.lineTo(140, -14); ctx.quadraticCurveTo(138, 0, 122, 0); ctx.lineTo(-122, 0); ctx.quadraticCurveTo(-138, 0, -140, -14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(14,40,65,.14)"; for (let l = 0; l < 3; l++) for (let c = 0; c < 7; c++) { ctx.beginPath(); ctx.roundRect(-128 + c * 38 + l * 2, -84 + l * 26, 22, 14, 7); ctx.fill(); }
    caixa(ctx, -180, -206, 360, 34, 17, P.metal);
    if (o.nome) { caixa(ctx, -134, -164, 268, 66, 18, cor); texto(ctx, o.nome, 0, -130, { tam: 40, cor: P.branco, fonte: FONTE.titulo, max: 240 }); }
  }
  ctx.restore();
}
