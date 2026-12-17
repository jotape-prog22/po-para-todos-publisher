// Todas as malas possíveis: 16 com quatro coisas; depois o campo se abre até 2 elevado a 40.
// { marcos: [entra, começa a testar, abre o campo] }
import { P } from "../paleta.mjs";
import { elipse, caixa, traco, texto, surge, entra, FONTE } from "../desenho.mjs";
import { prog, ease, lerp } from "../../util.mjs";
import { COISAS, coisaDe, espacos } from "./bagagem.mjs";
import { xis, certo } from "./trocas.mjs";

const Q = ["violao", "casaco", "tenis", "toalha"];
export const MALAS = Array.from({ length: 16 }, (_, m) => { const tem = Q.filter((_, i) => m & (1 << i)); return { tem, peso: tem.reduce((s, q) => s + espacos(q), 0), nota: tem.reduce((s, q) => s + COISAS[q].nota, 0) }; });
const MELHOR = MALAS.reduce((b, m, i) => (m.peso <= 10 && m.nota > MALAS[b].nota ? i : b), 0);
const milhar = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

function mala(ctx, m, estado, premio) {   // 226 × 188, centrada. estado: 0 por testar, 1 testada
  const passa = m.peso > 10; caixa(ctx, -30, -92, 60, 26, 10, P.marinho);
  if (premio > 0) caixa(ctx, -119, -83, 238, 178, 40, P.amarelo); caixa(ctx, -107, -72, 214, 156, 30, estado && passa ? P.metalEscuro : P.tomate); caixa(ctx, -96, -61, 192, 134, 22, estado && passa ? P.metal : P.creme);
  ctx.save(); ctx.globalAlpha *= estado && passa ? 0.45 : 1;
  m.tem.forEach((q) => { const i = Q.indexOf(q), c = COISAS[q], e = [0.19, 0.19, 0.25, 0.22][i]; ctx.save(); ctx.translate([-48, 46, -46, 46][i], [-28, -28, 36, 36][i]); ctx.scale(e, e); coisaDe(ctx, q); ctx.restore(); }); ctx.restore();
}

export function desenhar(ctx, o, lt, t) {
  const [a, b, c] = o.marcos, z = prog(lt, c, c + 1.5, ease.inOutCubic), passo = Math.min(0.12, (c - b - 0.8) / 16);
  if (z < 1) {
    const s = Math.exp(lerp(0, Math.log(0.16), z)); ctx.save(); ctx.globalAlpha *= 1 - prog(z, 0.55, 0.95); ctx.translate(540, 880); ctx.scale(s, s);
    MALAS.forEach((m, i) => {
      const x = ((i % 4) - 1.5) * 246, y = (Math.floor(i / 4) - 1.5) * 218, tt = b + i * passo, feito = lt > tt, fim = b + 16 * passo, premio = i === MELHOR ? entra(lt, fim, 0.3) : 0;
      surge(ctx, x, y, entra(lt, a + i * 0.025), () => {
        const p = premio ? 1 + 0.07 * premio + 0.03 * Math.sin(t * 8) : 1; ctx.scale(p, p); if (feito && lt < tt + passo * 1.5) { ctx.save(); ctx.globalAlpha *= 0.8; caixa(ctx, -117, -81, 234, 174, 38, P.branco); ctx.restore(); }
        mala(ctx, m, feito, premio); if (feito && m.peso > 10) xis(ctx, 0, 8, 40, entra(lt, tt, 0.2)); else if (feito) surge(ctx, 72, 66, entra(lt, tt, 0.2), () => { caixa(ctx, -46, -28, 92, 56, 28, premio > 0 ? P.verde : P.marinho); texto(ctx, String(m.nota), 0, 2, { tam: 40, cor: P.branco, fonte: FONTE.titulo }); });
      });
    }); ctx.restore();
  }
  if (z > 0) {   // o campo: malinhas que encolhem e enchem a tela
    const l = Math.exp(lerp(Math.log(246), Math.log(37), z)), nx = Math.ceil(600 / l), ny = Math.ceil(1250 / (l * 0.886));
    ctx.save(); ctx.globalAlpha *= prog(z, 0.2, 0.7);
    for (let i = -nx; i < nx; i++) for (let j = -ny; j < ny; j++) { const x = 540 + (i + 0.5) * l, y = 880 + (j + 0.5) * l * 0.886; if (y < -40 || y > 1960) continue; const q = (i * 7 + j * 13 + 700) % 11, cor = [P.tomate, P.laranja, P.azul, P.rosa][((i * 3 + j * 5) % 4 + 4) % 4]; caixa(ctx, x - l * 0.1, y - l * 0.36, l * 0.2, l * 0.14, l * 0.05, P.marinho); caixa(ctx, x - l * 0.41, y - l * 0.27, l * 0.82, l * 0.58, l * 0.12, cor); if (q < 3) caixa(ctx, x - l * 0.3, y - l * 0.02, l * 0.6, l * 0.08, 0, P.creme); }
    ctx.restore();
    const n = Math.round(lerp(4, 40, prog(lt, c + 0.1, c + 1.5, ease.inOutQuad))), total = milhar(2 ** n);
    surge(ctx, 540, 880, entra(lt, c, 0.35), () => {
      caixa(ctx, -506, -206, 1012, 424, 64, P.marinho); caixa(ctx, -490, -190, 980, 392, 52, P.branco); caixa(ctx, -490, -190, 980, 132, 52, P.azul); caixa(ctx, -490, -110, 980, 52, 0, P.azul);
      texto(ctx, `${n} coisas`, 0, -120, { tam: 84, cor: P.branco, fonte: FONTE.titulo }); texto(ctx, total, 0, 44, { tam: 150, cor: P.vermelho, fonte: FONTE.titulo, max: 900 }); texto(ctx, "malas possíveis", 0, 148, { tam: 56, cor: P.marinho });
    });
  }
}
