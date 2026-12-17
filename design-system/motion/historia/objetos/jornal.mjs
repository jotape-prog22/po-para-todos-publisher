// Jornal que chega girando, com o Léo de jornaleiro na foto. { y, nome, manchete: [l1, l2], linha, marcos: [entra, manchete, foto] }
import { P } from "../paleta.mjs";
import { ELENCO } from "../elenco.mjs";
import { desenharPersonagem } from "../personagem.mjs";
import { caixa, texto, surge, entra, vertical, elipse, FONTE } from "../desenho.mjs";
import { prog, ease, TAU } from "../../util.mjs";
export function desenhar(ctx, o, lt, t) {
  const [a = 0, b = 0.6, c = 1] = o.marcos ?? [], q = prog(lt, a, a + 0.6, ease.outCubic);
  if (q <= 0) return;
  ctx.save(); ctx.translate(540, o.y ?? 872); ctx.rotate(-0.045 - (1 - q) * TAU * 1.5 + Math.sin(t * 1.3) * 0.006); const e = 0.08 + 0.92 * q; ctx.scale(e, e);
  caixa(ctx, -452, -476, 930, 990, 8, P.sombra); caixa(ctx, -465, -495, 930, 990, 8, P.areia); caixa(ctx, -465, -495, 922, 982, 8, P.creme);
  texto(ctx, o.nome ?? "DIÁRIO DA PO", 0, -424, { tam: 78, cor: P.tinta, fonte: FONTE.titulo, max: 840 });
  caixa(ctx, -425, -374, 850, 7, 0, P.tinta); caixa(ctx, -425, -360, 850, 3, 0, P.tinta);
  (o.manchete ?? []).forEach((s, i) => { const k = entra(lt, b + i * 0.16); surge(ctx, 0, -278 + i * 138, k, () => texto(ctx, s, 0, 0, { tam: i ? 150 : 108, cor: i ? P.vermelho : P.tinta, fonte: FONTE.titulo, max: 850 })); });
  // foto
  ctx.save(); ctx.beginPath(); ctx.rect(-425, -44, 560, 420); ctx.clip();
  ctx.fillStyle = vertical(ctx, -44, 376, P.ceu, P.ceuClaro); ctx.fillRect(-425, -44, 560, 420);
  for (let i = 0; i < 5; i++) caixa(ctx, -440 + i * 124, 150 - ((i * 67) % 90), 112, 300, 6, [P.predio, P.predio3, P.predio2][i % 3]);
  const k = entra(lt, c, 0.36);
  desenharPersonagem(ctx, ELENCO.leo, { x: -240, y: 640 + (1 - k) * 500, escala: 0.92, pose: "acenar", humor: "rindo", olha: 0.4 }, lt, t, 0);
  for (let i = 0; i < 9; i++) { const x = 30 + (i % 2) * 8, y = 344 - i * 30, kp = entra(lt, c + 0.15 + i * 0.05); if (kp <= 0) continue; caixa(ctx, x - 92, y - (1 - Math.min(1, kp)) * 400, 184, 26, 6, i % 2 ? P.calcada : P.branco); caixa(ctx, x - 92, y + 20 - (1 - Math.min(1, kp)) * 400, 184, 6, 3, P.metalEscuro); }
  ctx.restore();
  ctx.strokeStyle = P.tinta; ctx.lineWidth = 6; ctx.strokeRect(-425, -44, 560, 420);
  // coluna de texto
  ctx.save(); ctx.globalAlpha *= 0.35; for (let i = 0; i < 12; i++) caixa(ctx, 160, -36 + i * 35, i % 5 === 4 ? 170 : 262, 15, 7, P.tinta); ctx.restore();
  texto(ctx, o.linha ?? "Quantos comprar hoje?", 0, 432, { tam: 58, cor: P.tinta, max: 850 });
  ctx.restore();
}
