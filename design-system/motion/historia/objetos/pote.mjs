// Pote de vidro da cozinha: { x, y (base; com virado, o centro), escala, nivel: 0..1, conteudo: "cafe" | "acucar" | "sal" | "arroz", rotulo, risco: { em, nivel }, tampa: false,
//   virado: { em } (de boca para baixo, caindo o último grão), maos: "cida" (quem segura), treme: { em }, some_maos: { em }, percurso: [{ em, x, y, dur, virado: false }], em }
import { P } from "../paleta.mjs";
import { caixa, elipse, traco, poli, texto, surge, entra, some, FONTE } from "../desenho.mjs";
import { ELENCO } from "../elenco.mjs";
import { hash, lerp, prog, ease, clamp } from "../../util.mjs";

const CONTEUDO = { cafe: ["feijao", "madeiraEscura"], acucar: ["branco", "metal"], sal: ["branco", "azulejoLinha"], arroz: ["creme", "areia"] };
// Pote com a base em (0, 0): largura w, altura h. O conteúdo vai de 0 (vazio) a 1 (até o pescoço): y = -10 - nivel * (h * 0.84).
export const alturaNoPote = (h, nivel) => -10 - clamp(nivel, 0, 1) * h * 0.84;
export function poteDe(ctx, w, h, { nivel = 1, conteudo = "cafe", rotulo = "CAFÉ", tampa = true, risco = null, kRisco = 1, t = 0 } = {}) {
  const r = Math.min(46, w * 0.18), [c, g] = CONTEUDO[conteudo], yn = alturaNoPote(h, nivel);
  ctx.save(); ctx.globalAlpha *= 0.6; caixa(ctx, -w / 2, -h, w, h, r, P.vidro); ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.roundRect(-w / 2 + 9, -h + 8, w - 18, h - 17, r - 6); ctx.clip();
  if (nivel > 0.004) {
    ctx.fillStyle = P[c]; ctx.beginPath(); ctx.moveTo(-w / 2, 4); ctx.lineTo(-w / 2, yn); ctx.quadraticCurveTo(-w / 4, yn - 7, 0, yn); ctx.quadraticCurveTo(w / 4, yn + 7, w / 2, yn); ctx.lineTo(w / 2, 4); ctx.fill();
    const n = Math.round((w * h) / 2600); for (let i = 0; i < n; i++) { const y = -14 - hash(i, 2) * h * 0.82; if (y > yn + 12) elipse(ctx, (hash(i, 5) - 0.5) * w, y, 4.5, 3.4, P[g]); }
  } else for (let i = 0; i < 9; i++) elipse(ctx, (hash(i, 5) - 0.5) * w * 0.7, -13 - hash(i, 3) * 5, 5, 4, P[g]);
  ctx.restore();
  ctx.save(); ctx.globalAlpha *= 0.55; caixa(ctx, -w / 2 + w * 0.09, -h + h * 0.1, w * 0.055, h * 0.74, w * 0.03, P.branco); caixa(ctx, w / 2 - w * 0.12, -h + h * 0.1, w * 0.03, h * 0.4, w * 0.015, P.branco); ctx.restore();
  ctx.strokeStyle = P.metal; ctx.lineWidth = Math.max(6, w * 0.026); ctx.beginPath(); ctx.roundRect(-w / 2, -h, w, h, r); ctx.stroke();
  if (tampa) { caixa(ctx, -w / 2 - w * 0.03, -h - h * 0.1, w * 1.06, h * 0.13, 14, P.vermelho); caixa(ctx, -w / 2 - w * 0.03, -h - h * 0.012, w * 1.06, h * 0.026, 6, P.tomate); elipse(ctx, 0, -h - h * 0.11, w * 0.1, h * 0.035, P.vermelho); }
  else caixa(ctx, -w / 2 - 4, -h - 8, w + 8, 18, 9, P.metal);
  if (rotulo) { const lw = w * 0.74, lh = Math.min(h * 0.26, w * 0.36), ly = -h * 0.36; caixa(ctx, -lw / 2, ly - lh / 2, lw, lh, 12, P.creme); ctx.strokeStyle = P.madeira; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(-lw / 2 + 7, ly - lh / 2 + 7, lw - 14, lh - 14, 8); ctx.stroke(); texto(ctx, rotulo, 0, ly + 2, { tam: lh * 0.56, cor: P.marinho, fonte: FONTE.titulo, max: lw - 34 }); }
  if (risco != null && kRisco > 0) { const y = alturaNoPote(h, risco), x0 = -w / 2 - w * 0.04, x1 = lerp(x0, w / 2 + w * 0.04, kRisco); traco(ctx, [[x0, y + 3], [lerp(x0, x1, 0.35), y - 3], [lerp(x0, x1, 0.7), y + 2], [x1, y - 2]], Math.max(10, w * 0.05), P.vermelho); }
}
export function xicara(ctx, x, y, e = 1, t = 0, cor = P.branco) {
  ctx.save(); ctx.translate(x, y); ctx.scale(e, e); ctx.strokeStyle = cor; ctx.lineWidth = 11; ctx.beginPath(); ctx.arc(46, -34, 20, -1.3, 1.5); ctx.stroke();
  ctx.fillStyle = cor; ctx.beginPath(); ctx.moveTo(-48, -66); ctx.lineTo(48, -66); ctx.quadraticCurveTo(46, 0, 14, 0); ctx.lineTo(-14, 0); ctx.quadraticCurveTo(-46, 0, -48, -66); ctx.fill(); elipse(ctx, 0, -66, 48, 11, P.azulejoLinha); elipse(ctx, 0, -64, 39, 7, P.feijao);
  ctx.globalAlpha *= 0.6; for (const k of [-16, 14]) { const s = Math.sin(t * 3 + k) * 7; ctx.strokeStyle = P.branco; ctx.lineWidth = 8; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(k, -88); ctx.bezierCurveTo(k + 14 + s, -106, k - 14 - s, -122, k + s, -142); ctx.stroke(); } ctx.restore();
}
export function desenhar(ctx, o, lt, t) {
  let x = o.x ?? 540, y = o.y ?? 1256, vira = o.virado ? (o.virado.t == null ? 1 : prog(lt, o.virado.t, o.virado.t + 0.3, (v) => ease.outBack(v, 1.2))) : 0, bate = 0;
  for (const p of o.percurso ?? []) { const k = prog(lt, p.t, p.t + (p.dur ?? 0.35), ease[p.curva ?? "inQuad"]); x = lerp(x, p.x ?? x, k); y = lerp(y, p.y ?? y, k); if (p.virado === false) vira = lerp(vira, 0, k); bate = k >= 1 ? Math.max(0, 1 - (lt - p.t - (p.dur ?? 0.35)) * 6) : 0; }
  const w = o.w ?? 170, h = o.h ?? 210, e = (o.escala ?? 1), tr = o.treme && lt >= o.treme.t ? Math.sin(lt * 38) * 7 * clamp(1 - (lt - o.treme.t) / (o.treme.dur ?? 0.8)) : 0;
  surge(ctx, x, y, entra(lt, o.t ?? -1) * some(lt, o.ate), () => {
    ctx.scale(e * (1 + bate * 0.08), e * (1 - bate * 0.1));
    ctx.save(); ctx.translate(0, tr - (o.virado ? h / 2 : 0) * (o.virado ? 0 : 1)); ctx.rotate(vira * Math.PI + (o.giro ?? 0)); if (o.virado) ctx.translate(0, h / 2);
    poteDe(ctx, w, h, { nivel: o.nivel ?? 1, conteudo: o.conteudo, rotulo: o.rotulo, tampa: o.tampa ?? !o.virado, risco: o.risco?.nivel, kRisco: o.risco ? prog(lt, o.risco.t ?? -1, (o.risco.t ?? -1) + 0.35, ease.inOutQuad) : 0, t }); ctx.restore();
    // o último grãozinho que cai do pote virado
    if (vira > 0.95 && o.grao) { const q = lt - o.grao.t; if (q > 0 && q < 0.8) elipse(ctx, 8, h / 2 + q * q * 900, 9, 7, P.feijao); }
    if (o.maos) { const s = some(lt, o.some_maos?.t), v = ELENCO[o.maos]; if (s > 0) for (const l of [-1, 1]) elipse(ctx, (l * (w / 2 + 2)), tr + (o.yMaos ?? 10), 31 * s, 31 * s, v.pele); }
  });
}
