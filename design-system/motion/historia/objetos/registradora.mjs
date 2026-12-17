// Caixa registradora sobre o balcão: { x, y (a base), escala, rotulo: "1", visor: "R$ 0" }
import { P } from "../paleta.mjs";
import { caixa, elipse, poli, texto, FONTE } from "../desenho.mjs";
export function desenhar(ctx, o) {
  ctx.save(); ctx.translate(o.x ?? 560, o.y ?? 1184); ctx.scale(o.escala ?? 1, o.escala ?? 1);
  elipse(ctx, 0, 2, 118, 10, P.sombra);
  caixa(ctx, -112, -64, 224, 64, 10, P.azulEscuro); caixa(ctx, -102, -54, 204, 44, 8, P.amarelo); texto(ctx, o.rotulo ?? "CAIXA", 0, -30, { tam: 38, cor: P.marinho, fonte: FONTE.titulo, max: 188 });
  poli(ctx, [[-104, -56], [104, -56], [84, -128], [-84, -128]], P.vermelho); poli(ctx, [[-104, -56], [-70, -56], [-56, -128], [-84, -128]], P.tomate);
  for (let l = 0; l < 3; l++) for (let c = 0; c < 5; c++) caixa(ctx, -58 + c * 25 + l * 1, -120 + l * 20, 17, 13, 4, c === 4 ? P.amarelo : P.branco);
  caixa(ctx, -9, -172, 18, 50, 4, P.metalEscuro); caixa(ctx, -84, -214, 168, 62, 12, P.tinta); texto(ctx, o.visor ?? "R$ 0", 0, -181, { tam: 38, cor: P.verdeSuave });
  ctx.restore();
}
