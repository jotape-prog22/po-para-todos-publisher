// Compara a espera média: barras horizontais. { y, barras: [{ rotulo, valor, texto, cor }], marcos: [1ª, 2ª] }
import { P } from "../paleta.mjs";
import { caixa, texto, entra, FONTE } from "../desenho.mjs";
import { prog, ease } from "../../util.mjs";
export function desenhar(ctx, o, lt) {
  const max = Math.max(...o.barras.map((b) => b.valor));
  if (o.titulo) { ctx.globalAlpha = Math.min(1, entra(lt, o.marcos[0])); texto(ctx, o.titulo, 540, (o.y ?? 800) - 110, { tam: 56, cor: P.branco }); ctx.globalAlpha = 1; }
  o.barras.forEach((b, i) => {
    const t0 = o.marcos[i] ?? i * 0.5, k = prog(lt, t0, t0 + 0.6, ease.outQuart), y = (o.y ?? 800) + i * 250;
    if (k <= 0) return;
    ctx.globalAlpha = Math.min(1, k * 2); texto(ctx, b.rotulo, 90, y, { tam: 46, cor: P.branco, alinha: "left" });
    caixa(ctx, 90, y + 40, 900, 116, 30, "rgba(255,255,255,.14)");
    caixa(ctx, 90, y + 40, Math.max(60, 900 * (b.valor / max) * k), 116, 30, P[b.cor ?? "laranja"]);
    texto(ctx, b.texto, 124, y + 101, { tam: 64, cor: P.branco, fonte: FONTE.titulo, alinha: "left" }); ctx.globalAlpha = 1;
  });
}
