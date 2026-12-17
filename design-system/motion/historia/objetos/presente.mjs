// Presentes do Natal: gravata, skate, livro, meias. Também no corpo ou na mão de alguém, e o rosto do elenco num círculo.
// presente: { item, x, y, escala, giro, flutua, em, ate, percurso: [{ em, x, y, escala, giro, dur, arco }] }
// na-pessoa: { item, pessoa: { igual ao elenco }, ponto: "pescoco" | "mao" | "maos", dx, dy, escala, giro, em, ate }
import { P } from "../paleta.mjs";
import { elipse, caixa, traco, poli, surge, entra, some } from "../desenho.mjs";
import { prog, ease, lerp, clamp, noise1, TAU } from "../../util.mjs";
import { ELENCO } from "../elenco.mjs";
import { estadoDe, desenharPersonagem } from "../personagem.mjs";

function gravata(ctx, t, pende) {   // pende: o nó fica na origem e o pano balança (para segurar ou vestir)
  ctx.save(); if (pende) ctx.rotate(Math.sin(t * 3.1) * 0.05); else ctx.translate(0, -105);
  const pano = () => { ctx.beginPath(); ctx.moveTo(-17, 24); ctx.lineTo(17, 24); ctx.lineTo(44, 176); ctx.lineTo(0, 226); ctx.lineTo(-44, 176); ctx.closePath(); };
  ctx.fillStyle = P.roxo; pano(); ctx.fill(); ctx.save(); pano(); ctx.clip();
  for (let i = 0; i < 6; i++) traco(ctx, [[-60, 78 + i * 40], [60, 34 + i * 40]], 13, P.amarelo);
  ctx.globalAlpha *= 0.2; poli(ctx, [[0, 20], [60, 20], [60, 240], [0, 240]], P.marinho); ctx.restore();
  poli(ctx, [[-27, -14], [27, -14], [18, 28], [-18, 28]], P.roxo); traco(ctx, [[-15, 2], [13, -6]], 8, P.amarelo); ctx.restore();
}
function skate(ctx) {
  for (const x of [-68, 68]) { caixa(ctx, x - 22, 14, 44, 18, 6, P.metalEscuro); elipse(ctx, x, 42, 25, 25, P.tinta); elipse(ctx, x, 42, 16, 16, P.amarelo); elipse(ctx, x, 42, 6, 6, P.branco); }
  traco(ctx, [[-128, -26], [-92, 4], [92, 4], [128, -26]], 30, P.laranja); traco(ctx, [[-128, -35], [-90, -7], [90, -7], [128, -35]], 9, P.tinta);
  for (const x of [-34, 0, 34]) poli(ctx, [[x - 12, 14], [x + 2, 14], [x + 12, -1], [x - 2, -1]], P.branco);
}
function livro(ctx) {
  ctx.save(); ctx.rotate(-0.08); caixa(ctx, -76, -100, 160, 206, 12, P.metal); caixa(ctx, -78, -96, 156, 194, 10, P.branco); for (const y of [88, 94]) traco(ctx, [[-70, y], [78, y]], 2, P.metal);
  caixa(ctx, -84, -106, 158, 190, 12, P.verde); caixa(ctx, -84, -106, 28, 190, 10, P.marinho); caixa(ctx, -36, -78, 90, 30, 8, P.creme); caixa(ctx, -36, -38, 60, 12, 6, P.verdeSuave);
  ctx.translate(12, 34); ctx.fillStyle = P.amarelo; ctx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 15 : 34, a = -TAU / 4 + (i * TAU) / 10; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.fill(); ctx.restore();
}
function meias(ctx, t) {
  for (const l of [1, -1]) { ctx.save(); ctx.translate(l * 46 - 12, -10); ctx.rotate(l * 0.12 + Math.sin(t * 4 + l) * 0.05);
    const f = () => { ctx.beginPath(); ctx.moveTo(-32, -100); ctx.lineTo(32, -100); ctx.lineTo(32, 18); ctx.quadraticCurveTo(36, 36, 76, 48); ctx.quadraticCurveTo(102, 62, 92, 86); ctx.quadraticCurveTo(86, 100, 62, 100); ctx.lineTo(-4, 100); ctx.quadraticCurveTo(-36, 96, -32, 60); ctx.closePath(); };
    ctx.fillStyle = P.tomate; f(); ctx.fill(); ctx.save(); f(); ctx.clip(); for (const y of [-52, -14, 24]) caixa(ctx, -40, y, 80, 15, 0, P.creme); elipse(ctx, 92, 84, 34, 40, P.creme); elipse(ctx, -24, 88, 30, 30, P.creme); ctx.restore(); caixa(ctx, -38, -112, 76, 32, 12, P.creme); ctx.restore(); }
}
export function itemDe(ctx, item, t = 0, pende = false) { ({ gravata, skate, livro, meias })[item](ctx, t, pende); }

// O item num disco branco, para ser lido sobre fundo de cor. r = raio.
export function discoDe(ctx, item, x, y, r, t, anel = P.branco) {
  ctx.save(); ctx.translate(x, y); elipse(ctx, 0, 8, r + 9, r + 9, P.sombra); elipse(ctx, 0, 0, r + 9, r + 9, anel); elipse(ctx, 0, 0, r, r, P.branco);
  const e = (r / 100) * (item === "skate" ? 0.6 : 0.68); ctx.scale(e, e); if (item === "skate") ctx.rotate(-0.22); itemDe(ctx, item, t); ctx.restore();
}

// Cabeça e ombros de alguém do elenco num círculo (o chapéu pode sair por cima).
export function rostoDe(ctx, quem, x, y, r, t, { humor = "neutro", olha = 0, acoes = [], lt = 0, cor = "ceuClaro", anel = P.branco } = {}) {
  const v = ELENCO[quem], e = r / 190, cab = -448 * v.altura - 128;
  ctx.save(); ctx.translate(x, y); elipse(ctx, 0, 8, r + 12, r + 12, P.sombra); elipse(ctx, 0, 0, r + 12, r + 12, anel); elipse(ctx, 0, 0, r, r, P[cor]);
  ctx.beginPath(); ctx.moveTo(-r, 0); ctx.lineTo(-r * 1.3, -r * 2); ctx.lineTo(r * 1.3, -r * 2); ctx.lineTo(r, 0); ctx.arc(0, 0, r, 0, Math.PI); ctx.clip();
  desenharPersonagem(ctx, v, { x: 0, y: -(cab + 34) * e, escala: e, humor, olha, acoes }, lt, t, 0); ctx.restore();
}

// Repete a conta do esqueleto (personagem.mjs) para achar o pescoço ou as mãos e deixa `fn` desenhar ali.
export function noCorpo(ctx, p, lt, t, fn) {
  const v = ELENCO[p.quem], s = estadoDe(p, lt), semente = v.nome.length * 7 + v.nome.charCodeAt(0), respira = Math.sin(t * 2.4 + semente) * 3;
  const ombroY = -448 * v.altura + respira, andaY = s.andando ? -Math.abs(Math.sin(lt * 15)) * 14 : 0, esp = s.olha < -0.05 ? -1 : 1;
  const osc = s.oscila ? [Math.sin((lt * TAU * s.oscila[2]) / 2) * s.oscila[0], Math.sin(lt * TAU * s.oscila[2]) * s.oscila[1]] : [0, 0], bal = s.andando ? Math.sin(lt * 15) * 46 * s.andando : 0;
  const alcanca = ([x, y], l) => { const o = [l * 76 * v.largura, ombroY + 14], d = Math.hypot(x - o[0], y - o[1]); return d <= 238 ? [x, y] : [o[0] + ((x - o[0]) / d) * 238, o[1] + ((y - o[1]) / d) * 238]; };
  const gesto = alcanca([esp * (s.d[0] + osc[0] + bal), s.d[1] * v.altura + osc[1] + respira], esp), outra = alcanca([esp * (s.e[0] - bal), s.e[1] * v.altura + respira], -esp);
  ctx.save(); ctx.translate(s.x, s.y); ctx.scale(s.escala, s.escala); ctx.translate(0, andaY - s.pulo); ctx.rotate(s.andando * 0.05 + noise1(t * 0.5, semente) * 0.012);
  fn({ v, s, gesto, outra, pescoco: [0, ombroY + 2], esp }); ctx.restore();
}

export function desenhar(ctx, o, lt, t) {
  let s = { x: o.x ?? 540, y: o.y ?? 900, escala: o.escala ?? 1, giro: o.giro ?? 0 }, sobe = 0;
  for (const p of o.percurso ?? []) { const k = prog(lt, p.t, p.t + (p.dur ?? 0.5), ease.inOutCubic); if (k <= 0) break; const n = {}; for (const c in s) n[c] = p[c] == null ? s[c] : lerp(s[c], p[c], k); s = n; sobe = Math.sin(Math.PI * k) * (p.arco ?? 0); }
  surge(ctx, s.x, s.y - sobe + (o.flutua ? Math.sin(t * 2.4) * o.flutua : 0), entra(lt, o.t ?? 0) * some(lt, o.ate), () => { ctx.scale(s.escala, s.escala); ctx.rotate(s.giro); itemDe(ctx, o.item, t); });
}

export const naPessoa = {
  desenhar(ctx, o, lt, t) {
    if (lt < (o.t ?? 0) || (o.ate != null && lt > o.ate)) return;
    noCorpo(ctx, o.pessoa, lt, t, ({ v, gesto, outra, pescoco }) => {
      const pt = o.ponto === "pescoco" ? pescoco : o.ponto === "maos" ? [(gesto[0] + outra[0]) / 2, (gesto[1] + outra[1]) / 2] : gesto;
      ctx.save(); ctx.translate(pt[0] + (o.dx ?? 0), pt[1] + (o.dy ?? 0)); const e = clamp(entra(lt, o.t ?? 0), 0, 1.1) * (o.escala ?? 1); ctx.scale(e, e); ctx.rotate(o.giro ?? 0); itemDe(ctx, o.item, t, o.ponto !== "maos"); ctx.restore();
      if (o.ponto === "maos") { elipse(ctx, ...gesto, 27, 27, v.pele); elipse(ctx, ...outra, 27, 27, v.pele); } else if (o.ponto === "mao") elipse(ctx, ...gesto, 27, 27, v.pele);
    });
  },
};
