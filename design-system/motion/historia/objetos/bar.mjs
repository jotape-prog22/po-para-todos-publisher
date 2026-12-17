// O bar El Farol na quinta à noite: fachada, farol no letreiro e gente espremida na porta. { x, y (chão), escala }
import { P } from "../paleta.mjs";
import { caixa, elipse, poli, texto, FONTE } from "../desenho.mjs";
import { desenharFigurante } from "./fila.mjs";
export function desenhar(ctx, o, lt, t) {
  ctx.save(); ctx.translate(o.x ?? 540, o.y ?? 900); ctx.scale(o.escala ?? 1, o.escala ?? 1);
  elipse(ctx, 0, 4, 320, 20, P.sombra); caixa(ctx, -270, -430, 540, 430, 16, P.madeira); for (let k = 0; k < 7; k++) caixa(ctx, -262 + k * 76, -420, 68, 416, 4, P.madeiraClara);
  caixa(ctx, -292, -448, 584, 40, 12, P.madeiraEscura);
  for (const x of [-214, 104]) { caixa(ctx, x, -340, 110, 150, 10, P.madeiraEscura); caixa(ctx, x + 10, -330, 90, 130, 6, P.sol); }
  caixa(ctx, -92, -356, 184, 356, [60, 60, 0, 0], P.madeiraEscura); caixa(ctx, -76, -340, 152, 340, [48, 48, 0, 0], P.sol);
  ctx.save(); ctx.beginPath(); ctx.rect(-214, -330, 100, 130); ctx.rect(114, -330, 90, 130); ctx.rect(-76, -340, 152, 340); ctx.clip();
  [[3, -170, -120], [9, 160, -120], [7, 20, -60], [12, -30, 10]].forEach(([i, x, y]) => desenharFigurante(ctx, i, { x, y, escala: 0.36, olha: 0.3, pose: "comemora", humor: "feliz" }, lt, t)); ctx.restore();
  [[1, -250], [6, -165], [4, -82], [2, 0], [9, 84], [5, 168], [13, 250]].forEach(([i, x], k) => desenharFigurante(ctx, i, { x, y: 10 + (k % 2) * 22, escala: 0.36, olha: x > 0 ? -0.6 : 0.6, pose: ["comemora", "parado", "ombros", "cintura"][k % 4], humor: ["irritado", "surpreso", "cansado"][k % 3] }, lt, t));
  caixa(ctx, -216, -560, 432, 124, 26, P.marinho); caixa(ctx, -204, -548, 408, 100, 18, P.vermelho); texto(ctx, "EL FAROL", 26, -496, { tam: 62, cor: P.amarelo, fonte: FONTE.titulo, max: 300 });
  poli(ctx, [[-180, -456], [-140, -456], [-148, -520], [-172, -520]], P.branco); caixa(ctx, -174, -538, 28, 20, 4, P.amarelo); poli(ctx, [[-178, -536], [-142, -536], [-160, -552]], P.branco);
  ctx.restore();
}
