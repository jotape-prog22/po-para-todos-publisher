// Compara somas em barras de pedaços: { y, x, w: 900, escala (valor da barra cheia), linhas: [{ em, rotulo, partes: [{ v, cor, texto }], total: "19 min", vence: true }], vao: 250 }
import { P } from "../paleta.mjs";
import { caixa, texto, surge, entra, FONTE } from "../desenho.mjs";
import { prog, ease } from "../../util.mjs";
export function desenhar(ctx, o, lt) {
  const X = o.x ?? 90, W = o.w ?? 900, max = o.escala ?? Math.max(...o.linhas.map((l) => l.partes.reduce((s, p) => s + p.v, 0)));
  o.linhas.forEach((l, i) => {
    const t0 = l.t ?? i, k = prog(lt, t0, t0 + 0.9, ease.inOutQuad), y = o.y + i * (o.vao ?? 260), alt = o.alt ?? 120; if (lt < t0) return;
    surge(ctx, X, y, entra(lt, t0), () => texto(ctx, l.rotulo, 0, -46, { tam: 48, cor: l.vence ? P.amarelo : P.branco, alinha: "left", max: W - 250 }));
    let x = X; ctx.save(); ctx.beginPath(); ctx.rect(X - 12, y - 12, W * k + 24, alt + 24); ctx.clip();
    for (const p of l.partes) { const w = (p.v / max) * W; caixa(ctx, x, y, w - 6, alt, 18, P[p.cor ?? "azul"]); texto(ctx, p.texto ?? String(p.v), x + w / 2 - 3, y + alt / 2 + 3, { tam: 48, cor: ["amarelo", "creme", "ceuClaro", "branco", "areia"].includes(p.cor) ? P.marinho : P.branco, max: w - 16 }); x += w; }
    ctx.restore();
    if (l.total) surge(ctx, X + W - 118, y - 46, entra(lt, t0 + 0.9), () => { caixa(ctx, -118, -42, 236, 78, 22, l.vence ? P.verde : P.vermelho); texto(ctx, l.total, 0, 0, { tam: 52, cor: P.branco, fonte: FONTE.titulo, max: 212 }); });
  });
}
