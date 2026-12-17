// Caderno de contas, com o lápis escrevendo. { x, y, escala, titulo, linhas: [["faz por", "R$ 1"], …], marcos: [entra, linha 1, linha 2…] }
import { P } from "../paleta.mjs";
import { caixa, texto, surge, entra, some, traco, poli, elipse, FONTE } from "../desenho.mjs";
import { prog, ease } from "../../util.mjs";
import { desenharSonho } from "../personagem.mjs";
export function desenhar(ctx, o, lt, t) {
  const [a = 0, ...ms] = o.marcos ?? [], k = entra(lt, a, 0.4) * some(lt, o.ate);
  surge(ctx, o.x ?? 320, o.y ?? 880, k * (o.escala ?? 1), () => {
    ctx.rotate(-0.05 + Math.sin(t * 1.5) * 0.008 - (1 - Math.min(1, k)) * 0.5);
    caixa(ctx, -272, -318, 560, 668, 30, P.sombra); caixa(ctx, -280, -330, 560, 660, 30, P.azul); caixa(ctx, -262, -312, 524, 624, 18, P.branco);
    for (let y = -130; y < 300; y += 70) caixa(ctx, -262, y, 524, 4, 0, P.ceuClaro);
    for (let i = 0; i < 9; i++) { elipse(ctx, -216 + i * 54, -288, 10, 10, P.azul); traco(ctx, [[-216 + i * 54, -346], [-216 + i * 54, -290]], 9, P.metalEscuro); }
    desenharSonho(ctx, 0, -190, 1.7);
    let lapis = null;
    (o.linhas ?? []).forEach(([rot, val, cor], i) => {
      const t0 = ms[i] ?? 0, q = prog(lt, t0, t0 + 0.45, ease.linear), y = -22 + i * 176;
      if (q <= 0) return;
      ctx.save(); ctx.beginPath(); ctx.rect(-262, y - 80, 524 * q, 170); ctx.clip();
      texto(ctx, rot, -232, y + 4, { tam: 44, cor: P.tinta, alinha: "left", peso: 700 }); texto(ctx, val, 236, y, { tam: 86, cor: P[cor ?? "tinta"], fonte: FONTE.titulo, alinha: "right" });
      ctx.restore();
      if (q < 1) lapis = [-262 + 430 * q, y + 30 + Math.sin(lt * 40) * 22];
      else if (i === ms.length - 1) lapis = [-120, y + 92, 1.5];   // pronto: o lápis descansa embaixo da conta
    });
    if (lapis) { ctx.save(); ctx.translate(lapis[0], lapis[1]); ctx.rotate(lapis[2] ?? 0.6); poli(ctx, [[0, 0], [-16, -40], [16, -40]], P.madeiraClara); poli(ctx, [[0, 0], [-6, -15], [6, -15]], P.tinta); caixa(ctx, -16, -190, 32, 152, 0, P.amarelo); caixa(ctx, -16, -190, 11, 152, 0, P.laranja); caixa(ctx, -16, -206, 32, 18, 0, P.metal); caixa(ctx, -16, -232, 32, 28, 10, P.rosa); ctx.restore(); }
  });
}
