// A mala de verdade, no chão do quarto. y = chão.
// { x, y, escala, cor: "tomate", modo: "estufada" | "em-pe", violao: true (braço para fora), pessoa: { quem está sentado, igual ao elenco }, fecha: { em }, estoura: { em } }
// "violao": o violão em pé, que voa para as costas de alguém: { x, y, giro, escala, percurso: [{ em, x, y, giro, escala, dur, arco }] }
import { P } from "../paleta.mjs";
import { elipse, caixa, traco, surge, entra, poli } from "../desenho.mjs";
import { prog, ease, lerp, hash, TAU, clamp } from "../../util.mjs";
import { ELENCO } from "../elenco.mjs";
import { estadoDe } from "../personagem.mjs";
import { violaoDe, coisaDe } from "./bagagem.mjs";

const PANOS = ["amarelo", "rosa", "azul", "creme", "roxo", "laranja", "verdeSuave"];
export const ALTURA = 372;   // do chão ao topo da tampa, com a mala estufada e escala 1

function pernasSentadas(ctx, p, lt, t) {
  const v = ELENCO[p.quem], s = estadoDe(p, lt); ctx.save(); ctx.translate(s.x, s.y); ctx.scale(s.escala, s.escala); ctx.translate(0, -s.pulo - 212 * v.altura);
  for (const l of [-1, 1]) { const chute = Math.sin(t * 5 + l) * 10 + s.pulo * 0.25; traco(ctx, [[l * 40 * v.largura, -8], [l * 66 * v.largura, 26], [l * 64 * v.largura + chute * 0.5, 150 - Math.abs(chute) * 0.4]], 58, v.calca); ctx.fillStyle = v.sapato; ctx.beginPath(); ctx.roundRect(l * 64 * v.largura + chute * 0.5 - 36, 146 - Math.abs(chute) * 0.4, 74, 40, [20, 20, 10, 10]); ctx.fill(); }
  ctx.restore();
}

export function desenhar(ctx, o, lt, t) {
  const cor = P[o.cor ?? "tomate"], escuro = P[o.escuro ?? "vermelho"], e = o.escala ?? 1;
  ctx.save(); ctx.translate(o.x, o.y ?? 1560); ctx.scale(e, e);
  if (o.modo === "em-pe") {
    elipse(ctx, 0, 6, 190, 24, P.sombra); traco(ctx, [[-70, -440], [-70, -590], [70, -590], [70, -440]], 20, P.metalEscuro); caixa(ctx, -62, -612, 124, 36, 18, P.marinho);
    for (const x of [-118, 118]) elipse(ctx, x, -14, 24, 24, P.tinta); caixa(ctx, -176, -470, 352, 452, 54, escuro); caixa(ctx, -164, -460, 328, 420, 44, cor);
    ctx.save(); ctx.globalAlpha *= 0.28; for (const x of [-96, -32, 32, 96]) caixa(ctx, x - 9, -430, 18, 360, 9, P.marinho); ctx.restore();
    ctx.save(); ctx.translate(64, -340); ctx.rotate(0.16); caixa(ctx, -50, -38, 100, 76, 12, P.creme); const n = [[-22, 14], [22, 4], [2, -18]]; traco(ctx, [...n, n[0]], 6, P.verde); for (const p of n) elipse(ctx, ...p, 9, 9, P.verde); ctx.restore(); elipse(ctx, -72, -150, 38, 38, P.amarelo); ctx.restore(); return;
  }
  const pulo = o.pessoa ? estadoDe(o.pessoa, lt).pulo : 0, arfa = Math.sin(t * 9) * 3, voa = o.estoura ? prog(lt, o.estoura.t, o.estoura.t + 0.6, ease.outCubic) : 0;
  const vao = 104 + pulo * 0.3 + arfa + voa * 40, topo = -150 - vao;   // vao: quanto a roupa segura a tampa aberta
  elipse(ctx, 0, 6, 400, 30, P.sombra);
  if (o.violao) { ctx.save(); ctx.translate(262, -215 - pulo * 0.2); ctx.rotate(-0.32 + Math.sin(t * 9) * 0.012); ctx.scale(1.15, 1.15); violaoDe(ctx); ctx.restore(); }
  // roupa espremida entre as duas metades
  for (let i = 0; i < 11; i++) { const x = -330 + i * 66, r = 44 + hash(i, 3) * 20; elipse(ctx, x, -150 - vao * 0.5, r, vao * 0.62 + hash(i, 8) * 16, P[PANOS[i % 7]]); }
  for (let i = 0; i < 5; i++) { const x = -300 + i * 148, c = P[PANOS[(i * 3 + 1) % 7]]; traco(ctx, [[x, -150 - vao * 0.35], [x + 16, -108], [x + 8 + Math.sin(t * 6 + i) * 5, -62 + hash(i, 4) * 30]], 40, c); }
  caixa(ctx, -372, -148, 744, 148, 40, escuro); caixa(ctx, -360, -138, 720, 122, 32, cor); caixa(ctx, -372, -156, 744, 22, 10, P.marinho);
  for (const x of [-210, 210]) caixa(ctx, x - 24, -158, 48, 46, 10, P.metal);
  ctx.save(); ctx.translate(0, topo); ctx.rotate((o.violao ? -0.035 : 0) + Math.sin(t * 9) * 0.006 - voa * 1.1); if (voa > 0) ctx.translate(-980 * voa, -560 * voa);
  caixa(ctx, -372, -118, 744, 122, 40, escuro); caixa(ctx, -360, -110, 720, 96, 32, cor); caixa(ctx, -372, -10, 744, 22, 10, P.marinho); for (const x of [-210, 210]) caixa(ctx, x - 20, -6, 40, 34, 8, P.metalEscuro);
  ctx.restore(); ctx.restore();
  if (o.pessoa) pernasSentadas(ctx, o.pessoa, lt, t);
  if (o.estoura && lt > o.estoura.t) {   // a roupa voa para todo lado
    const u = lt - o.estoura.t; for (let i = 0; i < 20; i++) { const a = -Math.PI / 2 + (hash(i, 1) - 0.5) * 2.6, v = 1150 + hash(i, 2) * 750, x = o.x + Math.cos(a) * v * u * 0.75, y = (o.y ?? 1560) - 240 + Math.sin(a) * v * u + 1250 * u * u; ctx.save(); ctx.translate(x, y); ctx.rotate(a + u * (hash(i, 5) - 0.5) * 9); const q = i % 5; ctx.scale(0.62, 0.62);
      if (q === 0) coisaDe(ctx, "tenis"); else if (q === 1) coisaDe(ctx, "toalha"); else { const c = P[PANOS[i % 7]]; poli(ctx, [[-54, -60], [-112, -24], [-86, 24], [-58, 8], [-58, 92], [58, 92], [58, 8], [86, 24], [112, -24], [54, -60], [0, -38]], c); } ctx.restore(); }
  }
}

export const violao = {
  desenhar(ctx, o, lt, t) {
    let s = { x: o.x, y: o.y, giro: o.giro ?? 0, escala: o.escala ?? 1 }, sobe = 0;
    for (const p of o.percurso ?? []) { const k = prog(lt, p.t, p.t + (p.dur ?? 0.5), ease.inOutCubic); if (k <= 0) break; const n = {}; for (const c in s) n[c] = p[c] == null ? s[c] : lerp(s[c], p[c], k); s = n; sobe = Math.sin(Math.PI * k) * (p.arco ?? 0); }
    const pulo = o.pessoa && sobe === 0 ? estadoDe(o.pessoa, lt).pulo * (o.pessoa.escala ?? 1.2) : 0;
    surge(ctx, s.x, s.y - sobe - pulo, entra(lt, o.t ?? 0), () => { ctx.rotate(s.giro); ctx.scale(s.escala, s.escala); violaoDe(ctx); });
  },
};
