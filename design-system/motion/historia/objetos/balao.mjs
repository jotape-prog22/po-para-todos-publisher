// Balão de pensamento com um presente dentro: o que a pessoa quer (ou, com "nega", o que ela não quer).
// { x, y, item, lado: -1 | 1 (para onde descem as bolinhas), nega: { em }, escala, em, ate }
import { P } from "../paleta.mjs";
import { elipse, traco, surge, entra, some } from "../desenho.mjs";
import { prog, ease, lerp } from "../../util.mjs";
import { itemDe } from "./presente.mjs";
export function desenhar(ctx, o, lt, t) {
  const l = o.lado ?? 1, k = entra(lt, o.t ?? 0, 0.36) * some(lt, o.ate);
  surge(ctx, o.x, o.y + Math.sin(t * 2.2) * 6, k, () => {
    const e = o.escala ?? 1; ctx.scale(e, e);
    const nuvem = (d, cor) => { for (const [x, y, rx, ry] of [[0, 0, 150, 108], [-104, 20, 84, 74], [104, 14, 88, 78], [-52, -62, 84, 66], [56, -60, 88, 68], [-40, 66, 88, 58], [58, 62, 84, 56]]) elipse(ctx, x, y, rx + d, ry + d, cor); elipse(ctx, l * 92, 148, 28 + d, 22 + d, cor); elipse(ctx, l * 124, 196, 16 + d, 13 + d, cor); };
    nuvem(11, P.marinho); nuvem(0, P.branco);
    ctx.save(); const b = 0.82 + 0.03 * Math.sin(t * 5); ctx.scale(b, b); if (o.item === "skate") ctx.rotate(-0.16 + Math.sin(t * 3) * 0.06); itemDe(ctx, o.item, t); ctx.restore();
    if (o.nega) { const n = o.nega.t, a = prog(lt, n, n + 0.12, ease.outCubic), c = prog(lt, n + 0.1, n + 0.22, ease.outCubic); for (const [q, s] of [[a, 1], [c, -1]]) if (q > 0) { const fim = [lerp(-84 * s, 84 * s, q), lerp(-84, 84, q)]; traco(ctx, [[-84 * s, -84], fim], 40, P.branco); traco(ctx, [[-84 * s, -84], fim], 26, P.vermelho); } }
  });
}
