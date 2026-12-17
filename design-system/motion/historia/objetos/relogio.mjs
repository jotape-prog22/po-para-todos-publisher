// Relógio de parede, com ponteiros que andam de verdade.
// { x, y, raio, de: 11, para: 12, em, dur, previsto: { em, texto }, saiu: { em, texto } } (horas em decimal: 11.5 = 11h30)
import { P } from "../paleta.mjs";
import { caixa, elipse, traco, texto, surge, entra, FONTE } from "../desenho.mjs";
import { TAU, prog, ease, lerp } from "../../util.mjs";

export function relogioDe(ctx, x, y, r, hora, { marca = null, aro = "vermelho" } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(r / 100, r / 100);
  elipse(ctx, 5, 9, 106, 106, P.sombra); elipse(ctx, 0, 0, 104, 104, P[aro]); elipse(ctx, 0, 0, 86, 86, P.branco);
  if (marca != null) {   // fatia do tempo que passou
    const a0 = (marca % 1) * TAU - Math.PI / 2, a1 = a0 + Math.min(0.9999, hora - marca) * TAU;
    if (hora > marca) { ctx.globalAlpha = 0.4; ctx.fillStyle = P.amarelo; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 80, a0, a1); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1; }
  }
  for (let i = 0; i < 12; i++) { const a = (i * TAU) / 12, g = i % 3 === 0; traco(ctx, [[Math.sin(a) * (g ? 64 : 70), -Math.cos(a) * (g ? 64 : 70)], [Math.sin(a) * 77, -Math.cos(a) * 77]], g ? 7 : 4, P.marinho); }
  const ah = (hora / 12) * TAU, am = (hora % 1) * TAU;
  traco(ctx, [[0, 0], [Math.sin(ah) * 38, -Math.cos(ah) * 38]], 11, P.marinho);
  traco(ctx, [[0, 0], [Math.sin(am) * 60, -Math.cos(am) * 60]], 7, P.vermelho);
  elipse(ctx, 0, 0, 8, 8, P.marinho); ctx.restore();
}

export function desenhar(ctx, o, lt) {
  const x = o.x ?? 750, y = o.y ?? 780, r = o.raio ?? 230, dur = o.dur ?? 1.2;
  const h = lerp(o.de ?? 11, o.para ?? 12, prog(lt, o.t, o.t + dur, ease.inOutCubic)), bate = Math.max(0, 1 - Math.abs(lt - o.t - dur - 0.12) / 0.12);
  surge(ctx, x, y, entra(lt, (o.entra?.t ?? o.entra ?? -1)), () => { ctx.scale(1 + bate * 0.07, 1 + bate * 0.07); relogioDe(ctx, 0, 0, r, h, { marca: o.de ?? 11 }); });
  [[o.previsto, P.azulEscuro], [o.saiu, P.verde]].forEach(([c, cor], i) => {
    if (!c) return;
    surge(ctx, x, y + r + 74 + i * 112, entra(lt, c.t), () => {
      caixa(ctx, -214, -46, 428, 98, 26, P.sombra); caixa(ctx, -214, -52, 428, 98, 26, cor);
      texto(ctx, c.rotulo, -184, -1, { tam: 40, cor: P.branco, alinha: "left" }); texto(ctx, c.texto, 188, -1, { tam: 56, cor: i ? P.branco : P.amarelo, fonte: FONTE.titulo, alinha: "right" });
    });
  });
}
