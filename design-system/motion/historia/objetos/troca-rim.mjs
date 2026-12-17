// Troca em ciclo entre pares doador–paciente: em cada par os dois não combinam; o doador de um par doa ao paciente do seguinte.
// { ate, marcos: [entra, setas], paises: [{ em, nome }] }
import { P } from "../paleta.mjs";
import { elipse, caixa, traco, texto, surge, entra, some } from "../desenho.mjs";
import { prog, ease, lerp } from "../../util.mjs";
import { seta, naCurva, certo } from "./trocas.mjs";

function busto(ctx, x, cor, nome, aceso) {
  ctx.save(); ctx.translate(x, 0); if (aceso > 0) { ctx.save(); ctx.globalAlpha *= aceso; elipse(ctx, 0, -22, 80, 84, P.recheio); ctx.restore(); }
  elipse(ctx, 0, -50, 34, 36, P[cor]); ctx.fillStyle = P[cor]; ctx.beginPath(); ctx.moveTo(-58, 46); ctx.quadraticCurveTo(-56, -8, 0, -8); ctx.quadraticCurveTo(56, -8, 58, 46); ctx.closePath(); ctx.fill();
  texto(ctx, nome, 0, 78, { tam: 34, cor: P.tinta }); ctx.restore();
}
function rim(ctx, x, y, e) {
  ctx.save(); ctx.translate(x, y); ctx.scale(e, e); elipse(ctx, 0, 5, 60, 60, P.sombra); elipse(ctx, 0, 0, 58, 58, P.branco);
ctx.lineCap = "round"; ctx.strokeStyle = P.rosa; ctx.lineWidth = 31; ctx.beginPath(); ctx.arc(13, 0, 21, Math.PI * 0.62, Math.PI * 1.38); ctx.stroke(); traco(ctx, [[10, 2], [22, 10], [22, 34]], 8, P.laranja); ctx.restore();
}
const PARES = [{ x: 226, y: 660, pac: -84 }, { x: 854, y: 660, pac: -84 }, { x: 540, y: 1080, pac: 84 }];
const CURVAS = [
  [[408, 640], [540, 600], [672, 640]],        // par 1 → par 2
  [[938, 792], [930, 1010], [730, 1060]],      // par 2 → par 3
  [[350, 1060], [146, 1010], [142, 792]],      // par 3 → par 1
];
export function desenhar(ctx, o, lt, t) {
  const [a, b] = o.marcos; ctx.save(); ctx.globalAlpha *= some(lt, o.ate);
  const chega = (i) => prog(lt, b + i * 0.45, b + i * 0.45 + 0.6, ease.inOutCubic);
  PARES.forEach((p, i) => {
    const recebe = prog(chega((i + 2) % 3), 0.85, 1);
    surge(ctx, p.x, p.y, entra(lt, a + i * 0.12), () => {
      caixa(ctx, -182, -116, 364, 244, 40, P.sombra); caixa(ctx, -182, -122, 364, 244, 40, P.branco);
      busto(ctx, p.pac, "laranja", "paciente", recebe); busto(ctx, -p.pac, "azul", "doador", 0);
      const k = entra(lt, a + 0.35 + i * 0.12); surge(ctx, 0, -34, k, () => { for (const s of [1, -1]) traco(ctx, [[-13 * s, -13], [13 * s, 13]], 10, P.vermelho); });
      certo(ctx, p.pac + Math.sign(p.pac) * 62, -92, 26, entra(lt, b + ((i + 2) % 3) * 0.45 + 0.55));
    });
  });
  CURVAS.forEach((q, i) => { const k = chega(i); seta(ctx, q, 0.02, lerp(0.02, 0.9, k), 17, P.amarelo); });
  CURVAS.forEach((q, i) => { const k = chega(i), u = (k < 1 ? k * 0.5 : 0.5); if (k > 0) rim(ctx, ...naCurva(q, u), 0.86 + 0.04 * Math.sin(t * 3 + i)); });
  let x = 540 - ((o.paises?.length ?? 0) - 1) * 160;
  (o.paises ?? []).forEach((p, i) => surge(ctx, x + i * 320, 1318, entra(lt, p.t), () => { caixa(ctx, -148, -40, 296, 80, 40, P.marinho); texto(ctx, p.nome, 0, 3, { tam: 40, cor: P.branco, max: 260 }); }));
  ctx.restore();
}
