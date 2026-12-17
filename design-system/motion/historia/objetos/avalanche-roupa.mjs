// Avalanche de roupa: as peças caem e se empilham do chão até a altura do peito. { y (chão), topo, marcos: [começa, termina], extras: [{ em, x, y, peca }] (peça que pousa em alguém) }
import { P } from "../paleta.mjs";
import { hash, prog, ease, clamp } from "../../util.mjs";
import { pecaDe } from "./roupa.mjs";
const CORES = ["tomate", "ceu", "recheio", "azul", "rosa", "laranja", "branco", "alface", "roxo"], TIPOS = ["camisetas", "toalhas", "camisetas", "meia", "uniforme"];
export function desenhar(ctx, o, lt) {
  const [a = 0, b = 2] = o.marcos ?? [], base = o.y ?? 1760, topo = o.topo ?? 1180, linhas = Math.round((base - topo) / 62), colunas = 12;
  for (let l = 0; l < linhas; l++) for (let c = 0; c < colunas; c++) {
    const i = l * colunas + c, x = -180 + c * 132 + (l % 2) * 66 + (hash(i, 1) - 0.5) * 50, meio = Math.abs(x - 540) / 720;
    const y = base - l * 62 + meio * meio * 70 * (l / linhas) + (hash(i, 2) - 0.5) * 36, t0 = a + ((l + hash(i, 5) * 0.9) / linhas) * (b - a), q = prog(lt, t0 - 0.45, t0, ease.inQuad);
    if (q <= 0) continue;
    const tipo = TIPOS[i % 5]; pecaDe(ctx, tipo, x, -260 + (y + 260) * q, 1.35, (hash(i, 3) - 0.5) * 1.7 + (1 - q) * 4, tipo === "uniforme" ? P.roxo : P[CORES[Math.floor(hash(i, 4) * CORES.length)]]);
  }
  for (const e of o.extras ?? []) { const q = clamp((lt - e.t + 0.35) / 0.35); if (q > 0) pecaDe(ctx, e.peca ?? "meia", e.x, -200 + (e.y + 200) * ease.inQuad(q), e.escala ?? 1.2, e.giro ?? 0.3, P[e.cor ?? "laranja"]); }
}
