// Cartões de projetos, cada um com o seu Gantt em miniatura; a barra mais comprida é o "feijão" daquele projeto.
// { y, marcos: [destaque], cartoes: [{ em, nome, icone: "obra" | "mudanca" | "tcc", barras: [[início, duração], …], feijao: 1, rotulo }] } (início e duração de 0 a 1)
import { P } from "../paleta.mjs";
import { caixa, texto, elipse, traco, poli, surge, entra, FONTE } from "../desenho.mjs";
import { prog, ease, clamp } from "../../util.mjs";
import { grao } from "./panela.mjs";

const ICONES = {
  obra(ctx) { for (let l = 0; l < 3; l++) for (let c = 0; c < 2 + (l % 2); c++) caixa(ctx, -66 + c * 46 + (l % 2 ? -0 : 22), 14 - l * 28 + 12, 42, 24, 4, l % 2 ? P.predio2 : P.tomate); ctx.fillStyle = P.amarelo; ctx.beginPath(); ctx.arc(4, -46, 36, Math.PI, 0); ctx.fill(); caixa(ctx, -44, -50, 96, 12, 6, P.laranja); },
  mudanca(ctx) { caixa(ctx, -70, -48, 92, 80, 8, P.laranja); caixa(ctx, 24, -20, 48, 52, 8, P.azul); caixa(ctx, 38, -12, 28, 22, 4, P.ceuClaro); for (const x of [-42, 40]) { elipse(ctx, x, 36, 17, 17, P.tinta); elipse(ctx, x, 36, 7, 7, P.metal); } caixa(ctx, -50, -32, 52, 34, 4, P.madeiraClara); traco(ctx, [[-24, -32], [-24, 0]], 6, P.madeira); },
  tcc(ctx) { caixa(ctx, -44, -34, 88, 84, 8, P.azulEscuro); caixa(ctx, -32, -26, 70, 70, 4, P.branco); for (let i = 0; i < 4; i++) caixa(ctx, -22, -8 + i * 13, i === 3 ? 30 : 50, 6, 3, P.metalEscuro); poli(ctx, [[0, -78], [62, -50], [0, -22], [-62, -50]], P.tinta); traco(ctx, [[46, -50], [50, -12]], 5, P.amarelo); elipse(ctx, 50, -8, 7, 10, P.amarelo); },
};

export function desenhar(ctx, o, lt, t) {
  const y0 = o.y ?? 760, [d = 99] = o.marcos ?? [], X0 = -150, W = 590;
  o.cartoes.forEach((c, i) => {
    const k = entra(lt, c.t, 0.36), q = d + i * 0.16, e = prog(lt, q, q + 0.25), bate = clamp(1 - Math.abs(lt - q - 0.15) / 0.15);
    surge(ctx, 540, y0 + i * 238, k, () => {
      ctx.rotate((i % 2 ? 1 : -1) * (0.012 + bate * 0.012)); ctx.scale(1 + bate * 0.04, 1 + bate * 0.04);
      caixa(ctx, -480, -98, 960, 224, 36, P.sombra); caixa(ctx, -480, -112, 960, 224, 36, P.branco); caixa(ctx, -480, -112, 290, 224, [36, 0, 0, 36], P.ceuClaro);
      ctx.save(); ctx.translate(-335, -14); ctx.scale(1.15, 1.15); ICONES[c.icone](ctx); ctx.restore();
      texto(ctx, c.nome, -335, 78, { tam: 44, cor: P.marinho, fonte: FONTE.titulo, max: 264 });
      c.barras.forEach(([ini, dur], j) => {
        const f = j === (c.feijao ?? 1), g = prog(lt, c.t + 0.16 + j * 0.1, c.t + 0.6 + j * 0.1, ease.outCubic), h = f ? 78 : 40, y = [-92, -38, 54][j], x = X0 + ini * W;
        if (g <= 0) return;
        ctx.globalAlpha = f ? 1 : 1 - 0.5 * e;
        if (f && e > 0) caixa(ctx, x - 8, y - 8, dur * W * g + 16, h + 16, 28, P.amarelo);
        caixa(ctx, x, y, Math.max(h, dur * W * g), h, 20, f ? P.feijao : P.metal);
        if (f) texto(ctx, c.rotulo, x + 26, y + h / 2 + 2, { tam: 42, cor: P.branco, alinha: "left", max: dur * W - 110 });
        ctx.globalAlpha = 1;
        if (f) surge(ctx, x + dur * W - 34, y + h / 2, entra(lt, q), () => { elipse(ctx, 0, 0, 52, 52, P.amarelo); grao(ctx, -2, 2, 1.2, Math.sin(t * 5 + i) * 0.25 - 0.2); });
      });
    });
  });
}
