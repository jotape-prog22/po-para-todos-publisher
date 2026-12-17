// O gargalo, ao pé da letra: garrafa de cabeça para baixo cheia de pães, e só um passa por vez.
// { x, y (a boca da garrafa), escala, paes: 22, marcos: [cai o primeiro], rotulo }
import { P } from "../paleta.mjs";
import { caixa, elipse, texto, traco, FONTE } from "../desenho.mjs";
import { hash } from "../../util.mjs";
import { paozinho } from "./forno.mjs";
export function desenhar(ctx, o, lt, t) {
  ctx.save(); ctx.translate(o.x ?? 540, o.y ?? 700); ctx.scale(o.escala ?? 1, o.escala ?? 1);
  const forma = () => { ctx.beginPath(); ctx.moveTo(-46, 0); ctx.lineTo(-46, -120); ctx.bezierCurveTo(-46, -190, -210, -190, -210, -290); ctx.lineTo(-210, -560); ctx.quadraticCurveTo(-210, -600, -170, -600); ctx.lineTo(170, -600); ctx.quadraticCurveTo(210, -600, 210, -560); ctx.lineTo(210, -290); ctx.bezierCurveTo(210, -190, 46, -190, 46, -120); ctx.lineTo(46, 0); ctx.closePath(); };
  ctx.fillStyle = P.ceuClaro; ctx.save(); ctx.globalAlpha = 0.35; forma(); ctx.fill(); ctx.restore();
  ctx.save(); forma(); ctx.clip();
  const l = [[0, -34], [0, -96], [-36, -160], [44, -168], [-100, -214], [0, -214], [100, -216]];
  for (let k = 0; k < 4; k++) for (let c = 0; c < 4; c++) l.push([-156 + c * 104 + (k % 2) * 22 - 10, -268 - k * 58]);
  l.slice(0, o.paes ?? 23).forEach(([x, y], i) => paozinho(ctx, x + (hash(i, 2) - 0.5) * 12, y, 0.86, { giro: i < 2 ? 0.1 : (hash(i, 6) - 0.5) * 0.9 })); ctx.restore();
  ctx.strokeStyle = P.branco; ctx.lineWidth = 12; ctx.lineJoin = "round"; forma(); ctx.stroke();
  ctx.save(); ctx.globalAlpha = 0.6; traco(ctx, [[-176, -540], [-176, -330]], 16, P.branco); ctx.restore();
  caixa(ctx, -62, -26, 124, 34, 12, P.branco);
  const q = ((lt * 0.8) % 1); paozinho(ctx, 0, 44 + (o.parado ? 40 : q * 150), 0.86, { giro: -0.2 });
  if (o.rotulo) { traco(ctx, [[-250, -70], [-74, -70]], 10, P.amarelo); traco(ctx, [[-104, -94], [-74, -70], [-104, -46]], 10, P.amarelo); texto(ctx, o.rotulo, -266, -68, { tam: 54, cor: P.amarelo, fonte: FONTE.titulo, alinha: "right" }); }
  ctx.restore();
}
