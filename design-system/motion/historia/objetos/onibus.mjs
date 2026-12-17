// Ônibus de lado. { x, y (chão), escala, cor, linha, percurso: [{ em, x, dur }] }
import { P } from "../paleta.mjs";
import { elipse, caixa, texto } from "../desenho.mjs";
import { prog, ease, lerp } from "../../util.mjs";
export function onibusDe(ctx, x, y, e, cor = "vermelho", linha = "PO 10", giro = 0, t = 0) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 22) * 1.4); ctx.scale(e, e);
  elipse(ctx, 0, 4, 330, 18, P.sombra);
  caixa(ctx, -320, -300, 640, 262, 44, P[cor]); caixa(ctx, -320, -150, 640, 26, 0, P.branco);
  for (let i = 0; i < 4; i++) { caixa(ctx, -292 + i * 116, -268, 102, 96, 16, P.ceuClaro); }
  caixa(ctx, 176, -268, 124, 120, 18, P.ceuClaro); caixa(ctx, 94 + 80, -268, 4, 226, 0, "rgba(0,0,0,.12)");
  caixa(ctx, 150, -334, 160, 46, 12, P.tinta); texto(ctx, linha, 230, -310, { tam: 30, cor: P.sol });
  elipse(ctx, 304, -84, 14, 18, P.sol);
  for (const rx of [-196, 190]) { elipse(ctx, rx, -38, 56, 56, P.tinta); elipse(ctx, rx, -38, 27, 27, P.metal); ctx.save(); ctx.translate(rx, -38); ctx.rotate(giro); caixa(ctx, -4, -26, 8, 52, 2, P.metalEscuro); ctx.restore(); }
  ctx.restore();
}
export function desenhar(ctx, o, lt, t) {
  let x = o.x ?? -500, vel = 0;
  for (const p of o.percurso ?? []) { const k = prog(lt, p.t, p.t + (p.dur ?? 1), ease[p.curva ?? "outCubic"]); if (k > 0 && k < 1) vel = 1; x = lerp(x, p.x, k); }
  onibusDe(ctx, x, o.y ?? 1800, o.escala ?? 1, o.cor, o.linha, x / 56, vel ? t : 0);
}
