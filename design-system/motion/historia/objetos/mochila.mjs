// A mochila que enche com o melhor conjunto, enquanto o favorito fica de fora.
// { marcos: [entra, casaco, tênis, toalha, violão tenta, medalha] }
import { P } from "../paleta.mjs";
import { elipse, caixa, traco, texto, surge, entra, FONTE } from "../desenho.mjs";
import { prog, ease, lerp, pulse, clamp } from "../../util.mjs";
import { COISAS, coisaDe, violaoDe } from "./bagagem.mjs";
import { certo } from "./trocas.mjs";

const X = 400, Y = 1010;
export function desenhar(ctx, o, lt, t) {
  const [a, c1, c2, c3, v, m] = o.marcos, cai = [c1, c2, c3], bate = Math.max(...cai.map((c) => pulse(lt, c + 0.5, 0.1))), tenta = prog(lt, v, v + 0.45, ease.inOutCubic), volta = prog(lt, v + 0.45, v + 0.95, ease.outBack);
  const corpo = (frente) => surge(ctx, X, Y + 300, entra(lt, a, 0.4), () => {
    ctx.scale(1 + bate * 0.05, 1 - bate * 0.05); ctx.translate(0, -300);
    if (!frente) { traco(ctx, [[-70, -270], [-60, -350], [60, -350], [70, -270]], 30, P.marinho); caixa(ctx, -258, -280, 516, 590, 130, P.vermelho); elipse(ctx, 0, -190, 208, 66, P.marinho); return; }
    ctx.fillStyle = P.tomate; ctx.beginPath(); ctx.moveTo(-258, -170); ctx.quadraticCurveTo(0, -60, 258, -170); ctx.lineTo(258, 180); ctx.quadraticCurveTo(258, 310, 128, 310); ctx.lineTo(-128, 310); ctx.quadraticCurveTo(-258, 310, -258, 180); ctx.closePath(); ctx.fill();
    for (const l of [-1, 1]) caixa(ctx, l * 264 - 44, 60, 88, 210, 36, P.vermelho); caixa(ctx, -168, 60, 336, 210, 46, P.vermelho); traco(ctx, [[-140, 108], [140, 108]], 12, P.marinho); traco(ctx, [[96, 108], [96, 146]], 12, P.amarelo);
    const n = [[-42, 218], [46, 198], [12, 164]]; traco(ctx, [...n, n[0]], 8, P.amarelo); for (const p of n) elipse(ctx, ...p, 12, 12, P.amarelo);
  });
  corpo(false);
  ["casaco", "tenis", "toalha"].forEach((q, i) => {   // cada coisa vem do alto e afunda na boca da mochila
    const k = prog(lt, cai[i] - 0.1, cai[i] + 0.5, ease.inQuad); if (lt < cai[i] - 0.1) return;
    const xf = X + [-100, 12, 118][i], x = lerp(xf + [-120, 60, 170][i], xf, k), y = lerp(330, Y - [236, 222, 262][i], k); ctx.save(); ctx.translate(x, y); ctx.rotate(lerp(0.7, [-0.14, 0.06, 0.16][i], k)); ctx.scale(0.66, 0.66); coisaDe(ctx, q); ctx.restore();
  });
  corpo(true);
  // o violão: tenta entrar, bate e fica do lado de fora
  const px = [862, 470, 862], py = [1010, 640, 1010], pg = [-1.42, -0.8, -1.42], caiu = lt > v + 0.45, k = caiu ? volta : tenta, i = caiu ? 1 : 0;
  surge(ctx, lerp(px[i], px[i + 1], k), lerp(py[i], py[i + 1], k) - Math.sin(Math.PI * clamp(k)) * 150, entra(lt, a + 0.25), () => { ctx.rotate(lerp(pg[i], pg[i + 1], k) + (volta >= 1 ? Math.sin(t * 3) * 0.025 : 0)); ctx.scale(1.16, 1.16); violaoDe(ctx); });
  surge(ctx, 872, 1180, entra(lt, m, 0.4), () => {
    for (const l of [-1, 1]) { ctx.save(); ctx.rotate(l * 0.3); caixa(ctx, -26, -190, 52, 130, 4, l < 0 ? P.vermelho : P.tomate); ctx.restore(); } elipse(ctx, 0, 0, 96, 96, P.marinho); elipse(ctx, 0, 0, 86, 86, P.amarelo); elipse(ctx, 0, 0, 68, 68, P.sol); texto(ctx, "1º", 0, 5, { tam: 72, cor: P.marinho, fonte: FONTE.titulo }); caixa(ctx, -146, 104, 292, 74, 37, P.marinho); texto(ctx, "o favorito", 0, 143, { tam: 42, cor: P.branco });
  });
  certo(ctx, X + 232, Y - 250, 66, entra(lt, c3 + 0.7));
}
