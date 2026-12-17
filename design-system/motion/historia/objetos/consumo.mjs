// O pote grande em gramas: gasto por dia contra o prazo da entrega, e onde fica o risco. Cada 100 g = uma faixa.
// modo "gasto": { marcos: [gasto por dia, dia 1, dia 2, dia 3, total] }: o nível sai de 300 g e o caminhão anda um dia por faixa.
// modo "risco": { marcos: [nível cai até 300 e o risco aparece, sobe a folga] }
import { P } from "../paleta.mjs";
import { caixa, elipse, traco, poli, texto, surge, entra, some, FONTE } from "../desenho.mjs";
import { prog, ease, lerp, pulse } from "../../util.mjs";
import { poteDe, alturaNoPote, xicara } from "./pote.mjs";
const X = 316, BASE = 1352, W = 470, H = 660, MAX = 500, T = { fonte: FONTE.titulo }, yDe = (g) => BASE + alturaNoPote(H, g / MAX);

export function caminhao(ctx, x, y, e = 1, t = 0, anda = true) {
  ctx.save(); ctx.translate(x, y - (anda ? Math.abs(Math.sin(t * 16)) * 4 : 0)); ctx.scale(e, e);
  caixa(ctx, -100, -108, 126, 90, 10, P.laranja); caixa(ctx, 30, -80, 66, 62, 12, P.vermelho); caixa(ctx, 54, -70, 34, 28, 6, P.ceuClaro); caixa(ctx, -104, -24, 204, 14, 6, P.tinta);
  elipse(ctx, -38, -64, 24, 17, P.feijao, 0.5); traco(ctx, [[-56, -72], [-38, -64], [-20, -56]], 4, P.massaEscura);
  for (const k of [-62, 58]) { elipse(ctx, k, -8, 22, 22, P.tinta); elipse(ctx, k, -8, 9, 9, P.metal); } ctx.restore();
}
const casa = (ctx, x, y) => { caixa(ctx, x - 44, y - 62, 88, 62, 4, P.creme); poli(ctx, [[x - 62, y - 56], [x, y - 108], [x + 62, y - 56]], P.vermelho); caixa(ctx, x - 14, y - 38, 28, 38, 4, P.madeira); };
const loja = (ctx, x, y) => { caixa(ctx, x - 50, y - 72, 100, 72, 4, P.areia); for (let i = 0; i < 5; i++) caixa(ctx, x - 56 + i * 22.4, y - 92, 22.4, 32, [0, 0, 8, 8], i % 2 ? P.branco : P.verde); caixa(ctx, x - 14, y - 40, 28, 40, 4, P.azulEscuro); };

export function desenhar(ctx, o, lt, t) {
  const risco = o.modo === "risco", m = o.marcos ?? [];
  let g = 300, sobe = 0;
  if (risco) { sobe = prog(lt, m[1], m[1] + 0.5, (v) => ease.outBack(v, 1.2)); g = lerp(lerp(500, 300, prog(lt, 0.1, m[0], ease.inOutQuad)), 400, prog(lt, m[1], m[1] + 0.5, ease.inOutCubic)); }
  else for (const x of m.slice(1, 4)) g -= 100 * prog(lt, x, x + 0.45, ease.inOutQuad);
  const kr = risco ? prog(lt, m[0] - 0.1, m[0] + 0.25, ease.inOutQuad) : 0, rg = 300 + 100 * sobe;
  surge(ctx, X, BASE, entra(lt, -1), () => poteDe(ctx, W, H, { nivel: g / MAX, rotulo: null, t }));
  // marcas de 100 em 100 g na parede do pote
  for (let k = sobe > 0.02 ? 2 : 1; k <= 5; k++) { const y = yDe(k * 100), claro = y > yDe(g) + 4; traco(ctx, [[X - W / 2 + 20, y], [X - W / 2 + 62, y]], 7, claro ? P.creme : P.branco); texto(ctx, `${k * 100}`, X - W / 2 + 76, y + 2, { tam: 36, cor: P.branco, alinha: "left" }); }
  if (!risco) {
    const [por, d1, d2, d3, tot] = m, dias = [d1, d2, d3];
    // estrada: três dias de entrega
    const y = 508; surge(ctx, 540, y, entra(lt, d1 - 0.55), () => {
      caixa(ctx, -440, -6, 880, 16, 8, P.asfalto); for (let k = 0; k <= 3; k++) elipse(ctx, -330 + k * 220, 2, 15, 15, k && lt >= dias[k - 1] + 0.3 ? P.amarelo : P.branco);
      loja(ctx, -404, -6); casa(ctx, 414, -6); const a = dias.reduce((s, x) => s + prog(lt, x, x + 0.45, ease.inOutQuad), 0); caminhao(ctx, -300 + a * 196, -2, 0.92, t, a < 3);
    });
    // "100 g por dia", que dá lugar ao total
    surge(ctx, 806, 742, entra(lt, por) * some(lt, tot - 0.15), () => { caixa(ctx, -232, -96, 464, 206, 40, P.sombra); caixa(ctx, -232, -106, 464, 206, 40, P.branco); xicara(ctx, -146, 46, 1.05, t, P.vermelho); texto(ctx, "100 g", 66, -36, { ...T, tam: 88, cor: P.marinho, max: 270 }); texto(ctx, "por dia", 66, 44, { tam: 56, cor: P.marinho }); });
    surge(ctx, 806, 742, entra(lt, tot, 0.36), () => { const z = 1 + (lt > tot + 0.2 ? pulse(lt, tot + 0.2, 0.12) * 0.08 : 0); ctx.scale(z, z); caixa(ctx, -232, -96, 464, 206, 40, P.sombra); caixa(ctx, -232, -106, 464, 206, 40, P.amarelo); texto(ctx, "300 g", 0, -34, { ...T, tam: 116, cor: P.marinho, max: 410 }); texto(ctx, "em 3 dias", 0, 52, { tam: 56, cor: P.marinho }); });
    dias.forEach((x, i) => { const yb = (yDe(300 - i * 100) + yDe(200 - i * 100)) / 2, k = entra(lt, x);
      if (k > 0) { ctx.save(); ctx.globalAlpha = Math.min(1, k); ctx.setLineDash([16, 14]); ctx.strokeStyle = P.ceuClaro; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(X - W / 2 + 158, yDe(300 - i * 100) + 5, W - 178, 100, 14); ctx.stroke(); ctx.restore(); }
      surge(ctx, 806, yb, k, () => { poli(ctx, [[-270, 0], [-222, -26], [-222, 26]], P.azul); caixa(ctx, -232, -50, 464, 100, 26, P.azul); texto(ctx, `DIA ${i + 1}`, -200, 3, { ...T, tam: 50, cor: P.branco, alinha: "left" }); texto(ctx, "−100 g", 204, 3, { ...T, tam: 56, cor: P.amarelo, alinha: "right" }); }); });
    return;
  }
  // a folga entra por baixo (é o que sobra quando a entrega chega) e empurra o risco de 300 para 400
  if (sobe > 0.02) {
    const y1 = yDe(100 * sobe), y0 = BASE - 10; ctx.save(); ctx.beginPath(); ctx.roundRect(X - W / 2 + 10, y1 - 60, W - 20, y0 - y1 + 60, 40); ctx.clip(); caixa(ctx, X - W / 2 + 10, y1, W - 20, y0 - y1, 0, P.amarelo); ctx.restore();
    if (sobe > 0.6) texto(ctx, "folga 100", X + 10, (y0 + y1) / 2 + 2, { ...T, tam: 62, cor: P.marinho });
  }
  if (kr > 0) { const y = yDe(rg), x1 = lerp(X - W / 2 - 24, 600, kr); traco(ctx, [[X - W / 2 - 24, y + 4], [lerp(X - W / 2, x1, 0.4), y - 4], [lerp(X - W / 2, x1, 0.75), y + 3], [x1, y]], 22, P.vermelho); }
  surge(ctx, 806, yDe(rg) - 64, entra(lt, m[0]), () => { poli(ctx, [[-270, 64], [-200, 20], [-160, 70]], P.vermelho); caixa(ctx, -232, -78, 464, 156, 34, P.vermelho); texto(ctx, "PEÇA!", -80, 4, { ...T, tam: 74, cor: P.branco, max: 250 }); caixa(ctx, 62, -54, 150, 108, 22, P.branco); texto(ctx, `${Math.round(rg / 100) * 100}`, 137, -10, { ...T, tam: 58, cor: P.marinho, max: 130 }); texto(ctx, "gramas", 137, 34, { tam: 30, cor: P.marinho }); });
}
