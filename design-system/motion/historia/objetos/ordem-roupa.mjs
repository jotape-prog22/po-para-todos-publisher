// Regra de Johnson: três fichas fora de ordem; quem lava rápido pula para a 1ª vaga e quem seca rápido vai para a última.
// { y, fichas: [{ monte, nome, lava, seca }], passos: [{ em, ordem: [2, 0, 1], quem: 2 }], foco: [{ em, ate, quem, campo: "lava" | "seca" }], rotulos: ["1º", "2º", "por último"], marcos: [entra] }
import { P } from "../paleta.mjs";
import { caixa, elipse, texto, traco, surge, entra, FONTE } from "../desenho.mjs";
import { prog, ease, lerp, clamp } from "../../util.mjs";
import { pecaDe, COR_DA_ROUPA } from "./roupa.mjs";
import { gota, solzinho } from "./tempos-roupa.mjs";
const XS = [206, 540, 874], W = 304, H = 560;
export function desenhar(ctx, o, lt, t) {
  const y = o.y ?? 960, [a = 0] = o.marcos ?? [];
  XS.forEach((x, i) => {
    ctx.save(); ctx.setLineDash([22, 20]); ctx.strokeStyle = P.branco; ctx.globalAlpha = 0.55; ctx.lineWidth = 8; ctx.beginPath(); ctx.roundRect(x - W / 2, y - H / 2, W, H, 40); ctx.stroke(); ctx.restore();
    texto(ctx, (o.rotulos ?? ["1º", "2º", "3º"])[i], x, y + H / 2 + 62, { tam: 60, cor: P.amarelo, fonte: FONTE.titulo, max: W });
  });
  const fichas = o.fichas.map((f, i) => {
    let x = XS[i], alto = 0, frente = 0, ant = i;
    for (const p of o.passos ?? []) { const q = prog(lt, p.t, p.t + (p.dur ?? 0.55), ease.inOutCubic), k = p.ordem.indexOf(i); if (k !== ant) x = lerp(x, XS[k], q); if (p.quem === i) { alto += Math.sin(Math.PI * q) * 150; if (q > 0 && q < 1) frente = 1; } ant = k; }
    return { f, i, x, alto, frente };
  }).sort((p, q) => p.frente - q.frente);
  for (const { f, i, x, alto } of fichas) surge(ctx, x, y - alto, entra(lt, a + i * (o.passo ?? 0.35)), () => {
    const foco = (o.foco ?? []).find((z) => z.quem === i && lt >= z.t && lt < (z.ate ?? 99)), p = foco ? 1 + 0.03 * Math.sin(lt * 10) : 1; ctx.scale(p, p); ctx.rotate(alto / 1400);
    if (foco) caixa(ctx, -W / 2 - 12, -H / 2 - 12, W + 24, H + 24, 46, P.amarelo);
    caixa(ctx, -W / 2, -H / 2, W, H, 38, P.branco); caixa(ctx, -W / 2, -H / 2, W, 300, [38, 38, 0, 0], P[COR_DA_ROUPA[f.monte]]);
    ctx.save(); ctx.globalAlpha = 0.25; elipse(ctx, 0, -150, 112, 106, P.branco); ctx.restore();
    pecaDe(ctx, f.monte, 0, -152, 1.55, Math.sin(t * 2.2 + i) * 0.05, f.monte === "uniforme" ? P.marinho : P.creme); texto(ctx, f.nome, 0, -16, { tam: 44, cor: P.branco, fonte: FONTE.titulo, max: W - 30 });
    for (const [k, yy] of [["lava", 88], ["seca", 204]]) {
      const on = foco?.campo === k, curto = f[k] <= 20; if (on) caixa(ctx, -W / 2 + 12, yy - 50, W - 24, 100, 26, P.amarelo);
      if (k === "lava") gota(ctx, -98, yy, 0.95); else solzinho(ctx, -98, yy, 0.95, P.laranja, t);
      texto(ctx, `${f[k]} min`, 130, yy + 2, { tam: 58, cor: curto ? P.marinho : P.metalEscuro, fonte: FONTE.titulo, alinha: "right", max: 190 });
    }
  });
}
