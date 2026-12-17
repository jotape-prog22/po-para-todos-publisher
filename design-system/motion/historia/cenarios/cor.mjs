// Fundo de cor para os quadros explicativos: chapado, com formas grandes girando devagar.
import { P } from "../paleta.mjs";
import { elipse } from "../desenho.mjs";
import { TAU } from "../../util.mjs";
export function desenhar(ctx, t, { cor = "azulEscuro" } = {}) {
  ctx.fillStyle = P[cor]; ctx.fillRect(-400, -400, 1880, 2720);
  ctx.save(); ctx.globalAlpha = 0.07;
  for (let i = 0; i < 4; i++) { const a = t * 0.07 + (i * TAU) / 4; elipse(ctx, 540 + Math.cos(a) * 560, 960 + Math.sin(a) * 820, 330, 330, P.branco); }
  ctx.restore();
}
