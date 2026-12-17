// O forno da padaria, grande: { x, y (a base), escala, paes: 4, rotulo: "20 min", vapor: false }. É o gargalo: pouca coisa cabe e demora.
import { P } from "../paleta.mjs";
import { caixa, elipse, texto, traco, vertical, FONTE } from "../desenho.mjs";
import { vapor } from "./panela.mjs";
export function paozinho(ctx, x, y, e = 1, { cru = 0, giro = 0 } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(giro); ctx.scale(e, e);
  elipse(ctx, 0, 5, 62, 33, cru ? P.areia : P.massaEscura); elipse(ctx, 0, 0, 62, 29, cru ? P.creme : P.massa);
  ctx.save(); ctx.globalAlpha *= 0.5; elipse(ctx, -12, -12, 34, 9, cru ? P.branco : P.recheio, -0.1); ctx.restore();
  ctx.strokeStyle = cru ? P.areia : P.recheio; ctx.lineWidth = 9; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(-34, 3); ctx.quadraticCurveTo(0, -20, 34, -3); ctx.stroke();
  ctx.restore();
}
export function desenhar(ctx, o, lt, t) {
  ctx.save(); ctx.translate(o.x ?? 540, o.y ?? 1560); ctx.scale(o.escala ?? 1, o.escala ?? 1);
  elipse(ctx, 0, 4, 400, 24, P.sombra);
  for (const x of [-300, 300]) caixa(ctx, x - 26, -60, 52, 60, 8, P.tinta);
  caixa(ctx, -60, -980, 120, 220, 10, P.metalEscuro); caixa(ctx, -78, -800, 156, 26, 8, P.metal);
  caixa(ctx, -370, -780, 740, 730, 44, P.metalEscuro); caixa(ctx, -356, -768, 712, 706, 36, P.metal);
  caixa(ctx, -356, -768, 712, 150, [36, 36, 0, 0], P.vermelho); texto(ctx, o.nome ?? "FORNO", -226, -690, { tam: 74, cor: P.branco, fonte: FONTE.titulo, alinha: "left" });
  for (const [i, x] of [140, 226].entries()) { elipse(ctx, x, -692, 34, 34, P.tinta); traco(ctx, [[x, -692], [x + Math.sin(i + 0.6) * 24, -692 - Math.cos(i + 0.6) * 24]], 8, P.branco); }
  elipse(ctx, 306, -692, 20, 20, P.sol);
  // a janela: brilho quente e UMA assadeira só
  caixa(ctx, -306, -580, 612, 410, 34, P.tinta); ctx.fillStyle = vertical(ctx, -560, -190, P.feijao, P.laranja);
  ctx.beginPath(); ctx.roundRect(-284, -558, 568, 366, 22); ctx.fill();
  ctx.save(); ctx.globalAlpha = 0.35 + 0.08 * Math.sin(t * 4); elipse(ctx, 0, -200, 260, 60, P.sol); ctx.restore();
  for (const y of [-470, -300]) { for (let x = -260; x <= 260; x += 52) traco(ctx, [[x, y], [x, y + 8]], 5, P.metalEscuro); traco(ctx, [[-284, y], [284, y]], 8, P.metalEscuro); }
  const n = o.paes ?? 4; caixa(ctx, -246, -318, 492, 16, 8, P.metal);
  for (let i = 0; i < n; i++) paozinho(ctx, (i - (n - 1) / 2) * (460 / n), -350, 440 / n / 130, {});
  ctx.save(); ctx.globalAlpha = 0.16; ctx.fillStyle = P.branco; ctx.beginPath(); ctx.moveTo(-200, -558); ctx.lineTo(-90, -558); ctx.lineTo(-230, -192); ctx.lineTo(-284, -192); ctx.lineTo(-284, -330); ctx.fill(); ctx.restore();
  caixa(ctx, -250, -140, 500, 34, 17, P.metalEscuro); caixa(ctx, -250, -146, 500, 24, 12, P.branco);
  if (o.rotulo) { caixa(ctx, -150, -600, 300, 96, 22, P.marinho); texto(ctx, o.rotulo, 0, -550, { tam: 58, cor: P.amarelo, fonte: FONTE.titulo, max: 270 }); }
  if (o.vapor !== false) vapor(ctx, 0, -990, t, { e: 1.1, forca: 1 });
  ctx.restore();
}
