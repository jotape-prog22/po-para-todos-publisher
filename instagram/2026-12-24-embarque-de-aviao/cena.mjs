// Embarque de avião: simulação viva (sim.mjs) desenhada como radar/planta técnica, com câmera de perspectiva própria.
// Tudo é função pura do tempo: a simulação e a busca são calculadas uma vez em preparar() e consultadas por instante.
// Fontes (SIL Open Font License 1.1, baixadas de github.com/google/fonts):
//   B612 Mono — Copyright 2012 The B612 Project Authors (a fonte feita para cabine de avião da Airbus)
//   Saira Condensed — Copyright 2016 The Saira Project Authors
import { clamp, lerp, ease, smoothstep, prog, pulse, springStep, hash, noise1, TAU } from "../../design-system/motion/util.mjs";
import { carregarFonte, marca, legenda as desenharLegenda } from "../../design-system/motion/livre/ajuda.mjs";
import { simular, malas, ordemTras, ordemAleatoria, ordemSteffen, fileiraDe, lugarDe, N, FILEIRAS } from "./sim.mjs";

const MONO = '"B612 Mono"', TIT = '"Saira Condensed"';
const COR = { fundo: "#050C16", marinho: "#0E2841", linha: "#6FB4E0", branco: "#EAF6FF", anda: [190, 240, 255], mala: [140, 255, 60], espera: [255, 140, 50], senta: [84, 160, 222], fora: [96, 128, 160], verde: "#8CFF3C", ambar: "#FF9A3C", marca: "#51AA04" };
const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mistura = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const milhar = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ".");

// ---------- mundo (unidades: 48 = uma fileira) ----------
const P = 48, W = 108, NARIZ = 165, FIM = 12.75 * P, CAUDA = 190;
const AV = [{ x: -300 }, { x: 0 }, { x: 300 }];
const xPoltrona = (l) => (l < 3 ? -(31 + (2 - l) * 27) : 31 + (l - 3) * 27);
const parede = (y) => (y < -24 ? W * Math.sqrt(Math.max(0, 1 - ((y + 24) / NARIZ) ** 2)) : y > FIM ? W * (1 - 0.82 * Math.pow((y - FIM) / CAUDA, 1.7)) : W);
function casa(c) {                                     // casa da fila → ponto no chão (fora do avião a fila dobra pela porta e sobe)
  if (c >= 0) return [0, c * P];
  if (c >= -1) return [lerp(-W - 6, 0, c + 1), 0];
  const k = -c - 1; return [lerp(-W - 6, -W - 42, Math.min(1, k)), -Math.max(0, k - 0.35) * 34];
}

let SIMS = null, BUSCA = null, brilho = null, anel = null, off = null;

export async function preparar({ base }) {
  await Promise.all([
    carregarFonte("B612 Mono", base + "B612Mono-Bold.woff2", { weight: "700" }),
    carregarFonte("Saira Condensed", base + "SairaCondensed-Bold.woff2", { weight: "700" }),
    carregarFonte("Saira Condensed", base + "SairaCondensed-ExtraBold.woff2", { weight: "800" }),
  ]);
  const m = malas();
  SIMS = [ordemTras(), ordemAleatoria(), ordemSteffen()].map((ordem) => {
    const r = simular(ordem, m, true), lugar = new Int16Array(N), pe = Array.from({ length: N }, () => []);
    ordem.forEach((p, i) => { lugar[p] = i; });
    r.hist.forEach((h) => h.vizinhos.forEach((q) => pe[q].push([h.mala[1] - 8, h.sai + 10])));
    return { ...r, ordem, lugar, pe, entra: ordem.map((p) => r.hist[p].mov[0][0]) };
  });
  const b = await (await fetch(base + "otimizacao.json")).json(), o = ordemAleatoria(), fotos = [[0, [...o], b.inicio]];
  for (const [n, i, j, t] of b.aceitas) { [o[i], o[j]] = [o[j], o[i]]; fotos.push([n, [...o], t]); }
  BUSCA = { ...b, fotos };
  const bolha = (f) => { const c = document.createElement("canvas"); c.width = c.height = 128; f(c.getContext("2d")); return c; };
  const cores = { anda: COR.anda, mala: COR.mala, espera: COR.espera, senta: COR.senta, fora: COR.fora };
  brilho = Object.fromEntries(Object.entries(cores).map(([k, c]) => [k, bolha((g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, rgb(c, 1)); r.addColorStop(0.12, rgb(c, 0.75)); r.addColorStop(0.35, rgb(c, 0.2)); r.addColorStop(1, rgb(c, 0)); g.fillStyle = r; g.fillRect(0, 0, 128, 128); })]));
  off = document.createElement("canvas"); off.width = 270; off.height = 480;
}

// ---------- consulta da simulação ----------
function estado(K, p, s) {
  const S = SIMS[K], h = S.hist[p], f = fileiraDe(p), xp = xPoltrona(lugarDe(p));
  if (s < h.mov[0][0]) {
    let n = 0; while (n < N && S.entra[n] <= s) n++;
    const E = n ? n - 1 + ease.inOutQuad(clamp((s - S.entra[n - 1]) / 10)) : 0;
    const [x, y] = casa(-(1 + S.lugar[p] - E)); return { x, y, h: 20, e: "fora" };
  }
  if (s < h.sai) {
    let m = h.mov[0]; for (const v of h.mov) { if (v[0] > s) break; m = v; }
    const u = clamp((s - m[0]) / (m[1] - m[0])), [x, y] = casa(lerp(m[2], m[3], u));
    if (h.mala && s >= h.mala[0]) return { x, y, h: 20, e: "mala", k: clamp((s - h.mala[0]) / (h.mala[1] - h.mala[0])) };
    return { x, y, h: 20, e: s - m[1] > 5 ? "espera" : "anda", par: clamp((s - m[1] - 5) / 8) };
  }
  const u = ease.inOutQuad(clamp((s - h.sai) / (h.senta - h.sai))); let x = lerp(0, xp, u), y = f * P;
  for (const [a, b] of S.pe[p]) if (s > a && s < b) { const q = Math.sin(Math.PI * clamp((s - a) / (b - a))); x = lerp(x, Math.sign(xp) * 14, q * 0.9); y -= 17 * q; }
  return { x, y, h: lerp(20, 15, u), e: "senta", u };
}
function contar(K, s) {
  const c = { mala: 0, parados: 0, sentados: 0 };
  SIMS[K].hist.forEach((h, p) => { if (s >= h.senta) c.sentados++; else if (s >= h.mov[0][0] && s < h.sai) { const e = estado(K, p, s); if (e.e === "mala") c.mala++; else if (e.e === "espera") c.parados++; } });
  return c;
}

// ---------- chaves (câmera e relógio da simulação) atravessam os planos ----------
const curva = (n) => ease[n] ?? ease.inOutCubic;
let chaves = null;
function montarChaves(comp) {
  if (chaves?.comp === comp) return chaves;
  const pega = (campo) => comp.cenas.flatMap((c) => (c[campo] ?? []).map((k) => ({ ...k, t: c.inicio + (k.t ?? 0) }))).sort((a, b) => a.t - b.t);
  return (chaves = { comp, cam: pega("camera"), rel: pega("relogio") });
}
function trecho(ks, t) {
  if (t <= ks[0].t) return [ks[0], ks[0], 0];
  for (let i = 1; i < ks.length; i++) if (t < ks[i].t) return [ks[i - 1], ks[i], curva(ks[i].curva)(clamp((t - ks[i - 1].t) / Math.max(1e-4, ks[i].t - ks[i - 1].t)))];
  return [ks.at(-1), ks.at(-1), 0];
}
const passoEm = (C, t) => { const [a, b, k] = trecho(C.rel, t); return lerp(a.s, b.s, k); };
function cameraEm(C, t) {
  const [a, b, k] = trecho(C.cam, t), v = (c, d) => lerp(a[c] ?? d, b[c] ?? d, k);
  const z = Math.exp(lerp(Math.log(a.z), Math.log(b.z), k)), p = (v("p", 0) * Math.PI) / 180, g = (v("g", 0) * Math.PI) / 180;
  const bal = 0.0035 * noise1(t * 0.5, 3);
  return { x: v("x", 0), y: v("y", 0), z, cy: v("cy", 900), cp: Math.cos(p), sp: Math.sin(p), cg: Math.cos(g + bal), sg: Math.sin(g + bal), D: 1500 / z, p };
}
// ponto do mundo → [x, y, escala] na tela (escala ≤ 0: atrás da câmera)
function proj(c, x, y, h = 0) {
  const dx = x - c.x, dy = y - c.y, rx = dx * c.cg - dy * c.sg, ry = dx * c.sg + dy * c.cg;
  const prof = c.D - (ry * c.sp + h * c.cp);
  if (prof < c.D * 0.12) return null;
  const e = (c.D * c.z) / prof; return [540 + rx * e, c.cy + (ry * c.cp - h * c.sp) * e, e];
}
function linha(ctx, c, pts) {
  let aberto = false; for (const q of pts) { const s = proj(c, ...q); if (!s) { aberto = false; continue; } if (aberto) ctx.lineTo(s[0], s[1]); else ctx.moveTo(s[0], s[1]); aberto = true; }
}
function poli(ctx, c, pts) { const s = pts.map((q) => proj(c, ...q)); if (s.some((q) => !q)) return false; ctx.beginPath(); s.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath(); return s; }
const circulo = (x, y, r, h = 0, a0 = 0, a1 = TAU, n = 28) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n) - Math.PI / 2; return [x + r * Math.cos(a), y + r * Math.sin(a), h]; });

// ---------- cenário ----------
function chao(ctx, c, t, W2, H) {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#071425"); g.addColorStop(0.5, "#0A1C31"); g.addColorStop(1, "#040A13"); ctx.fillStyle = g; ctx.fillRect(0, 0, W2, H);
  const r = ctx.createRadialGradient(540, c.cy, 60, 540, c.cy, 1000); r.addColorStop(0, "rgba(24,66,104,.6)"); r.addColorStop(1, "rgba(14,40,65,0)"); ctx.fillStyle = r; ctx.fillRect(0, 0, W2, H);
  const passo = 48, al = 1500 / c.z, x0 = Math.floor((c.x - al) / passo) * passo, x1 = c.x + al, y0 = Math.floor((c.y - al * 1.6) / passo) * passo, y1 = c.y + al;
  ctx.lineWidth = 1.2;
  for (const forte of [0, 1]) {
    ctx.beginPath();
    for (let x = x0; x <= x1; x += passo) if ((Math.round(x / passo) % 4 === 0) === !!forte) { const l = []; for (let k = 0; k <= 8; k++) l.push([x, lerp(y0, y1, k / 8), -6]); linha(ctx, c, l); }
    for (let y = y0; y <= y1; y += passo) if ((Math.round(y / passo) % 4 === 0) === !!forte) linha(ctx, c, [[x0, y, -6], [x1, y, -6]]);
    ctx.strokeStyle = `rgba(111,180,224,${forte ? 0.13 : 0.05})`; ctx.stroke();
  }
  // varredura do radar: leque que gira em torno do alvo da câmera
  const a0 = t * 1.15, R = 1250 / c.z; ctx.save(); ctx.globalCompositeOperation = "lighter";
  for (let k = 0; k < 26; k++) { const a = a0 - k * 0.032; if (poli(ctx, c, [[c.x, c.y, -6], [c.x + R * Math.cos(a), c.y + R * Math.sin(a), -6], [c.x + R * Math.cos(a - 0.034), c.y + R * Math.sin(a - 0.034), -6]])) { ctx.fillStyle = `rgba(81,170,4,${0.085 * (1 - k / 26) ** 2})`; ctx.fill(); } }
  for (const q of [0.35, 0.65, 0.95]) { ctx.beginPath(); linha(ctx, c, circulo(c.x, c.y, R * q, -6, 0, TAU, 64)); ctx.strokeStyle = "rgba(111,180,224,.07)"; ctx.stroke(); }
  ctx.restore();
}

function aviao(ctx, c, K, s, { a = 1, dy = 0, asa = 0, corredor = 0, janelas = 0, rel = 0 } = {}) {
  if (a <= 0.01) return;
  const X = AV[K].x, S = SIMS[K], lado = [-1, 1];
  const meio = proj(c, X, 300 + dy); if (!meio) return;
  ctx.save(); ctx.globalAlpha = a; ctx.lineJoin = "round"; ctx.lineCap = "round";
  const contorno = []; for (let y = -24 - NARIZ; y < FIM + CAUDA; y += y < -24 ? 9 : y > FIM ? 18 : P / 2) contorno.push(y);
  const corpo = [...contorno.map((y) => [X + parede(y), y + dy]), ...contorno.slice().reverse().map((y) => [X - parede(y), y + dy])];
  if (poli(ctx, c, corpo)) { ctx.fillStyle = "rgba(9,27,46,.72)"; ctx.fill(); }
  // asas (raiz em planta; abrem inteiras na decolagem)
  for (const l of lado) { const L = lerp(46, 430, asa), q = proj(c, X + l * W, 200 + dy), f = proj(c, X + l * (W + L), 200 + dy + L * 0.5); if (!q || !f) continue;
    const g = ctx.createLinearGradient(q[0], q[1], f[0], f[1]); g.addColorStop(0, "rgba(111,180,224,.75)"); g.addColorStop(1, `rgba(111,180,224,${0.75 * asa})`);
    ctx.strokeStyle = g; ctx.lineWidth = 2.2; ctx.beginPath(); linha(ctx, c, [[X + l * W, 200 + dy], [X + l * (W + L), 200 + dy + L * 0.5], [X + l * (W + L), 200 + dy + L * 0.5 + lerp(80, 46, asa)], [X + l * W, 372 + dy]]); ctx.stroke(); }
  // parede dupla, com a porta aberta à esquerda
  { const y0 = FIM + CAUDA - 18 + dy, w0 = parede(FIM + CAUDA - 18); ctx.strokeStyle = "rgba(140,205,245,.95)"; ctx.lineWidth = 3 * clamp(meio[2] / 1.4, 0.8, 2); ctx.beginPath(); linha(ctx, c, Array.from({ length: 13 }, (_, i) => [X - w0 * Math.cos((i / 12) * Math.PI), y0 + 26 * Math.sin((i / 12) * Math.PI)])); ctx.stroke();
    ctx.lineWidth = 2; ctx.strokeStyle = "rgba(111,180,224,.6)"; ctx.beginPath(); for (const l of lado) linha(ctx, c, [[X + l * parede(FIM + 104), FIM + 104 + dy], [X + l * 128, FIM + 160 + dy], [X + l * 128, FIM + 186 + dy], [X + l * parede(FIM + 164), FIM + 170 + dy]]); linha(ctx, c, [[X, FIM + 96 + dy], [X, FIM + 194 + dy]]); ctx.stroke(); }
  for (const [rec, lw, al] of [[0, 3, 0.95], [7, 1.2, 0.4]]) { ctx.beginPath();
    for (const l of lado) { const dir = contorno.map((y) => [X + l * Math.max(0, parede(y) - rec), y + dy, 0]); if (l < 0) { linha(ctx, c, dir.filter((q) => q[1] - dy <= -15)); linha(ctx, c, dir.filter((q) => q[1] - dy >= 15)); } else linha(ctx, c, dir); }
    ctx.strokeStyle = `rgba(140,205,245,${al})`; ctx.lineWidth = lw * clamp(meio[2] / 1.4, 0.8, 2); ctx.stroke(); }
  // corredor
  ctx.beginPath(); for (const l of lado) linha(ctx, c, Array.from({ length: 14 }, (_, i) => [X + l * 17, (i - 0.5) * P + dy])); ctx.strokeStyle = "rgba(111,180,224,.38)"; ctx.lineWidth = 1.4; ctx.stroke();
  if (corredor > 0) { // luzes de pista: setas que correm para a frente do avião
    ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.strokeStyle = COR.verde;
    if (poli(ctx, c, [[X - 16, -0.4 * P + dy], [X + 16, -0.4 * P + dy], [X + 16, 12.5 * P + dy], [X - 16, 12.5 * P + dy]])) { ctx.globalAlpha = a * corredor * 0.16; ctx.fillStyle = COR.verde; ctx.fill(); }
    for (let i = 0; i < 18; i++) { const u = (i / 18 + 1 - ((rel * 0.55) % 1)) % 1, y = lerp(-0.2, 12.3, u) * P + dy; ctx.globalAlpha = a * corredor * Math.min(1, 6 * u, 6 * (1 - u)) * (0.65 + 0.35 * (1 - u)); ctx.lineWidth = 6 * clamp(meio[2] / 1.2, 0.8, 2); ctx.beginPath(); linha(ctx, c, [[X - 11, y + 11], [X, y], [X + 11, y + 11]]); ctx.stroke(); }
    ctx.restore(); }
  // poltronas, da frente para o fundo (o fundo fica mais perto da câmera inclinada)
  const det = clamp((meio[2] - 0.8) / 1.2);
  for (let f = 1; f <= FILEIRAS; f++) for (let l = 0; l < 6; l++) {
    const p = (f - 1) * 6 + l, x = X + xPoltrona(l), y = f * P + dy, h = S.hist[p], on = clamp((s - h.senta + 4) / 10), jan = janelas * (l === 0 || l === 5 ? 1 : 0);
    const q = poli(ctx, c, [[x - 11, y - 13, 8], [x + 11, y - 13, 8], [x + 11, y + 12, 8], [x - 11, y + 12, 8]]); if (!q || q[0][1] > 2100 || q[2][1] < -200) continue;
    ctx.fillStyle = on ? `rgba(46,116,176,${0.2 + 0.5 * on})` : "rgba(20,48,78,.55)"; ctx.fill();
    ctx.strokeStyle = jan ? `rgba(140,255,60,${0.35 + 0.65 * jan})` : `rgba(111,180,224,${0.34 + 0.4 * on})`; ctx.lineWidth = jan ? 2.6 : 1.3 + 0.5 * det; ctx.stroke();
    if (c.sp > 0.15 && poli(ctx, c, [[x - 11, y + 12, 8], [x + 11, y + 12, 8], [x + 10, y + 15, 34], [x - 10, y + 15, 34]])) { ctx.fillStyle = on ? `rgba(26,74,118,${0.85 * clamp(c.sp * 1.6)})` : `rgba(11,31,52,${0.85 * clamp(c.sp * 1.6)})`; ctx.fill(); ctx.stroke(); }
  }
  // arcos da fuselagem: só aparecem quando a câmera mergulha
  const ar = clamp((c.sp - 0.2) * 1.3); if (ar > 0) for (let f = 0; f <= 12; f += 2) { const y = (f + 0.5) * P + dy; ctx.beginPath(); linha(ctx, c, Array.from({ length: 25 }, (_, i) => { const a1 = (i / 24) * Math.PI; return [X - W * Math.cos(a1), y, 96 * Math.sin(a1)]; })); ctx.strokeStyle = `rgba(140,205,245,${0.2 * ar})`; ctx.lineWidth = 1.5; ctx.stroke(); }
  ctx.restore();
}

// ---------- pessoas: pontos de luz com rastro ----------
function luz(ctx, cor, x, y, r, a) { if (a <= 0.004 || r < 0.5) return; ctx.globalAlpha = Math.min(1, a); ctx.drawImage(brilho[cor], x - r, y - r, 2 * r, 2 * r); }
function pessoas(ctx, C, c, K, t, s, { a = 1, dy = 0, dyAntes = null, extra = null } = {}) {
  if (a <= 0.01) return;
  const X = AV[K].x, S = SIMS[K], am = 9, dt = 0.02, cams = [], ss = [];
  for (let k = 0; k <= am; k++) { cams.push(cameraEm(C, t - k * dt)); ss.push(passoEm(C, t - k * dt)); }
  ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.lineCap = "round";
  for (let i = 0; i < N; i++) {
    const p = S.ordem[i], e = extra?.(p) ?? estado(K, p, s), q = proj(c, X + e.x, e.y + dy, e.h); if (!q) continue;
    if (q[0] < -260 || q[0] > 1340 || q[1] < -260 || q[1] > 2180) continue;
    const cor = e.e, base = e.e === "senta" ? 0.75 : 1, esc = q[2], pr = e.e === "fora" ? 0.55 * (1 - smoothstep(6, 26, S.lugar[p] - contagemEntrada(S, s))) : 1;
    if (pr <= 0.01) continue;
    // rastro: posição e câmera de instantes atrás (vira desfoque de movimento quando a câmera corre)
    let ant = q; for (let k = 1; k <= am; k++) { const e2 = extra ? e : estado(K, p, ss[k]), q2 = proj(cams[k], X + e2.x, e2.y + (dyAntes ? dyAntes(t - k * dt) : dy), e2.h); if (!q2) break; const d = Math.hypot(q2[0] - ant[0], q2[1] - ant[1]);
      if (d > 0.6 && d < 900) { ctx.globalAlpha = a * pr * 0.6 * (1 - k / (am + 1)); ctx.strokeStyle = rgb(COR[cor]); ctx.lineWidth = 6.5 * esc * (1 - 0.8 * k / am); ctx.beginPath(); ctx.moveTo(ant[0], ant[1]); ctx.lineTo(q2[0], q2[1]); ctx.stroke(); } ant = q2; }
    const ch = proj(c, X + e.x, e.y + dy, 0);
    if (c.sp > 0.2 && ch) { ctx.globalAlpha = 0.5 * a * pr; ctx.strokeStyle = rgb(COR[cor]); ctx.lineWidth = 1.6 * esc; ctx.beginPath(); ctx.moveTo(ch[0], ch[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); ctx.save(); ctx.translate(ch[0], ch[1]); ctx.scale(1, Math.max(0.3, c.cp)); luz(ctx, cor, 0, 0, 20 * esc, 0.4 * a * pr); ctx.restore(); }
    luz(ctx, cor, q[0], q[1], (e.e === "senta" ? 15 : e.e === "mala" ? 34 : 25) * esc, a * pr * base);
    ctx.globalAlpha = a * pr; ctx.fillStyle = e.e === "senta" ? "rgba(190,225,250,.85)" : "#FFFFFF"; ctx.beginPath(); ctx.arc(q[0], q[1], (e.e === "senta" ? 3 : 4.2) * esc, 0, TAU); ctx.fill();
    if (e.e === "mala") {
      const H2 = e.h, al = 0.35 + 0.65 * smoothstep(0, 0.1, e.k);
      ctx.globalAlpha = a * 0.35; ctx.strokeStyle = COR.verde; ctx.lineWidth = 1.6 * esc; ctx.beginPath(); linha(ctx, c, circulo(X + e.x, e.y + dy, 17, 1)); ctx.stroke();
      ctx.globalAlpha = a * al; ctx.lineWidth = 3.4 * esc; ctx.beginPath(); linha(ctx, c, circulo(X + e.x, e.y + dy, 17, 1, 0, TAU * e.k)); ctx.stroke();
      const on = pulseAnel(e.k); ctx.globalAlpha = a * 0.5 * (1 - on); ctx.lineWidth = 1.4 * esc; ctx.beginPath(); linha(ctx, c, circulo(X + e.x, e.y + dy, 17 + 16 * on, 1)); ctx.stroke();
      void H2;
    }
    // a mala: sai da pessoa e encaixa no bagageiro, junto da parede
    const h = S.hist[p], km = h.mala ? (s - h.mala[0]) / (h.mala[1] - h.mala[0]) : 0;
    if (km > 0.15) { const u = ease.inOutCubic(clamp((km - 0.15) / 0.8)), l = lugarDe(p), sinal = l < 3 ? -1 : 1, ord = l < 3 ? l : 5 - l, f = fileiraDe(p), yb = f * P + (ord - 1) * 13, mx = lerp(0, sinal * 97, u), my = lerp(f * P, yb, u), mh = 24 + 44 * Math.sin(Math.min(1, u * 1.1) * Math.PI * 0.5), feito = km >= 1;
      const r = feito ? 4.6 : 6; ctx.globalAlpha = a * (feito ? 0.5 : 1); ctx.fillStyle = feito ? "rgba(120,200,90,.9)" : COR.verde; if (poli(ctx, c, [[X + mx - r * 0.7, my - r + dy, mh], [X + mx + r * 0.7, my - r + dy, mh], [X + mx + r * 0.7, my + r + dy, mh], [X + mx - r * 0.7, my + r + dy, mh]])) ctx.fill(); }
  }
  ctx.restore();
}
const pulseAnel = (k) => (k * 3) % 1;
const contagemEntrada = (S, s) => { let n = 0; while (n < N && S.entra[n] <= s) n++; return n; };

// ---------- tipografia ----------
function texto(ctx, s, x, y, { tam = 48, fonte = TIT, peso = 800, cor = COR.branco, alin = "left", a = 1, esp = 0, sombra = true } = {}) {
  if (a <= 0.01) return 0; ctx.save(); ctx.globalAlpha *= a; ctx.font = `${peso} ${tam}px ${fonte}`; ctx.letterSpacing = `${esp}px`; ctx.textAlign = alin; ctx.textBaseline = "alphabetic";
  if (sombra) { ctx.shadowColor = "rgba(3,9,17,.9)"; ctx.shadowBlur = 18; } ctx.fillStyle = cor; ctx.fillText(s, x, y); const w = ctx.measureText(s).width; ctx.restore(); return w;
}
// entra por uma máscara: a linha sobe de trás de um corte, com sobra
function sobe(ctx, s, x, y, k, op = {}) { if (k <= 0) return; const tam = op.tam ?? 48, e = ease.outBack(clamp(k), 1.1); ctx.save(); ctx.beginPath(); ctx.rect(0, y - tam * 1.02, 1080, tam * 1.3); ctx.clip(); texto(ctx, s, x, y + (1 - e) * tam * 1.15, op); ctx.restore(); }
function cantos(ctx, x, y, w, h, l, cor, lw = 4) { ctx.strokeStyle = cor; ctx.lineWidth = lw; ctx.lineCap = "butt"; ctx.beginPath(); for (const [a, b, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) { ctx.moveTo(a + sx * l, b); ctx.lineTo(a, b); ctx.lineTo(a, b + sy * l); } ctx.stroke(); }
// etiqueta de radar: traço-guia saindo do ponto até um nome
function etiqueta(ctx, x, y, dx, dy, s, k, { cor = COR.verde, tam = 44, alin = null, caixa = false } = {}) {
  if (k <= 0) return; const e = ease.outCubic(clamp(k * 1.4)), ex = x + dx * e, ey = y + dy * e, lado = dx < 0 ? -1 : 1;
  ctx.save(); ctx.strokeStyle = cor; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(ex, ey); ctx.lineTo(ex + lado * 26 * e, ey); ctx.stroke(); if (caixa) { ctx.font = `700 ${tam}px ${MONO}`; const w = ctx.measureText(s).width + 36, bx = lado < 0 ? ex - 18 - w : ex + 18; ctx.globalAlpha = clamp(k * 2 - 0.8); ctx.fillStyle = "rgba(4,11,20,.88)"; ctx.fillRect(bx, ey - tam * 0.66, w, tam * 1.32); ctx.strokeRect(bx, ey - tam * 0.66, w, tam * 1.32); } ctx.restore();
  texto(ctx, s, ex + lado * 36, ey + tam * 0.36, { tam, fonte: MONO, peso: 700, cor, alin: alin ?? (lado < 0 ? "right" : "left"), a: clamp(k * 2 - 0.8) });
}
const selo = (ctx, s, a, cor = "#9CC9E8", ponto = null, t = 0) => { if (a <= 0) return; ctx.save(); ctx.globalAlpha = a; if (ponto) { ctx.fillStyle = ponto; ctx.globalAlpha = a * (0.45 + 0.55 * (0.5 + 0.5 * Math.cos(t * 5))); ctx.beginPath(); ctx.arc(182, 232, 11, 0, TAU); ctx.fill(); ctx.globalAlpha = a; } texto(ctx, s, ponto ? 208 : 172, 247, { tam: 42, fonte: TIT, peso: 700, cor, esp: 2 }); ctx.restore(); };

// avião cheio: o contorno acende e se solta para fora
function clarao(ctx, c, K, k) {
  if (k <= 0 || k >= 1) return; const X = AV[K].x, ys = []; for (let y = -24 - NARIZ; y <= FIM + CAUDA; y += 14) ys.push(y);
  ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.lineJoin = "round";
  for (const [f, lw] of [[0, 14], [0.05, 8], [0.11, 4]]) { const e = 1 + f * 4 * k * 0.5, pt = (l) => (y) => [X + l * parede(y) * e, 300 + (y - 300) * (1 + (e - 1) * 0.4)]; if (poli(ctx, c, [...ys.map(pt(1)), ...ys.slice().reverse().map(pt(-1))])) { ctx.globalAlpha = (1 - k) * 0.9; ctx.strokeStyle = COR.verde; ctx.lineWidth = lw * (1 - k) + 1; ctx.stroke(); if (!f) { ctx.globalAlpha = 0.3 * (1 - k); ctx.fillStyle = COR.verde; ctx.fill(); } } }
  ctx.restore();
}

// ---------- telas ----------
const cabeca = (ctx, c, K, nome, cor, s, k, { dy = -178, tam = 54 } = {}) => {        // nome e contador acima do nariz
  if (k <= 0) return; const q = proj(c, AV[K].x, dy); if (!q) return; const n = contar(K, s).sentados, cheio = n === N;
  const y = Math.max(q[1] - 6, 400); sobe(ctx, nome, q[0], y - 56, k, { tam, alin: "center", cor });
  texto(ctx, `${String(n).padStart(2, "0")}/72`, q[0], y, { tam: 46, fonte: MONO, peso: 700, alin: "center", cor: cheio ? COR.verde : COR.branco, a: clamp(k * 2 - 0.6) });
};

function telaContagem(ctx, K, s, lt, m) {              // dois números grandes ao vivo
  const c = contar(K, s), k = prog(lt, m, m + 0.4), k2 = prog(lt, m + 0.12, m + 0.52);
  sobe(ctx, String(c.mala), 84, 446, k, { tam: 190, cor: COR.verde });
  const w = 30 + (c.mala > 9 ? 170 : 92); texto(ctx, "GUARDANDO", 84 + w, 384, { tam: 52, cor: COR.verde, a: k }); texto(ctx, "A MALA", 84 + w, 438, { tam: 52, cor: COR.verde, a: k });
  sobe(ctx, String(c.parados), 560, 446, k2, { tam: 190, cor: COR.ambar });
  texto(ctx, "PARADOS", 560 + (c.parados > 9 ? 190 : 122), 384, { tam: 52, cor: COR.ambar, a: k2 }); texto(ctx, "NA FILA", 560 + (c.parados > 9 ? 190 : 122), 438, { tam: 52, cor: COR.ambar, a: k2 });
}

// busca: cada ponto é uma pessoa; x = lugar na fila, y = fileira da poltrona
const GX = (i) => 118 + (i / (N - 1)) * 800, GY = (f) => 548 + ((f - 1) / 11) * 330;
const ordemEm = (n) => { const F = BUSCA.fotos; let a = 0, b = F.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (F[m][0] <= n) a = m; else b = m - 1; } return F[a]; };
function telaBusca(ctx, C, cena, lt, t, s) {
  const [mSai, ...mT] = cena.marcos, [mAcel, mMonte, mFim] = mT.splice(mT.length - 3), Q = mT.length, vai = (p) => prog(lt, mSai + 0.5 * hash(p, 5), mSai + 0.62 + 0.5 * hash(p, 5), ease.inOutCubic);
  // tentativa atual: três devagar, depois dispara até 10 mil
  const u = prog(lt, mAcel, mFim, ease.inQuad), corre = (x) => Math.round(Q * Math.pow(BUSCA.tentativas / Q, x)), n = lt < mAcel ? mT.filter((x) => lt >= x).length : corre(u);
  const cPB = cameraEm(C, cena.inicio + mSai), sB = passoEm(C, cena.inicio + mSai), entrou = contagemEntrada(SIMS[1], sB), a = prog(lt, mSai + 0.25, mSai + 0.85);
  // moldura do gráfico
  ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = "rgba(111,180,224,.22)"; ctx.lineWidth = 1.5; ctx.beginPath(); for (let f = 1; f <= 12; f++) { ctx.moveTo(100, GY(f)); ctx.lineTo(100 + 840 * ease.outCubic(a), GY(f)); } ctx.stroke(); ctx.restore();
  texto(ctx, "CADA PONTO É UMA PESSOA", 100, 506, { tam: 44, peso: 700, cor: "#CFE8F8", a }); texto(ctx, "ORDEM NA FILA →", 936, 936, { tam: 42, peso: 700, cor: "#9CC9E8", alin: "right", a }); texto(ctx, "FUNDO DO AVIÃO", 100, 936, { tam: 42, peso: 700, cor: "#9CC9E8", a });
  // posições: suaviza entre ordens vizinhas quando corre
  const lugarEm = (nn) => { const o = ordemEm(nn)[1], L = new Float32Array(N); o.forEach((p, i) => { L[p] = i; }); return L; };
  let L; const lento = lt < mAcel;
  if (lento) {
    L = lugarEm(Math.max(0, n - 1)); const ini = mT[n - 1], am = BUSCA.amostra[n - 1];
    if (n > 0) { const [, i, j, , ok] = am, o = ordemEm(n - 1)[1], pi = o[i], pj = o[j], k = prog(lt, ini, ini + 0.34, ease.inOutCubic), volta = ok ? 0 : prog(lt, ini + 0.46, ini + 0.72, ease.inOutCubic), q = k * (1 - volta); L = Float32Array.from(L); L[pi] = lerp(i, j, q); L[pj] = lerp(j, i, q);
      const arco = Math.sin(Math.PI * q) * 60, cor = lt > ini + 0.36 ? (ok ? COR.verde : COR.ambar) : COR.branco;
      for (const [p, sg] of [[pi, -1], [pj, 1]]) L["y" + p] = sg * arco; L.par = [pi, pj]; L.cor = cor; L.ok = ok; L.k = prog(lt, ini + 0.34, ini + 0.5); }
  } else { const passoV = 0.1, b = Math.floor(lt / passoV) * passoV, nDe = (x) => corre(prog(x, mAcel, mFim, ease.inQuad)), A = lugarEm(nDe(b)), B = lugarEm(nDe(b + passoV)), k = ease.inOutQuad((lt - b) / passoV); L = A.map((v, i) => lerp(v, B[i], k)); }
  // no fim a nuvem vira a ordem de Steffen e os vizinhos de fila se ligam
  const vira = prog(lt, mFim + 0.1, mFim + 0.75, ease.inOutCubic), St = SIMS[2].lugar;
  ctx.save(); ctx.globalCompositeOperation = "lighter";
  if (vira > 0.6) { ctx.globalAlpha = (vira - 0.6) * 2; ctx.strokeStyle = "rgba(140,255,60,.8)"; ctx.lineWidth = 2.5; ctx.beginPath(); for (let g = 0; g < 12; g++) for (let i = 0; i < 6; i++) { const q = SIMS[2].ordem[g * 6 + i]; i ? ctx.lineTo(GX(g * 6 + i), GY(fileiraDe(q))) : ctx.moveTo(GX(g * 6), GY(fileiraDe(q))); } ctx.stroke(); }
  if (L.par) { // laço entre os dois que trocam de lugar na fila
    const [pa, pb] = L.par, xa = GX(L[pa]), xb = GX(L[pb]), ya = GY(fileiraDe(pa)) + L["y" + pa], yb = GY(fileiraDe(pb)) + L["y" + pb], kk = prog(lt, mT[n - 1] - 0.02, mT[n - 1] + 0.2);
    ctx.globalAlpha = 0.85 * kk; ctx.strokeStyle = L.cor; ctx.lineWidth = 4; ctx.setLineDash([14, 12]); ctx.lineDashOffset = -lt * 90; ctx.beginPath(); ctx.moveTo(xa, ya); ctx.quadraticCurveTo((xa + xb) / 2, Math.min(ya, yb) - 110, xb, yb); ctx.stroke(); ctx.setLineDash([]);
    for (const x of [xa, xb]) { ctx.globalAlpha = 0.35 * kk; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, 540); ctx.lineTo(x, 890); ctx.stroke(); } }
  for (let p = 0; p < N; p++) {
    const k = vai(p), x1 = lerp(GX(L[p]), GX(St[p]), vira), y1 = GY(fileiraDe(p)) + (L["y" + p] ?? 0), e = estado(1, p, sB), q = proj(cPB, AV[1].x + e.x, e.y, e.h) ?? [540, 2000, 1];
    const em = (kk) => [lerp(q[0], x1, kk), lerp(q[1], y1, kk) - Math.sin(Math.PI * kk) * 120 * (hash(p, 9) - 0.2)], [x, y] = em(k), par = L.par?.includes(p), cor = par ? (L.cor === COR.ambar ? "espera" : L.cor === COR.verde ? "mala" : "anda") : vira > 0.6 ? "mala" : k < 0.35 ? e.e : "anda", a0 = e.e === "fora" ? 0.55 * (1 - smoothstep(6, 26, SIMS[1].lugar[p] - entrou)) : 1, al = lerp(a0, 1, Math.min(1, k * 2.5));
    if (k > 0 && k < 1) { ctx.globalAlpha = 0.5; ctx.strokeStyle = rgb(COR.anda); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y); const [xa, ya] = em(Math.max(0, k - 0.1)); ctx.lineTo(xa, ya); ctx.stroke(); }
    luz(ctx, cor, x, y, par ? 74 : 32, par ? 1 : 0.8 * al); ctx.globalAlpha = al; ctx.fillStyle = "#FFF"; ctx.beginPath(); ctx.arc(x, y, par ? 13 : 7, 0, TAU); ctx.fill();
  }
  ctx.restore();
  // curva do tempo da simulação (eixo das tentativas em escala logarítmica)
  const ty = (v) => lerp(1335, 1062, v / 3100), tx = (nn) => 118 + (Math.log(nn + 1) / Math.log(BUSCA.tentativas + 1)) * 800, ac = prog(lt, mT[0] - 0.4, mT[0]);
  texto(ctx, "TEMPO DE EMBARQUE", 560, 1030, { tam: 44, peso: 700, cor: "#9CC9E8", a: ac });
  ctx.save(); ctx.globalAlpha = ac; ctx.strokeStyle = "rgba(111,180,224,.4)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(100, 1000); ctx.lineTo(100, 1335); ctx.lineTo(940, 1335); ctx.stroke();
  ctx.beginPath(); ctx.rect(96, 985, 850, 352); ctx.clip();
  for (const [nn, , , v, ok] of BUSCA.amostra) { if (nn > n || ok) continue; const y = ty(v); ctx.fillStyle = "rgba(255,140,50,.5)"; ctx.fillRect(tx(nn) - 2.5, Math.max(1000, y) - 3, 6, 6); }
  ctx.strokeStyle = COR.verde; ctx.lineWidth = 6; ctx.lineJoin = "round"; ctx.beginPath(); ctx.moveTo(tx(0), ty(BUSCA.inicio)); let yv = ty(BUSCA.inicio); for (const [nn, , v] of BUSCA.fotos) { if (nn > n) break; ctx.lineTo(tx(nn), yv); yv = ty(v); ctx.lineTo(tx(nn), yv); } ctx.lineTo(tx(n), yv); ctx.stroke(); ctx.lineTo(tx(n), 1335); ctx.lineTo(tx(0), 1335); ctx.closePath(); const ga = ctx.createLinearGradient(0, 1060, 0, 1335); ga.addColorStop(0, "rgba(140,255,60,.34)"); ga.addColorStop(1, "rgba(140,255,60,.02)"); ctx.fillStyle = ga; ctx.fill(); ctx.restore();
  ctx.save(); ctx.globalCompositeOperation = "lighter"; luz(ctx, "mala", tx(n), yv, 44, ac); ctx.restore(); ctx.save(); ctx.globalAlpha = ac; ctx.fillStyle = "#FFF"; ctx.beginPath(); ctx.arc(tx(n), yv, 8, 0, TAU); ctx.fill(); ctx.restore();
  // cabeçalho: muda de "troca" para o nome da técnica
  const mk = prog(lt, mMonte, mMonte + 0.45), cab = prog(lt, mT[0] - 0.1, mT[0] + 0.2), nome = 1 - prog(lt, mT[0] - 0.12, mT[0]);
  if (nome > 0) { ctx.save(); ctx.globalAlpha = nome; sobe(ctx, "JASON STEFFEN", 84, 436, prog(lt, mSai + 0.25, mSai + 0.65), { tam: 104 }); sobe(ctx, "FÍSICO, 2008", 84, 344, prog(lt, mSai + 0.35, mSai + 0.75), { tam: 54, peso: 700, cor: "#9CC9E8" }); ctx.restore(); }
  if (mk <= 0) { texto(ctx, "TENTATIVA", 84, 352, { tam: 48, peso: 700, cor: "#9CC9E8", a: cab }); texto(ctx, milhar(n), 84, 438, { tam: 100, a: cab });
    if (L.par && L.k > 0) texto(ctx, L.ok ? "NÃO PIOROU: FICA" : "PIOROU: DESFAZ", 936, 436, { tam: 66, cor: L.cor, alin: "right", a: L.k });}
  else { sobe(ctx, "OTIMIZAÇÃO POR", 84, 350, mk, { tam: 60, cor: "#9CC9E8" }); sobe(ctx, "MONTE CARLO", 84, 440, prog(lt, mMonte + 0.1, mMonte + 0.55), { tam: 104, cor: COR.branco }); texto(ctx, milhar(n), 936, 438, { tam: 92, cor: COR.verde, alin: "right", a: mk }); }
}

// teste real: o corredor de cada avião vira uma barra com o tempo medido
const TESTE = [{ K: 0, s: 371, r: "6:11", n: ["DE TRÁS", "PRA FRENTE"] }, { K: 1, s: 284, r: "4:44", n: ["NA", "BAGUNÇA"] }, { K: 2, s: 216, r: "3:36", n: ["ORDEM DE", "STEFFEN"] }];
function telaTeste(ctx, c, cena, lt, sai) {
  const [m0, ...ms] = cena.marcos, BY = 1250, esc = 660 / 371;
  const ent = prog(lt, m0, m0 + 0.5);
  ctx.save(); ctx.globalAlpha = 1 - sai;
  sobe(ctx, "TESTE COM GENTE", 84, 350, ent, { tam: 92 }); texto(ctx, "72 passageiros, réplica de Boeing 757", 86, 402, { tam: 42, peso: 700, cor: "#BFDDF2", a: prog(lt, m0 + 0.25, m0 + 0.6) });
  TESTE.forEach((b, i) => {
    const q = proj(c, AV[b.K].x, 300) ?? [540], x = q[0], k = prog(lt, ms[i] - 0.1, ms[i] + 0.95, ease.outExpo), nasce = prog(lt, m0 + 0.05 * i, m0 + 0.45 + 0.05 * i, ease.outCubic), v = b.s * k, h = v * esc, cor = i === 2 ? "#51AA04" : "#EAF6FF";
    ctx.globalAlpha = (1 - sai) * nasce; ctx.strokeStyle = "rgba(190,225,250,.35)"; ctx.lineWidth = 2; ctx.strokeRect(x - 62, BY - 371 * esc, 124, 371 * esc);
    ctx.strokeStyle = "rgba(190,225,250,.22)"; ctx.beginPath(); for (let mi = 1; mi <= 6; mi++) { ctx.moveTo(x - 62, BY - mi * 60 * esc); ctx.lineTo(x + 62, BY - mi * 60 * esc); } ctx.stroke();
    if (k > 0) { const g = ctx.createLinearGradient(0, BY - h, 0, BY); g.addColorStop(0, cor); g.addColorStop(1, i === 2 ? "#2F6B00" : "#7FA6C4"); ctx.fillStyle = g; const dz = 10 * esc; ctx.save(); ctx.beginPath(); ctx.rect(x - 62, BY - h, 124, h); ctx.clip(); for (let u = 0; u * 10 < v; u++) { const corr = Math.max(0, 1 - Math.abs(((lt * 30 + i * 9) % 60) - u) / 3); ctx.globalAlpha = (1 - sai) * (0.8 + 0.2 * corr); ctx.fillRect(x - 54, BY - (u + 1) * dz + 4, 108, dz - 4); } ctx.restore();
      ctx.fillStyle = "#FFF"; ctx.fillRect(x - 78, BY - h - 5, 156, 8);
      const seg = Math.round(v), r = `${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, "0")}`; texto(ctx, r, x, BY - h - 28, { tam: 142, alin: "center", cor: i === 2 ? COR.verde : COR.branco, a: prog(lt, ms[i] - 0.05, ms[i] + 0.15) }); }
    texto(ctx, b.n[0], x, BY + 48, { tam: 46, peso: 700, alin: "center", a: nasce }); texto(ctx, b.n[1], x, BY + 94, { tam: 46, peso: 700, alin: "center", a: nasce });
  });
  ctx.restore();
}

// ---------- quadro ----------
export function desenhar(ctx, { comp, cena, i, lt, t, W: W2, H, kit, legenda }) {
  const C = montarChaves(comp), c = cameraEm(C, t), s = passoEm(C, t), id = cena.tela, m = cena.marcos ?? [];
  let av = [1, 1, 1], dyC = () => 0, asa = 0, corredorC = 0, janelas = 0;
  if (id === "abertura") av = [1, 1, 0]; if (id === "tras") av = [1, 1, 0]; if (id === "bagunca") av = [1, 1, 0];
  if (id === "busca") { const k = prog(lt, m[0], m[0] + 0.6); av = [1 - k, 1 - k, 0]; }
  if (id === "steffen") { av = [prog(lt, m[2], m[2] + 0.5), prog(lt, m[2], m[2] + 0.5), prog(lt, 0.05, 0.5)]; janelas = prog(lt, m[1], m[1] + 0.3) * (1 - prog(lt, m[2], m[2] + 0.4)); }
  if (id === "teste") { const k = 1 - 0.91 * prog(lt, m[0] - 0.1, m[0] + 0.4); av = [k, k, k]; }
  if (id === "fim") { const k = lerp(0.09, 1, prog(lt, 0.2, 0.6)); av = [k, k, k]; const g = cena.inicio + m[1]; dyC = (tt) => -2600 * Math.pow(clamp((tt - g) / 1.7), 2.6) + 14 * Math.sin(Math.PI * clamp((tt - g + 0.35) / 0.35)); asa = prog(lt, m[0], m[1], ease.inOutCubic); corredorC = prog(lt, m[0], m[0] + 0.35); av[1] = k * (1 - 0.85 * prog(lt, m[0] - 0.1, m[0] + 0.3)); }

  chao(ctx, c, t, W2, H);
  for (const K of [0, 1, 2]) aviao(ctx, c, K, s, { a: av[K], dy: K === 2 ? dyC(t) : 0, asa: K === 2 ? asa : 0, corredor: K === 2 ? corredorC : 0, janelas: K === 2 ? janelas : 0, rel: t });
  // a pessoa que se levanta antes da hora (avião A, já cheio): poltrona 6C
  const apr = 5 * 6 + 2;
  for (const K of [0, 1, 2]) {
    let al = av[K]; if (id === "busca" && K === 1) al = lt < m[0] ? 1 : 0; if (id === "steffen" && K === 2) al = lt < 0.62 ? 0 : 1;
    const ex = id === "fim" && K === 0 && lt > m[2] ? (p) => { if (p !== apr) return null; const u = ease.outBack(prog(lt, m[2], m[2] + 0.45), 1.4); return { x: lerp(xPoltrona(2), 0, u), y: 6 * P, h: lerp(15, 22, u), e: u > 0.3 ? "espera" : "senta" }; } : null;
    if (K === 0 && ex) { const base = estado; pessoas(ctx, C, c, K, t, s, { a: al, extra: (p) => ex(p) ?? base(K, p, s) }); }
    else pessoas(ctx, C, c, K, t, s, { a: al, dy: K === 2 ? dyC(t) : 0, dyAntes: K === 2 ? dyC : null });
  }
  const topo = ctx.createLinearGradient(0, 0, 0, 600), vt = id === "abertura" || id === "busca" ? 0.55 : 0.92; topo.addColorStop(0, `rgba(4,10,19,${vt})`); topo.addColorStop(0.66, `rgba(4,10,19,${vt * 0.82})`); topo.addColorStop(1, "rgba(4,10,19,0)"); ctx.fillStyle = topo; ctx.fillRect(0, 0, W2, 600);

  // telas
  if (id === "abertura") { cabeca(ctx, c, 0, "DE TRÁS PRA FRENTE", COR.ambar, s, prog(lt, m[1], m[1] + 0.45)); cabeca(ctx, c, 1, "NA BAGUNÇA", COR.verde, s, prog(lt, m[0], m[0] + 0.45));
    clarao(ctx, c, 1, prog(lt, m[2], m[2] + 0.7, ease.outCubic)); }
  if (id === "tras") telaContagem(ctx, 0, s, lt, m[0]);
  if (id === "bagunca") telaContagem(ctx, 1, s, lt, m[0]);
  if (id === "busca") telaBusca(ctx, C, cena, lt, t, s);
  if (id === "steffen") telaSteffen(ctx, C, c, cena, lt, t, s);
  if (id === "teste") telaTeste(ctx, c, cena, lt, 0);
  if (id === "fim") {
    const ant = comp.cenas[i - 1]; if (lt < 0.35 && ant) telaTeste(ctx, c, { ...ant }, 99, prog(lt, 0, 0.35));
    const k1 = prog(lt, m[0] - 0.1, m[0] + 0.35), some = 1 - prog(lt, m[2] - 0.25, m[2]);
    const ka = prog(lt, m[4], m[4] + 0.4), sa = 1 - prog(lt, m[0] - 0.25, m[0] - 0.1); if (ka > 0 && sa > 0) { ctx.save(); ctx.globalAlpha = sa; sobe(ctx, "ARRUMADA E PARADA", 84, 420, ka, { tam: 108, cor: COR.ambar }); ctx.restore(); }
    ctx.save(); ctx.globalAlpha = some; sobe(ctx, "CORREDOR LIVRE", 84, 420, k1, { tam: 124, cor: COR.verde }); ctx.restore();
    if (lt > m[2]) { const q = proj(c, AV[0].x, 6 * P, 22), kk = prog(lt, m[2] + 0.25, m[2] + 0.75);
      if (q) { ctx.save(); ctx.globalCompositeOperation = "lighter"; for (let r = 0; r < 3; r++) { const u = ((lt - m[2]) * 0.9 + r / 3) % 1; ctx.globalAlpha = 0.7 * (1 - u) * clamp((lt - m[2]) * 3); ctx.strokeStyle = COR.ambar; ctx.lineWidth = 4; ctx.beginPath(); linha(ctx, c, circulo(AV[0].x, 6 * P, 20 + 100 * u, 2)); ctx.stroke(); } ctx.restore(); etiqueta(ctx, q[0], q[1], -150, -190, "6C", kk, { cor: COR.ambar, tam: 76, caixa: true }); }
      sobe(ctx, "CALMA, 6C.", 84, 420, prog(lt, m[3], m[3] + 0.4), { tam: 140, cor: COR.ambar }); }
  }

  // brilho espalhado, vinheta e grão
  const g = off.getContext("2d"); g.globalCompositeOperation = "copy"; g.filter = "blur(5px) brightness(.95) contrast(1.5)"; g.drawImage(ctx.canvas, 0, 0, 270, 480); g.filter = "none";
  ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.34; ctx.imageSmoothingQuality = "high"; ctx.drawImage(off, 0, 0, W2, H); ctx.restore();
  const v = ctx.createRadialGradient(540, 900, 520, 540, 900, 1200); v.addColorStop(0, "rgba(2,6,12,0)"); v.addColorStop(1, "rgba(2,6,12,.72)"); ctx.fillStyle = v; ctx.fillRect(0, 0, W2, H);
  ctx.save(); ctx.globalCompositeOperation = "overlay"; ctx.globalAlpha = 0.07; const q = Math.floor(t * 30), gx = Math.floor(hash(q, 1) * 256), gy = Math.floor(hash(q, 2) * 256); for (let y = -gy; y < H; y += 256) for (let x = -gx; x < W2; x += 256) ctx.drawImage(kit.grao, x, y); ctx.restore();

  marca(ctx, kit, { x: 64, y: 190, tam: 84 });
  const real = id === "teste" || (id === "fim" && lt < 0.36); selo(ctx, real ? "MEDIDO EM TESTE REAL, 2011" : "SIMULAÇÃO NOSSA", 1, real ? "#FFFFFF" : "#9CC9E8", real ? "#FFFFFF" : COR.verde, t);
  if (!real && id !== "busca") texto(ctx, `PASSO ${String(Math.round(Math.max(0, s))).padStart(4, "0")}`, 936, 247, { tam: 40, fonte: MONO, peso: 700, cor: "#9CC9E8", alin: "right" });
  desenharLegenda(ctx, legenda, t, { y: 1436, tam: 58, fonte: TIT, peso: 800, estilo: (x, txt, w, k) => { const L = w / 2 + 34; x.fillStyle = "rgba(4,11,20,.82)"; x.fillRect(-L, -42, 2 * L, 84); cantos(x, -L - 8 * (1 - k), -42 - 8 * (1 - k), 2 * L + 16 * (1 - k), 84 + 16 * (1 - k), 20, COR.marca, 5); x.fillStyle = "#FFFFFF"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(txt, 0, 3); } });
}

// método de Steffen: os pontos da busca viram a fila, seis pessoas descem e guardam a mala juntas; depois as janelas; depois os três aviões
function telaSteffen(ctx, C, c, cena, lt, t, s) {
  const [mNum, mJan, mCorrida, mFim] = cena.marcos, S = SIMS[2];
  if (lt < 0.95) { ctx.save(); ctx.globalCompositeOperation = "lighter"; for (let i = 0; i < N; i++) { const p = S.ordem[i], k = prog(lt, 0.004 * i, 0.6 + 0.004 * i, ease.inOutCubic), e = estado(2, p, s), q = proj(c, AV[2].x + e.x, e.y, e.h) ?? [540, -200, 1], em = (kk) => [lerp(GX(i), q[0], kk), lerp(GY(fileiraDe(p)), q[1], kk)], [x, y] = em(k); const a = lt > 0.62 ? 1 - prog(lt, 0.62, 0.9) : 1; const [xa, ya] = em(Math.max(0, k - 0.12)); ctx.globalAlpha = 0.5 * a; ctx.strokeStyle = rgb(COR.mala); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(xa, ya); ctx.stroke(); luz(ctx, "mala", x, y, 26, a * 0.8); } ctx.restore(); }
  const some = 1 - prog(lt, mJan - 0.2, mJan);
  if (some > 0) { // poltronas dos seis primeiros e a distância entre vizinhos de fila
    const nomes = S.ordem.slice(0, 6);
    ctx.save(); ctx.globalAlpha = some;
    nomes.forEach((p, i) => { const k = prog(lt, mNum + i * 0.13, mNum + i * 0.13 + 0.35), f = fileiraDe(p), x = AV[2].x + xPoltrona(5), q = proj(c, x + 14, f * P, 10); if (k <= 0 || !q) return;
      if (poli(ctx, c, [[x - 13, f * P - 15, 9], [x + 13, f * P - 15, 9], [x + 13, f * P + 14, 9], [x - 13, f * P + 14, 9]])) { ctx.strokeStyle = COR.verde; ctx.lineWidth = 5; ctx.globalAlpha = some * k; ctx.stroke(); ctx.globalAlpha = some; }
      const tam = clamp(19 * q[2], 40, 66); if (19 * q[2] > 30) texto(ctx, `${f}F`, q[0] + 22, q[1] + tam * 0.3, { tam, fonte: MONO, peso: 700, cor: COR.verde, a: k }); });
    const cc = contar(2, s), k = prog(lt, mNum, mNum + 0.4); sobe(ctx, "PULA UMA FILEIRA", 84, 420, k, { tam: 116, cor: COR.branco }); void cc; ctx.restore();
  }
  const kj = prog(lt, mJan, mJan + 0.4), sj = 1 - prog(lt, mCorrida - 0.1, mCorrida + 0.15);
  if (kj > 0 && sj > 0) { ctx.save(); ctx.globalAlpha = sj; sobe(ctx, "JANELAS PRIMEIRO", 84, 420, kj, { tam: 116, cor: COR.verde }); ctx.restore(); }
  const kc = prog(lt, mCorrida + 0.35, mCorrida + 0.8);
  cabeca(ctx, c, 0, "DE TRÁS", COR.ambar, s, kc, { tam: 60 }); cabeca(ctx, c, 1, "BAGUNÇA", COR.branco, s, kc, { tam: 60 }); cabeca(ctx, c, 2, "STEFFEN", COR.verde, s, kc, { tam: 60 });
  clarao(ctx, c, 2, prog(lt, mFim, mFim + 0.7, ease.outCubic));
}
