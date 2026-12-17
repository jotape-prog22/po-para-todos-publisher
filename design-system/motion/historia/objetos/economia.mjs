// Sozinho × rachando: a barra cheia é o que cada um pagaria sozinho; ela encolhe até a parte que coube à pessoa.
// { y, escala: 36, linhas: [{ quem, nome, sozinho: 12, rachando: 4, em }], marcos: [entra, fecho] } (fecho: o que cada um economizou)
import { P } from "../paleta.mjs";
import { caixa, texto, surge, entra, traco, FONTE } from "../desenho.mjs";
import { prog, ease, lerp } from "../../util.mjs";
import { rostoDe } from "./rosto.mjs";
import { COR } from "./trechos.mjs";
export function desenhar(ctx, o, lt, t) {
  const [a = 0, fecho = 99] = o.marcos ?? [], y0 = o.y ?? 560, H = 250, passo = 272, X = 258, W = 742, px = W / (o.escala ?? 36);
  o.linhas.forEach((l, i) => surge(ctx, 540, y0 + i * passo + H / 2, entra(lt, a + i * 0.14), () => {
    ctx.translate(-540, -H / 2); const k = prog(lt, l.t, l.t + 0.55, ease.inOutCubic), v = lerp(l.sozinho, l.rachando, k), w = v * px, g = prog(lt, fecho, fecho + 0.4, ease.outCubic);
    caixa(ctx, 50, 0, 980, H, 40, "rgba(14,40,65,.36)"); rostoDe(ctx, l.quem, 148, 102, 76, t, { humor: g > 0.5 ? "rindo" : k > 0.5 ? "feliz" : "duvida", olha: 0.5 }); texto(ctx, l.nome, 148, 216, { tam: 40, cor: P.branco, max: 180 });
    texto(ctx, l.quem === "ze" ? "sozinho" : "sozinha", X, 44, { tam: 40, cor: P.ceuClaro, alinha: "left" }); texto(ctx, `R$ ${l.sozinho}`, X + 180, 44, { tam: 46, cor: P.ceuClaro, fonte: FONTE.titulo, alinha: "left" });
    if (k > 0) traco(ctx, [[X + 172, 46], [X + 172 + 138 * k, 42]], 9, P.vermelho);
    const cheia = l.sozinho * px; ctx.save(); ctx.globalAlpha = 0.9; ctx.setLineDash([14, 14]); ctx.strokeStyle = P.ceuClaro; ctx.lineWidth = 5; ctx.beginPath(); ctx.roundRect(X, 84, cheia, 136, 24); ctx.stroke(); ctx.restore();
    if (g > 0) { ctx.save(); ctx.globalAlpha = g; caixa(ctx, X + w + 6, 84, (cheia - w - 6) * g, 136, 24, P.verde); const ww = cheia - w - 12; if (ww > 120) texto(ctx, `−${l.sozinho - l.rachando}`, X + w + 6 + ww / 2, 154, { tam: 76, cor: P.branco, fonte: FONTE.titulo, max: ww - 24 }); ctx.restore(); }
    caixa(ctx, X, 84, w, 136, 24, P[COR[l.quem]]);
    const s = `R$ ${Math.round(v)}`, dentro = w > 200, tinta = l.quem === "ze" ? P.branco : P.marinho; { if (dentro) texto(ctx, s, X + w / 2, 154, { tam: 84, cor: tinta, fonte: FONTE.titulo, max: w - 24 }); else texto(ctx, String(Math.round(v)), X + w / 2, 154, { tam: 84, cor: tinta, fonte: FONTE.titulo, max: w - 16 }); }
  }));
}
