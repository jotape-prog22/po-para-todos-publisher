// Cartão "de → para": o número velho é riscado e o novo cai no lugar.
// { x, y, rotulo: "salada", de: "20 min", para: "10 min", marcos: [entra, troca] }
import { P } from "../paleta.mjs";
import { caixa, texto, surge, entra, some, traco, FONTE } from "../desenho.mjs";
import { prog, ease, lerp } from "../../util.mjs";
export function desenhar(ctx, o, lt) {
  const [a = 0, b = 1] = o.marcos ?? [];
  surge(ctx, o.x ?? 560, o.y ?? 450, entra(lt, a) * some(lt, o.ate), () => {
    ctx.rotate(-0.03);
    caixa(ctx, -400, -118, 800, 252, 46, P.sombra); caixa(ctx, -400, -130, 800, 252, 46, P.marinho); caixa(ctx, -384, -114, 768, 220, 34, P.branco);
    const k = prog(lt, b, b + 0.22, ease.outCubic), e = lerp(1, 0.62, k), x = lerp(0, -205, k);
    texto(ctx, o.rotulo, 0, -70, { tam: 48, cor: P.tinta });
    ctx.save(); ctx.translate(x, 28); ctx.scale(e, e); ctx.globalAlpha *= lerp(1, 0.55, k); texto(ctx, o.de, 0, 0, { tam: 136, cor: P.tinta, fonte: FONTE.titulo }); ctx.restore();
    if (k > 0) traco(ctx, [[-355, 44], [lerp(-355, -55, k), lerp(44, 14, k)]], 16, P.vermelho);
    surge(ctx, 182, 28, entra(lt, b + 0.16, 0.36), () => texto(ctx, o.para, 0, 0, { tam: 124, cor: P.verde, fonte: FONTE.titulo, max: 340 }));
  });
}
