// Salada: tábua onde os legumes viram rodelas, e a tigela que enche.
// { x, y, escala, tabua: true, tigela: { x, y, escala }, marcos: [começa, enche], cheia: 0..1 (monte inicial), percurso: [{ em, x, dur }] }
import { P } from "../paleta.mjs";
import { caixa, elipse, entra, some } from "../desenho.mjs";
import { TAU, hash, prog, ease, lerp, clamp } from "../../util.mjs";

function folha(ctx, x, y, e, giro, i = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(giro); ctx.scale(e, e);
  ctx.fillStyle = i % 3 === 0 ? P.morro : i % 3 === 1 ? P.alface : P.verdeSuave; ctx.beginPath(); ctx.moveTo(0, 34);
  for (let k = 0; k <= 12; k++) { const a = Math.PI * (0.92 + (k / 12) * 1.16), r = 46 + (k % 2 ? 9 : -2); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r * 1.15); }
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = P.ceuClaro; ctx.globalAlpha *= 0.65; ctx.lineWidth = 5; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(0, 28); ctx.lineTo(0, -32); ctx.moveTo(0, 4); ctx.lineTo(-20, -14); ctx.moveTo(0, 4); ctx.lineTo(20, -14); ctx.stroke();
  ctx.restore();
}
function rodela(ctx, x, y, e, giro, tomate) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(giro); ctx.scale(e, e);
  elipse(ctx, 0, 0, 30, 27, tomate ? P.tomate : P.morro); elipse(ctx, 0, 0, 24, 21, tomate ? P.rosa : P.creme);
  for (let k = 0; k < 5; k++) elipse(ctx, Math.cos((k * TAU) / 5) * 12, Math.sin((k * TAU) / 5) * 11, 4.5, 3.4, tomate ? P.recheio : P.verdeSuave, (k * TAU) / 5);
  ctx.restore();
}

// Tigela com o monte de salada; `k` vai de 0 (vazia) a 1 (transbordando). Origem no fundo da tigela.
export function tigelaDe(ctx, x, y, e, k, t = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(e, e); elipse(ctx, 0, 2, 150, 15, P.sombra);
  elipse(ctx, 0, -128, 186, 34, P.madeiraEscura);
  const n = Math.round(46 * k);
  for (let i = 0; i < n; i++) {   // camadas de baixo para cima, mais estreitas no alto
    const f = i / 46, larg = 158 * Math.sqrt(1 - f * 0.86), px = (hash(i, 21) * 2 - 1) * larg, py = -128 - f * 190 - hash(i, 5) * 16 + Math.sin(t * 2 + i) * 1.2, g = (hash(i, 9) - 0.5) * 1.8 + px / 260;
    if (i % 5 === 3) rodela(ctx, px, py - 8, 1.1, g, true); else if (i % 5 === 1) rodela(ctx, px, py - 8, 1, g, false); else folha(ctx, px, py, 1.08, g, i);
  }
  ctx.fillStyle = P.madeira; ctx.beginPath(); ctx.moveTo(-188, -130); ctx.bezierCurveTo(-176, -30, -110, 0, -70, 0); ctx.lineTo(70, 0); ctx.bezierCurveTo(110, 0, 176, -30, 188, -130); ctx.bezierCurveTo(110, -92, -110, -92, -188, -130); ctx.fill();
  ctx.save(); ctx.globalAlpha *= 0.55; ctx.strokeStyle = P.madeiraClara; ctx.lineWidth = 11; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(-158, -82); ctx.quadraticCurveTo(0, -40, 158, -82); ctx.stroke(); ctx.restore();
  ctx.restore();
}

export function desenhar(ctx, o, lt, t) {
  const [a = 0, b = 2] = o.marcos ?? [], k = prog(lt, a, b), y = o.y ?? 1280, e = o.escala ?? 1, g = o.tigela;
  let x = o.x ?? 440;
  for (const p of o.percurso ?? []) x = lerp(x, p.x, prog(lt, p.t, p.t + (p.dur ?? 0.5), (v) => ease.outBack(v, 1.1)));
  if (o.tabua) {
    ctx.save(); ctx.translate(x, y); ctx.scale(e, e);
    caixa(ctx, -230, -20, 460, 46, 20, P.madeiraEscura); caixa(ctx, -230, -32, 460, 44, 20, P.madeiraClara);
    // o pepino encolhe da direita para a esquerda conforme vira rodela; depois chega o tomate
    const volta = (k * 3) % 1, qual = Math.floor(Math.min(2.999, k * 3)), tomate = qual === 1, sobra = k >= 1 ? 0 : 1 - volta;
    if (sobra > 0.04) {
      ctx.save(); ctx.beginPath(); ctx.rect(-210, -150, 20 + 230 * sobra, 150); ctx.clip();
      if (tomate) { elipse(ctx, -96, -74, 92, 62, P.tomate); elipse(ctx, -124, -98, 22, 12, P.rosa, -0.4); elipse(ctx, -96, -132, 26, 9, P.morro); }
      else { caixa(ctx, -206, -100, 236, 76, 38, P.morro); caixa(ctx, -180, -88, 180, 13, 6, P.verdeSuave); }
      ctx.restore();
    }
    if (k > 0 && k < 1) for (let i = 0; i < 4; i++) {   // riscos de velocidade em volta da faca
      const f = (lt * 5.2 + i / 4) % 1; ctx.save(); ctx.globalAlpha = 1 - f; ctx.strokeStyle = P.azul; ctx.lineWidth = 9; ctx.lineCap = "round"; ctx.beginPath(); ctx.arc(16, -150, 70 + i * 24, -0.75 - f * 0.4 + (i % 2 ? Math.PI : 0), 0.1 - f * 0.4 + (i % 2 ? Math.PI : 0)); ctx.stroke(); ctx.restore();
    }
    const feitas = Math.floor(volta * 6);
    for (let i = 0; i < feitas; i++) rodela(ctx, 60 + i * 27, -40 - (i % 2) * 12, 1.05, i, tomate);
    ctx.restore();
  }
  if (g) {
    tigelaDe(ctx, g.x, g.y ?? y, g.escala ?? 1, lerp(o.cheia ?? 0, 1, k), t);
    if (k > 0 && k < 1) for (let i = 0; i < 11; i++) {   // pedaços voando da tábua para a tigela
      const f = (lt * 1.9 + i / 11) % 1, x0 = x + 70 * e, y0 = y - 70 * e, px = lerp(x0, g.x, f), py = lerp(y0, (g.y ?? y) - 190 * (g.escala ?? 1), f) - Math.sin(Math.PI * f) * (170 + hash(i, 3) * 190);
      if (i % 3 === 0) folha(ctx, px, py, 0.75, f * 7 + i, i); else rodela(ctx, px, py, 0.95, f * 8 + i, i % 3 === 1);
    }
  } else if (!o.tabua) {
    const s = entra(lt, o.t ?? -1) * some(lt, o.ate), am = (o.percurso ?? []).reduce((m, p) => Math.max(m, clamp(1 - Math.abs(lt - p.t - (p.dur ?? 0.5) * 0.5) / 0.2)), 0);
    if (s > 0) tigelaDe(ctx, x, y, e * Math.min(s, 1.08) * (1 + am * 0.04), o.cheia ?? 1, t);
  }
}
