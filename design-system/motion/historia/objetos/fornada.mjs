// Chuva de sonhos que enterra a padaria: `total` sonhos caem e se empilham do chão até a altura do peito.
// { total: 200, marcos: [começa, termina], extras: [{ em, x, y }] (sonhos que pousam em alguém) }
import { hash, prog, ease, clamp } from "../../util.mjs";
import { desenharSonho } from "../personagem.mjs";
const COLS = 12, PASSO = 100, LINHA = 51;
export function desenhar(ctx, o, lt) {
  const [a = 0, b = a + 2] = o.marcos ?? [], n = o.total ?? 200, queda = 0.42, linhas = Math.ceil(n / COLS);
  const cai = (x, y, e, giro, t0) => {
    const q = prog(lt, t0, t0 + queda, ease.inQuad); if (q <= 0) return;
    const am = q >= 1 ? Math.max(0, 1 - (lt - t0 - queda) * 6) : 0;
    ctx.save(); ctx.translate(x, y - (1 - q) * (y + 260)); ctx.rotate(giro + (1 - q) * 1.6); ctx.scale(1 + am * 0.16, 1 - am * 0.2); desenharSonho(ctx, 0, 0, e); ctx.restore();
  };
  for (let l = linhas - 1; l >= 0; l--) for (let c = 0; c < COLS; c++) {
    const i = l * COLS + ((c * 5) % COLS); if (i >= n) continue;
    const x = -26 + c * PASSO + (l % 2 ? PASSO / 2 : 0) + (hash(i, 3) - 0.5) * 16, morro = Math.sin(x / 150 + 0.6) * 26 * clamp(l / 8);
    cai(x, 1915 - l * LINHA - morro, 1.16, (hash(i, 6) - 0.5) * 0.5, a + ((b - a) * (i + hash(i, 9) * 5)) / n);
  }
  for (const e of o.extras ?? []) cai(e.x, e.y, e.escala ?? 1.2, e.giro ?? 0.1, e.t - queda);
}
