// A conta da corrida em etiquetas: o total grande se parte em uma etiqueta por pessoa, que voa para cima da janela de cada uma.
// { x, y, total: "R$ 36", parte: "R$ 12", alvos: [[x, y], …], marcos: [entra, divide] }
import { P } from "../paleta.mjs";
import { caixa, texto, elipse, surge, entra, some, poli, FONTE } from "../desenho.mjs";
import { prog, ease, lerp } from "../../util.mjs";
export function etiqueta(ctx, s, w, h, cor = P.branco, tinta = P.marinho, tam = 70) { caixa(ctx, -w / 2 - 10, -h / 2 - 10, w + 20, h + 24, 34, P.marinho); caixa(ctx, -w / 2, -h / 2, w, h, 26, cor); texto(ctx, s, 0, 3, { tam, cor: tinta, fonte: FONTE.titulo, max: w - 30 }); }
export function desenhar(ctx, o, lt, t) {
  const [a = 0, b = 1] = o.marcos ?? [], x = o.x ?? 540, y = o.y ?? 440, q = prog(lt, b, b + 0.3), fora = some(lt, o.ate);
  if (q < 1) surge(ctx, x, y, entra(lt, a) * (1 - ease.inCubic(q)) * fora, () => { ctx.rotate(-0.04 + Math.sin(t * 2) * 0.01); etiqueta(ctx, o.total, 640, 220, P.branco, P.marinho, 190); });
  (o.alvos ?? []).forEach(([ax, ay], i) => {
    const k = prog(lt, b + i * 0.08, b + i * 0.08 + 0.45, ease.outCubic); if (k <= 0) return;
    surge(ctx, lerp(x, ax, k), lerp(y, ay, k) - Math.sin(Math.PI * k) * 60 + (k >= 1 ? Math.sin(t * 3 + i) * 5 : 0), Math.min(1, 0.4 + k * 0.6) * fora, () => { poli(ctx, [[-26, 60], [26, 60], [0, 98]], P.marinho); etiqueta(ctx, o.parte, 244, 124, P.amarelo, P.marinho, 78); });
  });
}
