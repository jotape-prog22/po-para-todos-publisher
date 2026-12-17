// Linha do tempo dos ônibus: intervalos (min) em escala, e gente caindo em horários sorteados.
// { y, intervalos: [5,15,5,15], marcos: [linha, rótulos, chuva, contagem, muda], pessoas: 20, destaque: true }
// Com `de: [10,10,10,10]`, os intervalos começam em `de` e deslizam até `intervalos` no marco `muda` (o ônibus embola ou é segurado à vista).
import { P } from "../paleta.mjs";
import { caixa, texto, surge, entra, elipse, traco, FONTE } from "../desenho.mjs";
import { onibusDe } from "./onibus.mjs";
import { prog, ease, lerp, clamp } from "../../util.mjs";
export function desenhar(ctx, o, lt, t) {
  const [a = 0, b = 0.6, c = null, d = null, e = 0] = o.marcos ?? [], fim = o.intervalos ?? [5, 15, 5, 15];
  const km = o.de ? prog(lt, e, e + 0.8, ease.inOutCubic) : 1, gs = o.de ? fim.map((g, i) => lerp(o.de[i], g, km)) : fim;
  const total = gs.reduce((s, g) => s + g, 0), X0 = 70, X1 = 1010, ALT = o.altura ?? 270, y = o.y ?? 1120, px = (m) => X0 + ((X1 - X0) * m) / total;
  const k = prog(lt, a, a + 0.5, ease.outCubic);
  let m = 0;
  gs.forEach((g, i) => {
    const x0 = px(m), x1 = px(m + g), grande = g === Math.max(...gs) && Math.max(...gs) - Math.min(...gs) > 4;
    const kb = entra(lt, b + i * 0.12);
    if (kb > 0) {
      ctx.globalAlpha = clamp(kb) * (d != null && !grande ? 1 - 0.45 * prog(lt, d, d + 0.3) : 1);
      caixa(ctx, x0 + 9, y - ALT * Math.min(kb, 1.1), Math.max(0, x1 - x0 - 18), ALT * Math.min(kb, 1.1), 26, grande ? P.laranja : P.verde);
      texto(ctx, `${Math.round(g)}`, (x0 + x1) / 2, y - ALT * 0.6, { tam: grande ? 150 : lerp(76, 110, clamp((g - 5) / 5)), cor: P.branco, fonte: FONTE.titulo });
      texto(ctx, "min", (x0 + x1) / 2, y - ALT * 0.21, { tam: grande ? 50 : 36, cor: P.branco });
      ctx.globalAlpha = 1;
    }
    m += g;
  });
  traco(ctx, [[X0, y], [lerp(X0, X1, k), y]], 14, P.branco);
  m = 0;
  [0, ...gs].forEach((g, i) => { m += g; const ke = prog(lt, a + i * 0.09, a + i * 0.09 + 0.55, (v) => ease.outBack(v, 1.2)); if (ke > 0) { const x = lerp(-300, px(m), ke); onibusDe(ctx, x, y + 138, 0.27, i % 2 ? "vermelho" : "azul", "PO 10", x / 12, t); } });
  if (c != null) {
    const n = o.pessoas ?? 20, cores = [P.amarelo, P.rosa, P.ceu, P.verdeSuave];
    const pilha = {};
    for (let i = 0; i < n; i++) {
      // horários espalhados por igual (sequência áurea): a proporção em cada buraco é a verdadeira
      const min = ((i * 0.61803398875 + 0.31) % 1) * total, t0 = c + i * 0.085;
      if (lt < t0) continue;
      const x = clamp(px(min), X0 + 34, X1 - 34), col = Math.round(x / 58), nv = (pilha[col] = (pilha[col] ?? -1) + 1);
      const q = prog(lt, t0, t0 + 0.45, ease.inQuad), chao = y - ALT - 12 - nv * 104, yy = lerp(-120, chao, q), am = q >= 1 ? Math.max(0, 1 - (lt - t0 - 0.45) * 5) : 0;
      ctx.save(); ctx.translate(x, yy); ctx.scale(1 + am * 0.25, 1 - am * 0.25);
      caixa(ctx, -24, -46, 48, 50, 20, cores[i % 4]); elipse(ctx, 0, -68, 23, 23, "#8D5A3B"); ctx.restore();
    }
  }
}
