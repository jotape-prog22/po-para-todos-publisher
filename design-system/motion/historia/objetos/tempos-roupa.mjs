// Fichas das roupas: quanto cada uma lava e quanto seca, em barras na mesma escala (min).
// { y, fichas: [{ em, monte, nome, lava: { min, em, dur }, seca: { min, em, dur }, destaque: "lava" | "seca" }] }
import { P } from "../paleta.mjs";
import { caixa, elipse, traco, texto, surge, entra, FONTE } from "../desenho.mjs";
import { prog, ease, TAU } from "../../util.mjs";
import { pecaDe, COR_DA_ROUPA } from "./roupa.mjs";

const XB = -34;   // onde as barras começam, dentro da ficha
export function gota(ctx, x, y, e = 1, cor = P.azul) { ctx.save(); ctx.translate(x, y); ctx.scale(e, e); ctx.fillStyle = cor; ctx.beginPath(); ctx.moveTo(0, -32); ctx.bezierCurveTo(10, -10, 24, 0, 24, 14); ctx.arc(0, 14, 24, 0, Math.PI); ctx.bezierCurveTo(-24, 0, -10, -10, 0, -32); ctx.fill(); traco(ctx, [[-11, 15], [-5, 24]], 6, P.ceuClaro); ctx.restore(); }
export function solzinho(ctx, x, y, e = 1, cor = P.laranja, t = 0) { ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.8); ctx.scale(e, e); for (let k = 0; k < 8; k++) { const a = (k * TAU) / 8; traco(ctx, [[Math.cos(a) * 24, Math.sin(a) * 24], [Math.cos(a) * 33, Math.sin(a) * 33]], 8, cor); } elipse(ctx, 0, 0, 17, 17, cor); ctx.restore(); }

export function desenhar(ctx, o, lt, t) {
  const y0 = o.y ?? 560, H = 252, passo = 276, px = 476 / 60;
  o.fichas.forEach((f, i) => {
    const y = y0 + i * passo;
    surge(ctx, 540, y + H / 2, entra(lt, f.t ?? 0), () => {
      ctx.translate(0, -H / 2); caixa(ctx, -480, 12, 960, H, 38, "rgba(14,40,65,.35)"); caixa(ctx, -480, 0, 960, H, 38, P.branco); caixa(ctx, -480, 0, 244, H, [38, 0, 0, 38], P[COR_DA_ROUPA[f.monte]]);
      ctx.save(); ctx.globalAlpha = 0.25; elipse(ctx, -358, 100, 92, 88, P.branco); ctx.restore();
      pecaDe(ctx, f.monte, -358, 100 + Math.sin(t * 3 + i) * 4, 1.2, Math.sin(t * 2 + i) * 0.05, f.monte === "uniforme" ? P.marinho : P.creme);
      texto(ctx, f.nome, -358, 210, { tam: 42, cor: P.branco, fonte: FONTE.titulo, max: 216 });
      for (const [k, yy, cor, nome] of [["lava", 72, P.azul, "lava"], ["seca", 180, P.laranja, "seca"]]) {
        const b = f[k], q = prog(lt, b.t ?? 0, (b.t ?? 0) + (b.dur ?? 0.5), ease.inOutQuad), w = b.min * px * q;
        if (k === "lava") gota(ctx, -194, yy, 0.95); else solzinho(ctx, -198, yy, 0.85, P.laranja, t);
        texto(ctx, nome, -148, yy, { tam: 40, cor: P.marinho, alinha: "left" });
        ctx.save(); ctx.globalAlpha *= 0.14; caixa(ctx, XB, yy - 40, 60 * px, 80, 22, P.metalEscuro); ctx.restore();
        if (w > 4) caixa(ctx, XB, yy - 40, w, 80, Math.min(22, w / 2), cor);
        if (q > 0) { const dentro = w > 230; texto(ctx, `${Math.round(b.min * q)} min`, dentro ? XB + w - 24 : XB + w + 20, yy + 2, { tam: 54, cor: dentro ? P.branco : P.marinho, fonte: FONTE.titulo, alinha: dentro ? "right" : "left" }); }
      }
    });
  });
}
