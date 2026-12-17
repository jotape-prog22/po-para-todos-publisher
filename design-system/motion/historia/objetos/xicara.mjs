// Uma xícara de café fumegando. { x, y (base), escala, em, cor: "branco" }
import { P } from "../paleta.mjs";
import { surge, entra, some } from "../desenho.mjs";
import { xicara } from "./pote.mjs";
export const desenhar = (ctx, o, lt, t) => surge(ctx, o.x, o.y, entra(lt, o.t ?? 0) * some(lt, o.ate), () => xicara(ctx, 0, 0, o.escala ?? 1, t, P[o.cor ?? "branco"]));
