// Duas contas lado a lado e o sinal entre elas: sozinha = dividindo. { x, y, esquerda: { rotulo, valor }, direita: { rotulo, valor }, sinal: "=", carimbo: "GANHO: R$ 0", marcos: [esquerda, direita, carimbo] }
import { P } from "../paleta.mjs";
import { caixa, texto, elipse, surge, entra, some, FONTE } from "../desenho.mjs";
export function desenhar(ctx, o, lt, t) {
  const [a = 0, b = 0.5, c = 1] = o.marcos ?? [], x = o.x ?? 540, y = o.y ?? 470, f = some(lt, o.ate);
  [[a, -264, o.esquerda], [b, 264, o.direita]].forEach(([em, dx, v]) => surge(ctx, x + dx, y, entra(lt, em) * f, () => { caixa(ctx, -226, -134, 452, 284, 44, P.marinho); caixa(ctx, -212, -134, 424, 268, 36, P.branco); caixa(ctx, -212, -134, 424, 92, [36, 36, 0, 0], P[v.cor ?? "azul"]); texto(ctx, v.rotulo, 0, -86, { tam: 50, cor: P.branco, fonte: FONTE.titulo, max: 380 }); texto(ctx, v.valor, 0, 48, { tam: 116, cor: P.marinho, fonte: FONTE.titulo, max: 330 }); }));
  surge(ctx, x, y + 30, entra(lt, b + 0.15) * f, () => { elipse(ctx, 0, 0, 56, 56, P.marinho); elipse(ctx, 0, 0, 46, 46, P.amarelo); texto(ctx, o.sinal ?? "=", 0, 0, { tam: 76, cor: P.marinho, fonte: FONTE.titulo }); });
  if (o.carimbo) surge(ctx, x, y + 206, entra(lt, c, 0.25) * f, () => { ctx.rotate(-0.05); caixa(ctx, -330, -58, 660, 116, 26, P.marinho); caixa(ctx, -320, -48, 640, 96, 20, P.vermelho); texto(ctx, o.carimbo, 0, 3, { tam: 64, cor: P.branco, fonte: FONTE.titulo, max: 610 }); });
}
