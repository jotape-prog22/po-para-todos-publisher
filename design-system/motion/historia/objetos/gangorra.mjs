// Gangorra que compara dois prejuízos em moedas de R$ 1: sobrou × faltou.
// { y (apoio), esquerda: { rotulo, moedas, valor }, direita: {…}, marcos: [entra, esquerda cai, direita cai, destaque, cartão esquerdo?, cartão direito?], ate }
import { P } from "../paleta.mjs";
import { caixa, texto, poli, surge, entra, some, elipse, FONTE } from "../desenho.mjs";
import { prog, ease, clamp, TAU } from "../../util.mjs";
import { desenharSonho } from "../personagem.mjs";
const MOEDA = 78, BRACO = 262;
function moeda(ctx, y) { caixa(ctx, -118, y - MOEDA + 4, 236, MOEDA - 4, 24, P.massaEscura); caixa(ctx, -118, y - MOEDA + 4, 236, MOEDA - 18, 24, P.amarelo); caixa(ctx, -98, y - MOEDA + 12, 196, 8, 4, P.recheio); texto(ctx, "R$ 1", 0, y - MOEDA / 2 - 1, { tam: 40, cor: P.massaEscura, fonte: FONTE.titulo }); }
function silhueta(ctx, y) { ctx.save(); ctx.translate(0, y); ctx.strokeStyle = P.branco; ctx.lineWidth = 8; ctx.lineCap = "round"; ctx.setLineDash([20, 17]); ctx.beginPath(); ctx.ellipse(0, 0, 92, 62, 0, 0, TAU); ctx.stroke(); ctx.restore(); texto(ctx, "?", 0, y + 4, { tam: 84, cor: P.branco, fonte: FONTE.titulo }); }
export function desenhar(ctx, o, lt) {
  const [a = 0, b = 0.4, c = 1, d = null, ce = null, cd = null] = o.marcos ?? [], y = o.y ?? 1180;
  const lados = [{ ...o.esquerda, s: -1, t0: b, tc: ce }, { ...o.direita, s: 1, t0: c, tc: cd }];
  const queda = 0.3, batida = (l) => l.t0 + queda + (l.moedas - 1) * 0.13;
  const peso = (l) => l.moedas * prog(lt, l.t0 + queda, batida(l) + 0.35, (v) => ease.outBack(v, 2.4));
  const k = entra(lt, a, 0.36) * some(lt, o.ate), ang = clamp((peso(lados[1]) - peso(lados[0])) * 6.2, -9, 13) * (TAU / 360);
  surge(ctx, 540, y, k, () => {
    poli(ctx, [[0, 0], [130, 170], [-130, 170]], P.azul); elipse(ctx, 0, 172, 250, 18, P.sombra); caixa(ctx, -170, 156, 340, 26, 13, P.metal);
    ctx.save(); ctx.rotate(ang); caixa(ctx, -478, -16, 956, 34, 17, P.madeiraEscura); caixa(ctx, -478, -20, 956, 22, 11, P.madeiraClara); ctx.restore();
    elipse(ctx, 0, 0, 24, 24, P.amarelo);
    for (const l of lados) {
      if (lt < l.t0) continue;
      ctx.save(); ctx.rotate(ang); ctx.translate(l.s * BRACO, -20);
      for (let i = 0; i < l.moedas; i++) { const q = prog(lt, l.t0 + i * 0.13, l.t0 + i * 0.13 + queda, ease.inQuad); if (q > 0) moeda(ctx, -i * MOEDA - (1 - q) * 1200); }
      // o sonho que sobrou salta quando o outro lado bate; do lado da falta, só o contorno
      const topo = -l.moedas * MOEDA, q = prog(lt, l.t0, l.t0 + queda, ease.inQuad), outro = lados.find((x) => x !== l), salto = Math.abs(Math.sin(Math.PI * prog(lt, batida(outro), batida(outro) + 0.5))) * 60 * (outro.moedas > l.moedas ? 1 : 0);
      if (l.s < 0) desenharSonho(ctx, 0, topo - 78 - (1 - q) * 1200 - salto, 1.95); else silhueta(ctx, topo - 80 - (1 - q) * 1200);
      ctx.restore();
      // cartão sempre em pé
      const ke = entra(lt, l.tc ?? batida(l) - 0.05), pul = d != null && l.moedas > outro.moedas ? Math.sin(Math.PI * prog(lt, d, d + 0.45)) * 0.14 : 0, forte = d != null && l.moedas > outro.moedas && lt >= d;
      surge(ctx, l.s * BRACO * Math.cos(ang), l.s * BRACO * Math.sin(ang) + topo - 290 - salto * 0.5, ke * (1 + pul), () => {
        caixa(ctx, -208, -104, 416, 224, 34, P.sombra); caixa(ctx, -208, -112, 416, 224, 34, forte ? P.amarelo : P.branco);
        poli(ctx, [[-28, 108], [28, 108], [0, 142]], forte ? P.amarelo : P.branco);
        texto(ctx, l.rotulo, 0, -58, { tam: 54, cor: P.tinta, fonte: FONTE.titulo }); texto(ctx, l.valor, 0, 36, { tam: 112, cor: P.vermelho, fonte: FONTE.titulo, max: 370 });
      });
    }
  });
}
