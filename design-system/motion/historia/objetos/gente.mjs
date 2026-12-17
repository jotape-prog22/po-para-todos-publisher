// Figurantes onde você quiser: { pessoas: [{ i (qual figurante) ou quem: "leo", x, y, escala, olha, pose, humor, item }] }, ou
// { multidao: { n, x0, x1, y0, y1, escala }, semente } para encher um lugar (quem está mais embaixo fica na frente).
import { desenharFigurante } from "./fila.mjs";
import { hash, lerp } from "../../util.mjs";
const POSES = ["parado", "cintura", "celular", "bracos", "mao-na-cabeca", "ombros", "parado"], HUMORES = ["neutro", "irritado", "cansado", "duvida", "surpreso", "triste", "cansado"];
export function desenhar(ctx, o, lt, t) {
  for (const p of o.pessoas ?? []) desenharFigurante(ctx, p.quem ?? p.i ?? 0, { y: 1560, escala: 1.12, ...p }, lt, t);
  const m = o.multidao; if (!m) return;
  const s = o.semente ?? 0, fila = Array.from({ length: m.n }, (_, i) => {
    const l = Math.floor((i * (m.linhas ?? 3)) / m.n), porLinha = m.n / (m.linhas ?? 3), c = i - l * porLinha;
    return { i: i + s, x: lerp(m.x0, m.x1, (c + 0.5 + (l % 2) * 0.4 + (hash(i, 3 + s) - 0.5) * 0.5) / porLinha), y: lerp(m.y0, m.y1, l / Math.max(1, (m.linhas ?? 3) - 1)) + hash(i, 5) * 20, escala: lerp(m.escala0 ?? 0.8, m.escala ?? 1.1, l / Math.max(1, (m.linhas ?? 3) - 1)) };
  });
  for (const p of fila) desenharFigurante(ctx, p.i, { ...p, olha: m.olha ?? (hash(p.i, 9) - 0.5) * 1.6, pose: POSES[(p.i * 5) % 7], humor: m.humor ?? HUMORES[(p.i * 3) % 7] }, lt, t);
}
