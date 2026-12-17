// Rede do almoço: três caminhos do início ao almoço. Cada bola enche no ritmo dos seus minutos; a mais demorada acende.
// { y, marcos: [entra, começa a contar, fim da conta, destaque], rotas: [{ nos: [{ nome, min, cor, tinta }], dy }], critico: 1 }
import { P } from "../paleta.mjs";
import { elipse, caixa, traco, texto, surge, entra, FONTE } from "../desenho.mjs";
import { prog, ease, clamp, TAU, lerp } from "../../util.mjs";

const raio = (min) => 19 * Math.sqrt(min);   // a área da bola é proporcional aos minutos
function prato(ctx, e) { ctx.save(); ctx.scale(e, e); elipse(ctx, 0, 0, 62, 62, P.branco); elipse(ctx, 0, 0, 42, 42, P.ceuClaro); ctx.fillStyle = P.creme; ctx.beginPath(); ctx.arc(0, 0, 36, Math.PI * 0.5, Math.PI * 1.5); ctx.fill(); ctx.fillStyle = P.feijao; ctx.beginPath(); ctx.arc(0, 0, 36, -Math.PI * 0.5, Math.PI * 0.12); ctx.lineTo(0, 0); ctx.fill(); ctx.fillStyle = P.alface; ctx.beginPath(); ctx.arc(0, 0, 36, Math.PI * 0.12, Math.PI * 0.5); ctx.lineTo(0, 0); ctx.fill(); ctx.restore(); }

export function desenhar(ctx, o, lt, t) {
  const [a = 0, b = 0.8, c = 3, d = 2] = o.marcos ?? [], y = o.y ?? 960, critico = o.critico ?? 1;
  const totais = o.rotas.map((r) => r.nos.reduce((s, n) => s + n.min, 0)), fim = Math.max(...totais), s = fim * prog(lt, b, c), k = prog(lt, d, d + 0.35);
  const ini = [112, y], alm = [935, y], pos = o.rotas.map((r) => r.nos.map((n, i) => [r.nos.length === 1 ? 535 : [375, 690][i], y + r.dy]));
  const ordem = o.rotas.map((_, i) => i).sort((p, q) => (p === critico) - (q === critico));
  for (const i of ordem) {
    const r = o.rotas[i], forte = i === critico, pts = [ini, ...pos[i], alm];
    ctx.save(); ctx.globalAlpha = forte ? 1 : 1 - 0.55 * k;
    let antes = 0;
    pts.slice(1).forEach((p, j) => {   // trechos: cinza, e acesos quando a tarefa anterior termina
      const q = pts[j], cresce = prog(lt, a + j * 0.14, a + j * 0.14 + 0.35, ease.outCubic), feito = j === 0 ? prog(s, 0, 1.5) : clamp((s - antes) / 1.5);
      if (cresce > 0) traco(ctx, [q, [lerp(q[0], p[0], cresce), lerp(q[1], p[1], cresce)]], 16, "rgba(255,255,255,.28)");
      if (feito > 0 && (j === 0 ? s > 0 : true) && s > 0) traco(ctx, [q, [lerp(q[0], p[0], feito), lerp(q[1], p[1], feito)]], 16, P.branco);
      if (forte && k > 0) traco(ctx, [q, [lerp(q[0], p[0], k), lerp(q[1], p[1], k)]], 26 + Math.sin(t * 7) * 4, P.amarelo);
      if (j < r.nos.length) antes += r.nos[j].min;
    });
    let m = 0;
    r.nos.forEach((n, j) => {
      const [x, yy] = pos[i][j], R = raio(n.min), f = clamp((s - m) / n.min); m += n.min;
      surge(ctx, x, yy, entra(lt, a + 0.12 + i * 0.1 + j * 0.1), () => {
        const bate = forte ? 1 + k * 0.04 * Math.sin(t * 7) : 1; ctx.scale(bate, bate);
        elipse(ctx, 0, 0, R + 17, R + 17, forte && k > 0 ? P.amarelo : P.branco); elipse(ctx, 0, 0, R + 4, R + 4, P.marinho);
        ctx.save(); ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.clip(); ctx.globalAlpha *= 0.35; elipse(ctx, 0, 0, R, R, P[n.cor]); ctx.globalAlpha /= 0.35;
        ctx.fillStyle = P[n.cor]; ctx.beginPath(); ctx.moveTo(-R, R);   // enche com onda
        for (let q = -R; q <= R; q += 8) ctx.lineTo(q, R - 2 * R * f * 1.04 + Math.sin(q / 16 + t * 6) * (f > 0 && f < 1 ? 5 : 0)); ctx.lineTo(R, R); ctx.fill(); ctx.restore();
        texto(ctx, `${n.min}`, 0, R > 80 ? -6 : 2, { tam: R * 0.8, cor: f > 0.55 ? P[n.tinta ?? "branco"] : P.branco, fonte: FONTE.titulo });
        if (R > 80) texto(ctx, "min", 0, R * 0.5, { tam: R * 0.28, cor: f > 0.3 ? P[n.tinta ?? "branco"] : P.branco });
        if (R > 110) texto(ctx, n.nome, 0, -R * 0.55, { tam: 44, cor: P.branco }); else if (r.nos.length === 1) texto(ctx, n.nome, R + 34, r.dy < 0 ? -34 : 34, { tam: 50, cor: P.branco, alinha: "left" }); else texto(ctx, n.nome, 0, R + 46, { tam: 42, cor: forte && k > 0 ? P.amarelo : P.branco });
      });
    });
    ctx.restore();
  }
  surge(ctx, ...ini, entra(lt, a), () => { elipse(ctx, 0, 0, 52, 52, P.branco); ctx.fillStyle = P.verde; ctx.beginPath(); ctx.moveTo(-15, -25); ctx.lineTo(27, 0); ctx.lineTo(-15, 25); ctx.closePath(); ctx.fill(); });
  const pronto = entra(lt, c, 0.4);
  surge(ctx, ...alm, entra(lt, a + 0.4), () => {
    if (pronto > 0) { ctx.save(); ctx.rotate(t * 0.8); for (let i = 0; i < 10; i++) { ctx.rotate(TAU / 10); caixa(ctx, -7, -82 - 30 * pronto, 14, 34 * pronto, 7, P.amarelo); } ctx.restore(); }
    elipse(ctx, 0, 0, 76, 76, pronto > 0 ? P.verde : P.metalEscuro); prato(ctx, 0.96 + 0.1 * pronto); texto(ctx, "almoço", -4, 152, { tam: 44, cor: P.branco });
  });
}
