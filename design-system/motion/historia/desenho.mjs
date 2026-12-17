// Ajudas de desenho compartilhadas por cenários e objetos (formas chapadas, texto, entradas).
import { TAU, clamp, ease, prog } from "../util.mjs";
import { P } from "./paleta.mjs";

export const elipse = (ctx, x, y, rx, ry, cor, giro = 0) => { ctx.fillStyle = cor; ctx.beginPath(); ctx.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), giro, 0, TAU); ctx.fill(); };
export const caixa = (ctx, x, y, w, h, r, cor) => { ctx.fillStyle = cor; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); };
export const traco = (ctx, pts, larg, cor) => { ctx.strokeStyle = cor; ctx.lineWidth = larg; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.stroke(); };
export const poli = (ctx, pts, cor) => { ctx.fillStyle = cor; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.closePath(); ctx.fill(); };
export function vertical(ctx, y0, y1, c0, c1) { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, c0); g.addColorStop(1, c1); return g; }

export const FONTE = { titulo: '"Archivo Black", sans-serif', forte: "Poppins, sans-serif" };
export function texto(ctx, s, x, y, { tam = 48, cor = P.tinta, fonte = FONTE.forte, peso = 800, alinha = "center", max = null } = {}) {
  const css = (t) => `${fonte === FONTE.titulo ? 400 : peso} ${t}px ${fonte}`;
  ctx.font = css(tam);
  if (max) { const w = ctx.measureText(s).width; if (w > max) ctx.font = css((tam * max) / w); }
  ctx.fillStyle = cor; ctx.textAlign = alinha; ctx.textBaseline = "middle"; ctx.fillText(s, x, y);
}
// Entrada com mola: 0 → 1 passando um pouco de 1. E a saída, 1 → 0.
export const entra = (lt, t0, dur = 0.32) => (lt < t0 ? 0 : prog(lt, t0, t0 + dur, (v) => ease.outBack(v, 1.9)));
export const some = (lt, t1, dur = 0.2) => (t1 == null ? 1 : 1 - prog(lt, t1, t1 + dur, ease.inCubic));
// Desenha em torno de (x, y) com a escala de entrada/saída.
export function surge(ctx, x, y, k, fn) { if (k <= 0.001) return; ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.globalAlpha *= clamp(k * 1.5); fn(); ctx.restore(); }
