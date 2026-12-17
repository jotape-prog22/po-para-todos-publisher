// Linha do tempo da lavadora e da secadora: cada roupa lava e depois seca; a conta da ordem é feita aqui mesmo.
// { y, escala: 200, roupas: [{ monte, lava, seca }], ordem: [0, 1, 2], nova: [2, 1, 0], cresce: { em, dur }, parada: { em } (acende os buracos da secadora),
//   troca: { em, dur }, corre: { em, dur } (o tempo passa de novo na ordem nova), sobra: { em } (a hora ganha, em verde) }
import { P } from "../paleta.mjs";
import { caixa, texto, traco, surge, entra, FONTE } from "../desenho.mjs";
import { prog, ease, lerp, clamp } from "../../util.mjs";
import { pecaDe, COR_DA_ROUPA } from "./roupa.mjs";
import { tamborDe } from "../cenarios/lavanderia.mjs";

const X0 = 70, X1 = 1010, ALT = 196;
// Uma lavadora e uma secadora, sem furar a fila: só seca o que já lavou, uma roupa por vez.
export function programar(roupas, ordem) {
  let l = 0, s = 0; const r = [];
  for (const i of ordem) { const l0 = l; l += roupas[i].lava; const s0 = Math.max(l, s); s = s0 + roupas[i].seca; r[i] = { l0, s0 }; }
  return { r, fim: s };
}
export const horas = (m) => { const v = Math.round(m); return v < 60 ? `${v} min` : `${Math.floor(v / 60)}h${String(v % 60).padStart(2, "0")}`; };
const buracos = (roupas, ordem, r) => { let f = 0; return ordem.flatMap((i) => { const b = r[i].s0 > f ? [[f, r[i].s0]] : []; f = r[i].s0 + roupas[i].seca; return b; }); };

export function desenhar(ctx, o, lt, t) {
  const total = o.escala ?? 200, y0 = o.y ?? 650, px = (m) => X0 + ((X1 - X0) * m) / total, R = o.roupas;
  const A = programar(R, o.ordem), B = o.nova ? programar(R, o.nova) : A, c = o.cresce ?? { t: -9 };
  const q = o.troca ? prog(lt, o.troca.t, o.troca.t + (o.troca.dur ?? 0.8), ease.inOutCubic) : 0, nova = q >= 0.5, S = nova ? B : A;
  const d1 = o.corre && lt >= o.corre.t, rel = d1 ? B.fim * prog(lt, o.corre.t, o.corre.t + (o.corre.dur ?? 1.6), ease.inOutQuad) : A.fim * prog(lt, c.t, c.t + (c.dur ?? 1.4), ease.inOutQuad);
  const fim = d1 ? rel : q > 0 ? lerp(A.fim, B.fim, q) : rel, yl = y0 + 78, ys = y0 + 394, base = ys + ALT + 34;
  const lavando = o.ordem.some((i) => rel > S.r[i].l0 && rel < S.r[i].l0 + R[i].lava), secando = o.ordem.some((i) => rel > S.r[i].s0 && rel < S.r[i].s0 + R[i].seca), acabou = rel >= S.fim - 0.01;
  // grade de meia em meia hora
  for (let m = 0; m <= total; m += 20) traco(ctx, [[px(m), yl - 8], [px(m), base]], 3, m % 60 ? "rgba(255,255,255,.08)" : "rgba(255,255,255,.26)");
  for (const m of [0, 60, 120, 180]) texto(ctx, m ? `${m / 60}h` : "0", m ? px(m) : px(0) + 12, base + 38, { tam: 42, cor: P.ceuClaro, peso: 700 });
  const verde = o.sobra ? prog(lt, o.sobra.t, o.sobra.t + 0.35, ease.outCubic) : 0;
  if (verde > 0) {
    const a = px(B.fim), b = px(A.fim); ctx.save(); ctx.globalAlpha = verde; caixa(ctx, a + 8, yl - 8, (b - a - 8), base - yl + 8, 20, P.verde); ctx.restore();
    surge(ctx, (a + b) / 2 + 4, (yl + base) / 2, entra(lt, o.sobra.t + 0.1, 0.4), () => { texto(ctx, "−1h", 0, 0, { tam: 124, cor: P.branco, fonte: FONTE.titulo, max: b - a - 36 }); traco(ctx, [[84, 108], [-84, 108]], 18, P.branco); traco(ctx, [[-50, 74], [-86, 108], [-50, 142]], 18, P.branco); });
  }
  [[yl, "LAVADORA", "lava", lavando], [ys, "SECADORA", "seca", secando]].forEach(([y, nome, modo, on]) => {
    tamborDe(ctx, X0 + 42, y - 50, 35, modo, t, on); texto(ctx, nome, X0 + 102, y - 46, { tam: 52, cor: P.branco, fonte: FONTE.titulo, alinha: "left" });
    const w = px(Math.min(total, S.fim)) - X0; if (!verde) caixa(ctx, X0, y, X1 - X0, ALT, 24, "rgba(14,40,65,.32)"); else caixa(ctx, X0, y, w, ALT, 24, "rgba(14,40,65,.32)");
  });
  // buracos da secadora
  const pk = o.parada ? prog(lt, o.parada.t, o.parada.t + 0.25) : 0, mostra = pk * (q > 0 ? 1 - clamp(q * 4) : 1);
  if (mostra > 0) for (const [a, b] of buracos(R, o.ordem, A.r)) {
    const xa = px(a) + 5, w = px(Math.min(b, rel)) - px(a) - 10; if (w <= 0) continue;
    ctx.save(); ctx.globalAlpha = mostra; ctx.beginPath(); ctx.roundRect(xa, ys + 4, w, ALT - 8, 20); ctx.fillStyle = P.vermelho; ctx.fill(); ctx.clip();
    for (let k = -5; k < w / 46 + 2; k++) traco(ctx, [[xa + k * 46 + ((t * 24) % 46), ys + ALT + 10], [xa + k * 46 + ((t * 24) % 46) + 120, ys - 10]], 12, "rgba(255,255,255,.18)");
    ctx.restore();
    const p = 1 + 0.06 * Math.sin(lt * 9); ctx.save(); ctx.globalAlpha = mostra; ctx.translate(xa + w / 2, ys + ALT / 2); ctx.scale(p, p); texto(ctx, w > 180 ? "PARADA" : "zzz", 0, 0, { tam: w > 180 ? 62 : 40, cor: P.branco, fonte: FONTE.titulo, max: w - 14 }); ctx.restore();
  }
  // blocos: lavar em cima, secar embaixo; na troca cada um voa para o novo lugar
  o.ordem.forEach((i, k) => {
    const f = R[i], a = A.r[i], b = B.r[i], salto = Math.sin(Math.PI * q) * (a.l0 === b.l0 ? 0 : b.l0 < a.l0 ? -70 : 60);
    for (const [y, ini, dur] of [[yl, lerp(a.l0, b.l0, q), f.lava], [ys, lerp(a.s0, b.s0, q), f.seca]]) {
      const cheio = q > 0 && !d1 ? 1 : clamp((rel - ini) / dur), x = px(ini) + 4, w = px(ini + dur) - px(ini) - 8;
      if (d1 || q === 0 ? cheio <= 0 && !d1 : false) continue;
      ctx.save(); ctx.translate(0, y + salto);
      if (d1) { ctx.globalAlpha = 0.3; caixa(ctx, x, 4, w, ALT - 8, 20, P[COR_DA_ROUPA[f.monte]]); ctx.globalAlpha = 1; }
      ctx.beginPath(); ctx.roundRect(x, 4, w, ALT - 8, 20); ctx.clip();
      ctx.fillStyle = P[COR_DA_ROUPA[f.monte]]; ctx.fillRect(x, 4, w * cheio, ALT - 8); ctx.fillStyle = "rgba(14,40,65,.18)"; ctx.fillRect(x, ALT - 24, w * cheio, 20);
      if (cheio > 0.6 || d1) { pecaDe(ctx, f.monte, x + w / 2, 66, Math.min(0.86, w / 128), Math.sin(t * 2.4 + k) * 0.06, f.monte === "uniforme" ? P.marinho : P.creme); texto(ctx, `${dur}`, x + w / 2, 144, { tam: 62, cor: P.branco, fonte: FONTE.titulo, max: w - 12 }); }
      ctx.restore();
    }
  });
  // linha do fim e a etiqueta com o total
  const xf = px(fim), larg = 500, xe = clamp(xf - larg + 34, 60, 1020 - larg);
  traco(ctx, [[xf, y0 - 70], [xf, base]], 12, P.amarelo); caixa(ctx, xe, y0 - 150, larg, 96, 28, P.amarelo);
  texto(ctx, acabou || q > 0 && !d1 ? "tudo seco" : "relógio", xe + 28, y0 - 100, { tam: 48, cor: P.marinho, alinha: "left" }); texto(ctx, horas(fim), xe + larg - 26, y0 - 100, { tam: 64, cor: P.marinho, fonte: FONTE.titulo, alinha: "right", max: 230 });
}
