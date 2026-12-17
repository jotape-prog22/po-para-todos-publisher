// Caixa de presente que se abre e solta o que tem dentro. { x, y, escala, item: "meias", marcos: [entra, abre] }
import { P } from "../paleta.mjs";
import { caixa, traco, poli, elipse, surge, entra } from "../desenho.mjs";
import { prog, ease, TAU, lerp } from "../../util.mjs";
import { itemDe } from "./presente.mjs";
export function desenhar(ctx, o, lt, t) {
  const [a = 0, b = 1] = o.marcos ?? [], k = prog(lt, b, b + 0.45, ease.outBack), v = prog(lt, b, b + 0.6, ease.outCubic), treme = lt < b && lt > b - 0.5 ? Math.sin(lt * 60) * 4 : 0;
  surge(ctx, o.x + treme, o.y, entra(lt, a), () => {
    const e = o.escala ?? 1; ctx.scale(e, e);
    if (v > 0) { ctx.save(); ctx.translate(0, -150); ctx.rotate(t * 0.5); ctx.globalAlpha *= 0.35 * v; for (let i = 0; i < 10; i++) { ctx.rotate(TAU / 10); poli(ctx, [[0, 0], [-26, -205 * v], [26, -205 * v]], P.recheio); } ctx.restore(); }
    if (k > 0) { ctx.save(); ctx.translate(0, lerp(10, -150, k)); ctx.scale(1.05 * k, 1.05 * k); itemDe(ctx, o.item ?? "meias", t); ctx.restore(); }
    caixa(ctx, -150, -60, 300, 210, 14, P.verde); caixa(ctx, -24, -60, 48, 210, 0, P.amarelo); ctx.save(); ctx.globalAlpha *= 0.16; caixa(ctx, -150, -60, 300, 40, 0, P.marinho); ctx.restore();
    ctx.save(); ctx.translate(330 * v, -84 - 260 * Math.sin(Math.PI * Math.min(v, 0.62)) + 330 * Math.max(0, v - 0.5)); ctx.rotate(2.1 * v);
    caixa(ctx, -168, -28, 336, 62, 14, P.verde); caixa(ctx, -24, -28, 48, 62, 0, P.amarelo); for (const l of [-1, 1]) { ctx.save(); ctx.rotate(l * 0.5); elipse(ctx, l * 40, -46, 42, 24, P.amarelo); elipse(ctx, l * 40, -46, 20, 10, P.massa); ctx.restore(); } elipse(ctx, 0, -38, 17, 17, P.massa); ctx.restore();
  });
}
