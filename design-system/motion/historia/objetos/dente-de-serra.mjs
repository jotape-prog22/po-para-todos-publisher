// Ponto de pedido: o pote à esquerda e o gráfico do estoque (dente de serra) na mesma escala; o risco atravessa os dois.
// Estoque de 700 g, gasto de 100 g por dia, pede em 400 g, chega 3 dias depois com 600 g. { marcos: [1º pedido, 1ª entrega, 2º pedido, 2ª entrega] }
import { P } from "../paleta.mjs";
import { caixa, elipse, traco, poli, texto, surge, entra, FONTE } from "../desenho.mjs";
import { keys, ease, clamp, pulse } from "../../util.mjs";
import { poteDe, alturaNoPote } from "./pote.mjs";
import { caminhao } from "./consumo.mjs";
const BASE = 1300, H = 700, MAX = 800, X0 = 366, DIA = 49, y = (g) => BASE + alturaNoPote(H, g / MAX), x = (d) => X0 + d * DIA;
const estoque = (d) => 700 - d * 100 + (d >= 6 ? 600 : 0) + (d >= 12 ? 600 : 0);
function celular(ctx) { caixa(ctx, -30, -50, 60, 100, 14, P.tinta); caixa(ctx, -23, -40, 46, 76, 6, P.verde); traco(ctx, [[-11, -2], [-3, 8], [13, -12]], 8, P.branco); }
export function desenhar(ctx, o, lt, t) {
  const [p1 = 1, e1 = 2, p2 = 3, e2 = 4] = o.marcos ?? [], L = ease.linear, d = keys(lt, [[0, 0], [p1, 3, L], [p1 + 0.35, 3.05, L], [e1, 6, L], [p2, 9, L], [p2 + 0.35, 9.05, L], [e2, 12, L], [e2 + 0.8, 13, L]]), g = estoque(d);
  // quadro do gráfico
  caixa(ctx, X0 - 34, 590, 1054 - X0 + 10, BASE - 590 + 34, 30, "rgba(14,40,65,.35)");
  ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = P.amarelo; ctx.fillRect(X0, y(100), 13 * DIA, y(0) - y(100)); ctx.restore();
  // faixas do prazo de entrega, com o caminhão a caminho
  for (const [ini, tp] of [[3, p1], [9, p2]]) if (d > ini) {
    const fim = Math.min(ini + 3, d); ctx.save(); ctx.globalAlpha = 0.2; ctx.fillStyle = P.branco; ctx.fillRect(x(ini), 610, (fim - ini) * DIA, y(0) - 610); ctx.restore();
    surge(ctx, x(ini + 1.5), 646, entra(lt, tp + 0.15), () => texto(ctx, "3 dias", 0, 0, { tam: 42, cor: P.branco }));
  }
  traco(ctx, [[X0, y(0)], [x(13.2), y(0)]], 8, P.branco); traco(ctx, [[X0, 630], [X0, y(0)]], 8, P.branco);
  // a curva, até agora
  const pts = [[0, 700]]; for (const c of [6, 12]) if (d >= c) pts.push([c, 100], [c, 700]); pts.push([d, g]);
  const px = pts.map(([a, b]) => [x(a), y(b)]);
  ctx.save(); ctx.globalAlpha = 0.5; poli(ctx, [[X0, y(0)], ...px, [x(d), y(0)]], P.feijao); ctx.restore(); traco(ctx, px, 14, P.creme);
  texto(ctx, "folga", x(1.5), (y(0) + y(100)) / 2, { tam: 42, cor: P.amarelo });
  // pote com o mesmo nível
  ctx.save(); ctx.translate(182, BASE); poteDe(ctx, 240, H, { nivel: g / MAX, rotulo: null, t }); ctx.restore();
  ctx.save(); ctx.setLineDash([6, 16]); ctx.globalAlpha = 0.8; traco(ctx, [[302, y(g)], [x(d), y(g)]], 6, P.creme); ctx.restore();
  // o risco
  const yr = y(400), bate = Math.max(lt > p1 ? pulse(lt, p1, 0.18) : 0, lt > p2 ? pulse(lt, p2, 0.18) : 0);
  traco(ctx, [[44, yr + 3], [130, yr - 4], [240, yr + 3], [324, yr]], 18 + bate * 12, P.vermelho); ctx.save(); ctx.setLineDash([26, 18]); traco(ctx, [[324, yr], [x(13.2), yr]], 9 + bate * 8, P.vermelho); ctx.restore();
  caixa(ctx, 92, yr + 22, 180, 66, 20, P.vermelho); texto(ctx, "400 g", 182, yr + 56, { tam: 46, cor: P.branco, fonte: FONTE.titulo, max: 156 });
  elipse(ctx, x(d), y(g), 22, 22, P.amarelo); elipse(ctx, x(d), y(g), 11, 11, P.marinho);
  for (const [ini, tp, te] of [[3, p1, e1], [9, p2, e2]]) {
    surge(ctx, x(ini) + 42, yr - 112, entra(lt, tp), () => { elipse(ctx, 0, 0, 74, 74, P.amarelo); poli(ctx, [[-46, 46], [-34, 92], [-4, 66]], P.amarelo); celular(ctx); });
    if (lt > tp + 0.2) { const a = clamp((d - ini) / 3); ctx.save(); ctx.globalAlpha = 1 - clamp((lt - te - 0.5) / 0.3); caminhao(ctx, x(ini) + a * 3 * DIA - 60 * a + 10, y(0) - 4, 0.66, t, a < 1); ctx.restore(); }
  }
}
