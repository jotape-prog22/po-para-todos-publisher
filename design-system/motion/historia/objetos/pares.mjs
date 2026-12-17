// 20 ÷ 2 = 10: vinte pessoas viram dez duplas, e cada dupla gasta um minuto. { marcos: [pessoas e "20", "÷ 2" e duplas, "= 10 min"], dur }
import { P } from "../paleta.mjs";
import { caixa, texto, elipse, surge, entra, traco, FONTE } from "../desenho.mjs";
import { prog, ease, pulse } from "../../util.mjs";
import { desenharFigurante } from "./fila.mjs";
export function desenhar(ctx, o, lt, t) {
  const [a = 0, b = 0.8, c = 1.6] = o.marcos ?? [], dur = o.dur ?? 1, T = { fonte: FONTE.titulo, cor: P.branco };
  const rot = (s, x, k) => surge(ctx, x, 360, k, () => texto(ctx, s, 0, 0, { tam: 42, cor: P.ceuClaro }));
  surge(ctx, 168, 478, entra(lt, a), () => texto(ctx, "20", 0, 0, { ...T, tam: 190 })); rot("na frente", 168, entra(lt, a + 0.1));
  surge(ctx, 342, 478, entra(lt, b - 0.25), () => texto(ctx, "÷", 0, -6, { ...T, tam: 130, cor: P.amarelo }));
  surge(ctx, 464, 478, entra(lt, b), () => texto(ctx, "2", 0, 0, { ...T, tam: 190 })); rot("por minuto", 464, entra(lt, b + 0.1));
  surge(ctx, 590, 478, entra(lt, c - 0.1), () => texto(ctx, "=", 0, -6, { ...T, tam: 120, cor: P.amarelo }));
  surge(ctx, 838, 462, entra(lt, c, 0.4), () => { const z = 1 + pulse(lt, c + 0.1, 0.12) * 0.1 * (lt > c + 0.1 ? 1 : 0); ctx.scale(z, z); caixa(ctx, -196, -112, 392, 232, 46, P.sombra); caixa(ctx, -196, -120, 392, 232, 46, P.amarelo); texto(ctx, "10", 0, -36, { ...T, tam: 160, cor: P.marinho }); texto(ctx, "minutos", 0, 66, { tam: 58, cor: P.marinho }); });
  for (let i = 0; i < 10; i++) {
    const x = 540 + ((i % 5) - 2) * 202, y = 800 + Math.floor(i / 5) * 352, kb = entra(lt, b + i * 0.03), t0 = c + (dur * i) / 10, aceso = lt >= t0;
    surge(ctx, x, y, kb, () => {
      caixa(ctx, -94, -142, 188, 318, 28, P.sombra); caixa(ctx, -94, -150, 188, 318, 28, aceso ? P.verde : P.azul);
      caixa(ctx, -86, -142, 172, 232, 22, aceso ? P.branco : P.ceuClaro);
      texto(ctx, `${i + 1} min`, 0, 130, { tam: 44, cor: P.branco, fonte: FONTE.titulo, max: 160 });
    });
    for (const l of [0, 1]) {
      const n = i * 2 + l, k = entra(lt, a + n * 0.02), junta = prog(lt, b, b + 0.3, ease.outBack), px = x + (l ? 1 : -1) * (50 - 8 * junta);
      surge(ctx, px, y + 78, k, () => desenharFigurante(ctx, n, { x: 0, y: aceso ? -Math.sin(Math.PI * prog(lt, t0, t0 + 0.28)) * 30 : 0, escala: 0.285, olha: l ? -0.4 : 0.4, humor: aceso ? "feliz" : "neutro", pose: aceso ? "comemora" : "parado" }, lt, t));
    }
    if (aceso) surge(ctx, x + 76, y - 136, entra(lt, t0, 0.25), () => { elipse(ctx, 0, 0, 28, 28, P.amarelo); traco(ctx, [[-12, 1], [-3, 10], [13, -9]], 8, P.marinho); });
  }
}
