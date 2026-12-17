// A chapa do Seu Zé: lugar para dois pães, cada lado leva um minuto, são três pães. { modo: "mostra" | "assa" | "grade", x, y, escala }
// mostra: a chapa com A e B e o C esperando · assa: { em, seg: 3 (segundos por minuto) } os três minutos, com cada pão indo e vindo
// grade: { linhas: [{ em, rotulo, total, vence, lugares: [["A1", …], ["B1", …]] }] } quem está em cada lugar, minuto a minuto
import { P } from "../paleta.mjs";
import { caixa, elipse, texto, traco, surge, entra, FONTE } from "../desenho.mjs";
import { prog, ease, lerp } from "../../util.mjs";
import { vapor } from "./panela.mjs";
const T = FONTE.titulo, CORES = { A: "azul", B: "roxo", C: "laranja" };
// Pão de fôrma visto de cima: o lado de cima está tostado ou cru; vira = 0..1 (some de lado no meio).
function pao(ctx, letra, x, y, { tostado = false, vira = 0, e = 1, alto = 0 } = {}) {
  const sx = Math.max(0.06, Math.abs(Math.cos(Math.PI * vira))), t = vira > 0.5 ? !tostado : tostado;
  elipse(ctx, x, y + 92 * e, 104 * e, 18 * e, P.sombra); ctx.save(); ctx.translate(x, y - alto); ctx.scale(e, e * sx);
  const forma = (d, cor) => { ctx.fillStyle = cor; ctx.beginPath(); ctx.moveTo(-84 - d, 84 + d); ctx.lineTo(-84 - d, -20); ctx.bezierCurveTo(-130 - d, -60, -100, -104 - d, -50, -98 - d); ctx.lineTo(50, -98 - d); ctx.bezierCurveTo(100, -104 - d, 130 + d, -60, 84 + d, -20); ctx.lineTo(84 + d, 84 + d); ctx.closePath(); ctx.fill(); };
  forma(12, P.massaEscura); forma(0, t ? P.massa : P.creme);
  if (t) { ctx.save(); ctx.globalAlpha = 0.75; for (const k of [-50, 50]) traco(ctx, [[-62, k + 10], [62, k - 10]], 13, P.madeiraEscura); ctx.restore(); }
  elipse(ctx, 0, 0, 42, 42, P[CORES[letra]]); texto(ctx, letra, 0, 3, { tam: 54, cor: P.branco, fonte: T }); ctx.restore();
}
function grelha(ctx, t, fogo = true) {   // centro em (0, 0), dois lugares em x = ±190
  caixa(ctx, -420, -150, 840, 320, 40, P.sombra); for (const l of [-1, 1]) caixa(ctx, l > 0 ? 400 : -490, -40, 90, 60, 26, P.madeiraEscura);
  caixa(ctx, -420, -164, 840, 320, 40, P.metalEscuro); caixa(ctx, -398, -144, 796, 280, 28, P.asfalto);
  for (const x of [-190, 190]) { ctx.save(); ctx.setLineDash([22, 16]); ctx.strokeStyle = P.metal; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(x - 150, -126, 300, 246, 24); ctx.stroke(); ctx.restore(); }
  if (fogo) for (let i = 0; i < 9; i++) { const x = -360 + i * 90, h = 34 + Math.sin(t * 9 + i * 1.7) * 8; ctx.fillStyle = i % 2 ? P.laranja : P.amarelo; ctx.beginPath(); ctx.moveTo(x - 22, 176); ctx.quadraticCurveTo(x - 20, 176 + h * 0.4, x, 176 + h); ctx.quadraticCurveTo(x + 20, 176 + h * 0.4, x + 22, 176); ctx.fill(); }
}
const MINUTOS = [["A1", "B1"], ["A2", "C1"], ["B2", "C2"]];   // o plano ótimo, [lugar 1, lugar 2]
export const PLANO = MINUTOS;
const ESPERA = { A: -300, B: 0, C: 300 }, YE = 420, TROCA = 0.55;

const MODOS = {
  mostra(ctx, o, lt, t) { grelha(ctx, t); pao(ctx, "A", -190, 0); pao(ctx, "B", 190, 0); for (const x of [-190, 190]) vapor(ctx, x, -120, t + x / 100 + 4, { e: 0.7, forca: 0.8 }); if (o.c !== false) surge(ctx, 0, 0, entra(lt, o.c?.t ?? 0), () => pao(ctx, "C", o.cx ?? 0, o.cy ?? 330, { e: 0.8 })); },
  assa(ctx, o, lt, t) {
    const seg = o.seg ?? 3.2, ini = (m) => o.t + m * (seg + TROCA), feito = (f) => { const m = MINUTOS.findIndex((x) => x.includes(f)); return lt >= ini(m) + TROCA + seg; };
    grelha(ctx, t);
    const m = Math.min(2, Math.max(-1, Math.floor((lt - o.t) / (seg + TROCA)))), p = prog(lt, ini(Math.max(0, m)) + TROCA, ini(Math.max(0, m)) + TROCA + seg, ease.linear), fim = lt >= ini(2) + TROCA + seg;
    // pratos e os dois lados de cada pão
    for (const l of "ABC") { const x = ESPERA[l]; elipse(ctx, x, YE + 34, 138, 100, P.sombra); elipse(ctx, x, YE + 22, 138, 100, P.branco); elipse(ctx, x, YE + 22, 104, 74, P.metal); for (const k of [1, 2]) { const ok = feito(l + k); surge(ctx, x + (k - 1.5) * 108, YE + 172, 1, () => { caixa(ctx, -50, -32, 100, 64, 20, ok ? P.verde : P.marinho); texto(ctx, ok ? "✓" : `${k}º`, 0, 3, { tam: 40, cor: ok ? P.branco : P.metal }); }); } }
    // onde cada pão está em cada minuto: [x, y] ou o prato
    const onde = (l, k) => { if (k < 0 || k > 2) return [ESPERA[l], YE, 0.8]; const i = MINUTOS[k].findIndex((f) => f[0] === l); return i < 0 ? [ESPERA[l], YE, 0.8] : [i ? 190 : -190, 0, 1]; };
    const k = fim ? 3 : m, q = fim ? prog(lt, ini(3), ini(3) + TROCA, ease.inOutCubic) : m < 0 ? 1 : prog(lt, ini(m), ini(m) + TROCA, ease.inOutCubic);
    for (const l of "ABC") {
      const a = onde(l, k - 1), b = onde(l, k), naChapa = k >= 0 && k < 3 && b[2] === 1, ficou = a[2] === 1 && naChapa, lado1 = feito(l + 1), lado2 = feito(l + 2);
      const vira = naChapa && lado1 && !lado2 ? (ficou ? 1 - q : 0) : 0;   // quem fica na chapa vira; quem volta já entra virado
      const tostado = lado2 || lado1; pao(ctx, l, lerp(a[0], b[0], q), lerp(a[1], b[1], q), { tostado: tostado, vira: ficou && lado1 && !lado2 ? vira : 0, e: lerp(a[2], b[2], q), alto: Math.sin(Math.PI * q) * (a[2] !== b[2] || ficou ? 70 : 0) });
    }
    if (m >= 0 && !fim) for (const x of [-190, 190]) vapor(ctx, x, -120, t + x / 100 + 4, { e: 0.8, forca: 1 });
    // relógio de minutos
    const n = fim ? 3 : Math.max(1, m + 1); surge(ctx, 0, -272, entra(lt, o.t - 0.3), () => { caixa(ctx, -270, -62, 540, 124, 44, fim ? P.amarelo : P.marinho); if (!fim) { ctx.save(); ctx.beginPath(); ctx.roundRect(-258, -50, 516, 100, 36); ctx.clip(); caixa(ctx, -258, -50, 516 * p, 100, 0, P.azulEscuro); ctx.restore(); } texto(ctx, fim ? "3 MINUTOS!" : `MINUTO ${n}`, 0, 4, { tam: 68, cor: fim ? P.marinho : P.amarelo, fonte: T, max: 480 }); });
  },
  grade(ctx, o, lt) {
    const col = 176, alt = 96; (o.linhas ?? []).forEach((l, i) => {
      const y = i * (o.vao ?? 330), n = 4; if (lt < l.t) return;
      surge(ctx, -440, y - 48, entra(lt, l.t), () => texto(ctx, l.rotulo, 0, 0, { tam: 48, cor: l.vence ? P.amarelo : P.branco, alinha: "left", max: 620 }));
      l.lugares.forEach((lugar, j) => { for (let m = 0; m < n; m++) { const f = lugar[m], k = entra(lt, l.t + 0.25 + m * 0.4), x = -440 + m * col + (col - 12) / 2, yy = y + j * (alt + 12) + alt / 2; if (m >= lugar.length) continue;
        surge(ctx, x, yy, k, () => { if (!f) { ctx.save(); ctx.setLineDash([16, 12]); ctx.strokeStyle = P.vermelho; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(-col / 2 + 9, -alt / 2 + 3, col - 18, alt - 6, 20); ctx.stroke(); ctx.restore(); texto(ctx, "vazio", 0, 2, { tam: 38, cor: P.rosa }); } else { caixa(ctx, -col / 2 + 6, -alt / 2, col - 12, alt, 22, P[CORES[f[0]]]); texto(ctx, f[0], -22, 4, { tam: 58, cor: P.branco, fonte: T }); texto(ctx, `${f[1]}º`, 32, 4, { tam: 40, cor: P.branco }); } }); } });
      surge(ctx, 380, y + alt + 6, entra(lt, l.t + 0.5 + l.lugares[0].length * 0.4), () => { caixa(ctx, -84, -90, 168, 180, 34, l.vence ? P.verde : P.vermelho); texto(ctx, l.total, 0, -18, { tam: 100, cor: P.branco, fonte: T }); texto(ctx, "min", 0, 52, { tam: 42, cor: P.branco }); });
    });
  },
};
export function desenhar(ctx, o, lt, t) { ctx.save(); ctx.translate(o.x ?? 540, o.y ?? 900); ctx.scale(o.escala ?? 1, o.escala ?? 1); MODOS[o.modo](ctx, o, lt, t); ctx.restore(); }
