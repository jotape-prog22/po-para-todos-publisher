// A mesma conta em dois mundos: três raias de 1, 2 e 3 trechos. Começam como ruas (casa e rosto no fim); no 2º marco viram pistas, com aviões de tamanhos crescentes pousando.
// { y, raias: [{ quem, partes: [4], total: 4 }], marcos: [entra, vira pista, soma] } (soma: as partes se juntam no total)
import { P } from "../paleta.mjs";
import { caixa, texto, traco, surge, entra, FONTE } from "../desenho.mjs";
import { prog, ease, lerp } from "../../util.mjs";
import { rostoDe } from "./rosto.mjs";
import { aviao, COR } from "./trechos.mjs";
export function desenhar(ctx, o, lt, t) {
  const [a = 0, b = 2, c = 99] = o.marcos ?? [], y0 = o.y ?? 720, X = 60, L = 262, passo = 250;
  o.raias.forEach((r, i) => {
    const y = y0 + i * passo, n = r.partes.length, k = prog(lt, a + i * 0.35, a + i * 0.35 + 0.5, ease.outCubic), q = prog(lt, b + i * 0.1, b + i * 0.1 + 0.35, ease.inOutCubic), w = n * L * k; if (k <= 0) return;
    const z = prog(lt, c + i * 0.15, c + i * 0.15 + 0.4, ease.inOutCubic), meio = X + (n * L) / 2, soma = r.partes.reduce((s, v) => s + v, 0);
    caixa(ctx, X - 12, y - 32, w + 24, 164, 30, "rgba(14,40,65,.35)"); caixa(ctx, X, y - 20, w, 140, 20, q > 0.5 ? P.tinta : P.asfalto);
    for (let j = 0; j < n; j++) if (k >= (j + 0.9) / n) {
      const cx = X + j * L + L / 2; if (j) traco(ctx, [[X + j * L, y - 12], [X + j * L, y + 112]], 6, "rgba(255,255,255,.5)");
      if (q < 1 && z < 1) { const px = lerp(cx, meio, z); ctx.save(); ctx.globalAlpha = 1 - q; caixa(ctx, px - 106, y, 212, 100, 26, P[COR[r.quem]]); texto(ctx, `R$ ${r.partes[j]}`, px, y + 53, { tam: 60, cor: r.quem === "ze" ? P.branco : P.marinho, fonte: FONTE.titulo }); ctx.restore(); }
      if (q > 0) { ctx.save(); ctx.globalAlpha = q; for (let z = 0; z < 3; z++) caixa(ctx, cx - 96 + z * 72, y + 45, 46, 10, 4, P.branco); if (!j) for (let z = 0; z < 4; z++) caixa(ctx, X + 14, y - 2 + z * 30, 42, 14, 3, P.branco); ctx.restore(); }
    }
    if (z >= 1 && q < 1) surge(ctx, meio, y + 50, (1 + 0.14 * (1 - prog(lt, c + i * 0.15 + 0.4, c + i * 0.15 + 0.65))) * (1 - q), () => { caixa(ctx, -118, -58, 236, 116, 30, P[COR[r.quem]]); texto(ctx, `R$ ${soma}`, 0, 4, { tam: 80, cor: r.quem === "ze" ? P.branco : P.marinho, fonte: FONTE.titulo, max: 210 }); });
    if (q < 1) surge(ctx, X + n * L + 84, y + 50, entra(lt, a + i * 0.35 + 0.35) * (1 - q), () => rostoDe(ctx, r.quem, 0, 0, 62, t, { humor: "feliz", olha: -0.4 }));
    if (q > 0) {   // pousa no começo da pista e corre até o fim dela
      const p = prog(lt, b + i * 0.28, b + i * 0.28 + 1.1, ease.outCubic), e = [0.62, 0.95, 1.3][i], fim = X + n * L - 120 * e, x = lerp(-260, fim, p), alto = (1 - Math.min(1, p / 0.6)) * 190; ctx.save(); ctx.translate(x, y + 62 - alto); ctx.rotate(alto > 4 ? 0.06 : 0); aviao(ctx, 0, 0, e, COR[r.quem]); ctx.restore();
    }
  });
}
