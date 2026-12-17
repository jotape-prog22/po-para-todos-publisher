// Quantos dias o sonho dá: a conta em cima e quatro folhas de calendário embaixo (o último acaba).
// { marcos: [folhas entram, conta, resultado, dia 1, dia 2, dia 3, dia 4], conta, resultado, rotulo }
import { P } from "../paleta.mjs";
import { caixa, texto, surge, entra, elipse, traco, FONTE } from "../desenho.mjs";
import { prog, ease, hash } from "../../util.mjs";
import { desenharSonho } from "../personagem.mjs";
export function desenhar(ctx, o, lt, t) {
  const [a = 0, b = 0.4, c = 1, ...ds] = o.marcos ?? [];
  const kc = entra(lt, b), kr = entra(lt, c, 0.4);
  surge(ctx, 540, 372, kc, () => texto(ctx, o.rotulo ?? "falta ÷ (falta + sobra)", 0, 0, { tam: 52, cor: P.ceuClaro }));
  surge(ctx, 366, 484, kc, () => texto(ctx, o.conta ?? "3 ÷ (3 + 1) =", 0, 0, { tam: 104, cor: P.branco, fonte: FONTE.titulo, max: 570 }));
  surge(ctx, 840, 480, kr, () => { caixa(ctx, -164, -78, 328, 156, 38, P.amarelo); texto(ctx, o.resultado ?? "75%", 0, 6, { tam: 136, cor: P.marinho, fonte: FONTE.titulo, max: 300 }); });
  for (let i = 0; i < 4; i++) {
    const x = 296 + (i % 2) * 488, y = 786 + Math.floor(i / 2) * 378, k = entra(lt, a + i * 0.1), m = ds[i] ?? 99, km = entra(lt, m), tem = i < 3, feito = lt >= m;
    const treme = !tem && feito ? Math.sin(lt * 60) * 12 * (1 - prog(lt, m, m + 0.4)) : 0;
    surge(ctx, x + treme, y, k, () => {
      ctx.rotate((hash(i, 4) - 0.5) * 0.05);
      caixa(ctx, -222, -164, 460, 350, 30, P.sombra); caixa(ctx, -230, -174, 460, 350, 30, P.branco);
      const cor = feito ? (tem ? P.verde : P.vermelho) : P.azul; caixa(ctx, -230, -174, 460, 92, 30, cor); caixa(ctx, -230, -120, 460, 38, 0, cor);
      texto(ctx, `DIA ${i + 1}`, 0, -124, { tam: 54, cor: P.branco, fonte: FONTE.titulo });
      for (const l of [-130, 130]) caixa(ctx, l - 9, -202, 18, 52, 9, P.metalEscuro);
      elipse(ctx, tem ? -62 : 0, 122, tem ? 142 : 190, 20, P.metal); elipse(ctx, tem ? -62 : 0, 117, tem ? 116 : 160, 12, P.azulejo);
      if (tem) [[-110, 88], [-14, 88], [-62, 32]].forEach(([sx, sy], j) => surge(ctx, sx, sy, entra(lt, m - 0.16 + j * 0.06), () => desenharSonho(ctx, 0, 0, 1.06)));
      else if (km > 0) surge(ctx, 0, 24, km, () => { ctx.rotate(-0.07); texto(ctx, "ACABOU", 0, 0, { tam: 92, cor: P.vermelho, fonte: FONTE.titulo, max: 400 }); });
      else texto(ctx, "?", 0, 28, { tam: 120, cor: P.metal, fonte: FONTE.titulo });
      if (tem && km > 0) surge(ctx, 150, 26, km, () => { elipse(ctx, 0, 0, 58, 58, P.verde); traco(ctx, [[-26, 2], [-7, 22], [28, -20]], 16, P.branco); });
    });
  }
}
