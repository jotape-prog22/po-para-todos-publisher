// Caixa de texto: { x, y (meio), texto (aceita \n e *destaque*), tam, larg, cor, letra, destaque, fonte: "titulo", giro, em, ate, alinha }
// Nos stories mudos faz o papel da fala; camada "tela" para não andar com a câmera.
import { P } from "../paleta.mjs";
import { caixa, surge, entra, some, FONTE } from "../desenho.mjs";
import { quebrarLinhas, paragrafo } from "../texto.mjs";
export function desenhar(ctx, o, lt) {
  const k = entra(lt, o.t) * some(lt, o.ate); if (k <= 0) return;
  const tam = o.tam ?? 56, titulo = o.fonte === "titulo", peso = titulo ? 400 : o.peso ?? 800, fonte = titulo ? FONTE.titulo : FONTE.forte, linha = tam * (titulo ? 1.12 : 1.26);
  ctx.font = `${peso} ${tam}px ${fonte}`;
  const ls = quebrarLinhas(ctx, o.texto, o.larg ?? 860), w = Math.max(...ls.map((l) => ctx.measureText(l.replaceAll("*", "")).width)) + tam * 1.5, h = ls.length * linha + tam * 0.9;
  surge(ctx, o.x ?? 540, o.y ?? 900, k, () => {
    ctx.rotate(((o.giro ?? 0) * Math.PI) / 180);
    if (o.cor !== "nenhuma") { caixa(ctx, -w / 2 + 6, -h / 2 + 12, w, h, Math.min(44, h / 2), P.sombra); caixa(ctx, -w / 2, -h / 2, w, h, Math.min(44, h / 2), P[o.cor ?? "branco"]); }
    const esq = o.alinha === "left";
    paragrafo(ctx, ls.join("\n"), esq ? -w / 2 + tam * 0.75 : 0, -((ls.length - 1) * linha) / 2 + tam * 0.06, { tam, linha, max: 4000, peso, fonte, alinha: esq ? "left" : "center", cor: P[o.letra ?? "tinta"], destaque: P[o.destaque ?? "vermelho"] });
  });
}
