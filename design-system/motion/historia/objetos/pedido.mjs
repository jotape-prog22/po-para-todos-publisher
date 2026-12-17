// O pedido no celular, com duas perguntas: quanto? (certo) e quando? (errado). { x, y, marcos: [entra, quanto, quando] }
import { P } from "../paleta.mjs";
import { caixa, elipse, traco, texto, surge, entra, poli, FONTE } from "../desenho.mjs";
import { prog } from "../../util.mjs";
import { poteDe } from "./pote.mjs";
export function saco(ctx, x, y, e = 1) { ctx.save(); ctx.translate(x, y); ctx.scale(e, e); poli(ctx, [[-60, -150], [60, -150], [70, 0], [-70, 0]], P.madeira); caixa(ctx, -64, -176, 128, 34, 6, P.madeiraEscura); caixa(ctx, -50, -112, 100, 78, 12, P.creme); ctx.translate(0, -73); ctx.rotate(0.5); elipse(ctx, 0, 0, 30, 21, P.feijao); ctx.strokeStyle = P.massaEscura; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-26, 0); ctx.quadraticCurveTo(-8, -10, 0, 0); ctx.quadraticCurveTo(8, 10, 26, 0); ctx.stroke(); ctx.restore(); }
export function desenhar(ctx, o, lt, t) {
  const [a = 0, b = 1, c = 2] = o.marcos ?? [];
  surge(ctx, o.x ?? 740, o.y ?? 880, entra(lt, a, 0.36), () => {
    const tr = lt >= c ? Math.sin(lt * 60) * 10 * (1 - prog(lt, c, c + 0.4)) : 0; ctx.translate(tr, 0); ctx.rotate(0.025);
    caixa(ctx, -262, -412, 540, 850, 62, P.sombra); caixa(ctx, -270, -425, 540, 850, 62, P.tinta); caixa(ctx, -246, -400, 492, 800, 42, P.ceuClaro); caixa(ctx, -246, -400, 492, 104, [42, 42, 0, 0], P.verde); caixa(ctx, -60, -418, 120, 10, 5, P.asfalto);
    texto(ctx, "PEDIDO", 0, -344, { tam: 62, cor: P.branco, fonte: FONTE.titulo });
    [[b, -272, "Quanto?", "muito", P.verde], [c, 60, "Quando?", "no fim", P.vermelho]].forEach(([tm, y, per, , cor], i) => {
      const k = entra(lt, tm); caixa(ctx, -222, y, 444, 310, 30, P.branco);
      if (k > 0) { ctx.save(); ctx.globalAlpha = Math.min(1, k); ctx.strokeStyle = cor; ctx.lineWidth = 12; ctx.beginPath(); ctx.roundRect(-222, y, 444, 310, 30); ctx.stroke(); ctx.restore(); }
      texto(ctx, per, -196, y + 48, { tam: 54, cor: P.marinho, alinha: "left", fonte: FONTE.titulo });
      if (i === 0) saco(ctx, -96, y + 288, 1.08); else { ctx.save(); ctx.translate(-96, y + 288); poteDe(ctx, 140, 172, { nivel: 0, rotulo: "CAFÉ", tampa: false }); ctx.restore(); }
      surge(ctx, 110, y + 186, k, () => { elipse(ctx, 0, 0, 82, 82, cor); if (i === 0) traco(ctx, [[-36, 4], [-10, 30], [40, -26]], 24, P.branco); else { traco(ctx, [[-30, -30], [30, 30]], 24, P.branco); traco(ctx, [[30, -30], [-30, 30]], 24, P.branco); } });
    });
  });
}
