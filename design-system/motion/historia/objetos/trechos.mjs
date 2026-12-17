// Divisão por trecho: a rua com as três casas e, embaixo, uma linha por pessoa; em cada trecho só paga quem ainda está no carro.
// { y, marcos: [rua, trecho 1, trecho 2, trecho 3], paradas: [{ quem, nome }], custo: 12 }. A parte de cada um é custo ÷ quantos seguem no carro.
// Com `pista: { em }`, as casas viram aviões e a rua vira pista de pouso (o mesmo desenho, outro problema).
import { P } from "../paleta.mjs";
import { caixa, texto, traco, elipse, poli, surge, entra, FONTE } from "../desenho.mjs";
import { prog, ease, lerp, clamp, TAU } from "../../util.mjs";
import { rostoDe } from "./rosto.mjs";

const X0 = 190, L = 262, COR = { bia: "amarelo", cida: "rosa", ze: "roxo" };
function casa(ctx, x, y, cor) { ctx.save(); ctx.translate(x, y); caixa(ctx, -58, -96, 116, 96, 8, P.creme); poli(ctx, [[-78, -90], [0, -164], [78, -90]], P[cor]); caixa(ctx, -20, -58, 40, 58, [8, 8, 0, 0], P.madeiraEscura); caixa(ctx, 28, -74, 22, 24, 4, P.ceu); caixa(ctx, -50, -74, 22, 24, 4, P.ceu); ctx.restore(); }
function perua(ctx, x, y, e, quem, t, anda) {
  ctx.save(); ctx.translate(x, y + (anda ? Math.sin(t * 30) * 2 : 0)); ctx.scale(e, e); elipse(ctx, 0, 2, 150, 10, P.sombra);
  caixa(ctx, -150, -146, 290, 78, [34, 46, 0, 0], P.branco); caixa(ctx, -150, -72, 304, 54, [0, 12, 14, 14], P.amarelo); caixa(ctx, -150, -78, 304, 10, 0, P.tinta);
  for (let i = 0; i < 3; i++) caixa(ctx, -136 + i * 72, -134, 62, 54, 10, P.ceuClaro); caixa(ctx, 82, -134, 44, 54, [8, 26, 6, 6], P.ceuClaro);
  quem.forEach((q, i) => { const px = -105 + i * 72; ctx.save(); ctx.beginPath(); ctx.roundRect(px - 31, -160, 62, 80, 10); ctx.clip(); ctx.translate(px, -108); rostoMini(ctx, q, t); ctx.restore(); });
  for (const r of [-88, 92]) { elipse(ctx, r, -18, 28, 28, P.tinta); elipse(ctx, r, -18, 13, 13, P.metal); } elipse(ctx, 150, -50, 7, 10, P.recheio); ctx.restore();
}
function rostoMini(ctx, q, t) { rostoDe(ctx, q, 0, 4, 25, t, { aro: "rgba(0,0,0,0)" }); }
function aviao(ctx, x, y, e, cor) {   // de lado, nariz para a direita
  ctx.save(); ctx.translate(x, y); ctx.scale(e, e); poli(ctx, [[-118, -46], [-146, -112], [-108, -112], [-66, -52]], P[cor]);
  ctx.fillStyle = P.branco; ctx.beginPath(); ctx.moveTo(-132, -56); ctx.lineTo(70, -66); ctx.quadraticCurveTo(138, -60, 142, -36); ctx.quadraticCurveTo(138, -14, 70, -12); ctx.lineTo(-60, -12); ctx.quadraticCurveTo(-116, -24, -132, -56); ctx.fill();
  for (let i = 0; i < 6; i++) elipse(ctx, -56 + i * 24, -44, 7, 7, P.azul); ctx.fillStyle = P.azul; ctx.beginPath(); ctx.moveTo(96, -58); ctx.lineTo(124, -46); ctx.lineTo(96, -44); ctx.fill();
  poli(ctx, [[22, -32], [-18, -32], [-82, 8], [-50, 8]], P.metalEscuro); for (const r of [-30, 84]) { traco(ctx, [[r, -12], [r, -2]], 7, P.metalEscuro); elipse(ctx, r, 2, 10, 10, P.tinta); } ctx.restore();
}

export function desenhar(ctx, o, lt, t) {
  const m = o.marcos ?? [0, 1, 2, 3], y = o.y ?? 800, n = o.paradas.length, custo = o.custo ?? 12, pk = o.pista ? prog(lt, o.pista.t, o.pista.t + 0.45, ease.inOutCubic) : 0;
  const abre = prog(lt, m[0], m[0] + 0.5, ease.outCubic), xs = (i) => X0 + i * L;
  // a rua e os três trechos
  caixa(ctx, X0 - 130, y, (L * n + 190) * abre, 70, 18, P.asfalto); for (let i = 0; i < 11; i++) if (X0 - 100 + i * 88 < X0 - 130 + (L * n + 130) * abre) caixa(ctx, X0 - 104 + i * 88, y + 31, 48, 8, 4, pk > 0.5 ? P.branco : P.faixa);
  for (let i = 0; i < n; i++) {
    const ativo = prog(lt, m[i + 1], m[i + 1] + 0.3) * (1 - (i + 2 < m.length ? prog(lt, m[i + 2], m[i + 2] + 0.3) : 0)), ja = lt >= m[i + 1];
    if (ativo > 0) { ctx.save(); ctx.globalAlpha = 0.2 * ativo; caixa(ctx, xs(i) + 5, y + 84, L - 10, 560, 26, P.amarelo); ctx.restore(); }
    surge(ctx, xs(i) + L / 2, y + 128, entra(lt, m[0] + 0.3 + i * 0.14), () => { caixa(ctx, -116, -34, 232, 70, 22, ja ? P.amarelo : P.branco); texto(ctx, `R$ ${custo}`, 0, 2, { tam: 54, cor: P.marinho, fonte: FONTE.titulo }); });
    traco(ctx, [[xs(i + 1), y + 70], [xs(i + 1), y + 70 + 574 * abre]], 4, "rgba(255,255,255,.22)");
    surge(ctx, xs(i + 1) - 18, y + 4, entra(lt, m[0] + 0.2 + i * 0.14), () => casa(ctx, 0, 0, COR[o.paradas[i].quem]));
  }
  // uma linha por pessoa, com as partes
  o.paradas.forEach((p, j) => {
    const yl = y + 250 + j * 154, saiu = j + 2 < m.length && lt >= m[j + 2];
    ctx.save(); ctx.globalAlpha = abre; caixa(ctx, 50, yl - 66, 980 * abre, 132, 34, "rgba(14,40,65,.3)"); ctx.restore();
    surge(ctx, 116, yl, entra(lt, m[0] + 0.15 + j * 0.12), () => rostoDe(ctx, p.quem, 0, 0, 56, t, { humor: saiu ? "rindo" : "feliz", olha: 0.4 }));
    for (let i = 0; i <= j; i++) {
      const k = prog(lt, m[i + 1] + 0.25 + (j - i) * 0.12, m[i + 1] + 0.65 + (j - i) * 0.12, ease.outCubic); if (k <= 0) continue;
      const parte = custo / (n - i), cx = xs(i) + L / 2; surge(ctx, cx, lerp(y + 128, yl, k), 0.5 + 0.5 * k, () => { caixa(ctx, -104, -48, 208, 96, 26, P[COR[p.quem]]); texto(ctx, `R$ ${parte}`, 0, 3, { tam: 62, cor: p.quem === "ze" ? P.branco : P.marinho, fonte: FONTE.titulo }); });
    }
    if (saiu) { const k = entra(lt, m[j + 2] + 0.1), cx = xs(j + 1) + 84; surge(ctx, cx + 10, yl, k, () => { texto(ctx, "desceu", 0, 0, { tam: 44, cor: P.ceuClaro, alinha: "center" }); }); }
  });
  // a perua anda trecho por trecho e cada um desce na sua casa
  let x = X0 - 60, anda = false; for (let i = 0; i < n; i++) { const k = prog(lt, m[i + 1], m[i + 1] + 1, ease.inOutCubic); if (k > 0 && k < 1) anda = true; x = lerp(x, xs(i + 1) - (i === n - 1 ? 60 : 40), k); }
  if (o.perua !== false) surge(ctx, x, y + 62, entra(lt, m[0] + 0.35), () => perua(ctx, 0, 0, 0.92, o.paradas.filter((_, j) => !(j + 2 < m.length && lt >= m[j + 2] - 0.05)).map((p) => p.quem).reverse(), t, anda));
}
export { aviao, casa, COR };
