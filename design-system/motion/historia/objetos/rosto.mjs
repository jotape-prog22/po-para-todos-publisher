// Medalhão com o rosto de alguém do elenco. { x, y, r, quem, humor, olha, aro, marcos: [entra] }
import { P } from "../paleta.mjs";
import { elipse, surge, entra, some } from "../desenho.mjs";
import { TAU } from "../../util.mjs";
import { ELENCO } from "../elenco.mjs";
import { desenharPersonagem } from "../personagem.mjs";
export const FUNDO = { bia: "ceu", cida: "recheio", ze: "verdeSuave", leo: "ceuClaro" };
export function rostoDe(ctx, quem, x, y, r, t, { humor = "feliz", olha = 0.2, aro = P.branco, apagado = 0 } = {}) {
  const v = ELENCO[quem], e = r / 168, cab = (448 * v.altura + 128 + (quem === "ze" ? 44 : quem === "cida" ? 26 : 8)) * e;
  ctx.save(); ctx.globalAlpha *= 1 - 0.6 * apagado; elipse(ctx, x, y, r + 9, r + 9, aro); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.clip();
  ctx.fillStyle = P[FUNDO[quem]]; ctx.fillRect(x - r, y - r, r * 2, r * 2); desenharPersonagem(ctx, v, { quem, x, y: y + cab, escala: e, humor, olha, pose: "parado" }, 0, t, 0); ctx.restore();
}
export function desenhar(ctx, o, lt, t) { const [a = 0] = o.marcos ?? []; surge(ctx, o.x ?? 540, o.y ?? 700, entra(lt, a) * some(lt, o.ate), () => rostoDe(ctx, o.quem, 0, 0, o.r ?? 120, t, { humor: o.humor, olha: o.olha })); }
