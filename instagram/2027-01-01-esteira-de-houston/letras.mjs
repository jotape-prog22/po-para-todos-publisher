// Letras que obedecem: contornos da Archivo (OFL) guardados em glifos.json nos 9 extremos de peso × largura.
//   texto()   → letra natural, com peso (100–900) e largura (62–125) contínuos.
//   palavra() → letra de cartaz: enche uma caixa de qualquer proporção sem engordar nem afinar o traço.
// Tudo devolve contornos em polígonos; nada depende do quadro anterior.
import { clamp, lerp } from "../../design-system/motion/util.mjs";

let G = null;
export const usar = (g) => {
  G = g;
  G["2"].s.forEach((s) => { s.b = [[0, 165], s.b.at(-1)]; });
  G["R"].s.forEach((s, i) => { s.h = G["D"].s[i].h; });
};

// ---------- letra natural ----------
const memo = new Map();
export function contorno(ch, peso, larg, passos = 8) {
  const p = Math.round(clamp(peso, 100, 900) / 5) * 5, d = Math.round(clamp(larg, 62, 125) * 2) / 2, id = `${ch}|${p}|${d}|${passos}`;
  let r = memo.get(id); if (r) return r;
  const g = G[ch]; if (!g) return { cs: [], adv: 260 };
  const iw = p <= 600 ? 0 : 1, id2 = d <= 100 ? 0 : 1;
  const u = iw ? (p - 600) / 300 : (p - 100) / 500, v = id2 ? (d - 100) / 25 : (d - 62) / 38;
  const a = g.m[iw * 3 + id2], b = g.m[iw * 3 + id2 + 1], c = g.m[iw * 3 + 3 + id2], e = g.m[iw * 3 + 4 + id2];
  const val = (k) => lerp(lerp(a[k], b[k], v), lerp(c[k], e[k], v), u);
  const A = g.a, adv = lerp(lerp(A[iw * 3 + id2], A[iw * 3 + id2 + 1], v), lerp(A[iw * 3 + 3 + id2], A[iw * 3 + 4 + id2], v), u);
  const cs = []; let i = 0, cur = null, px = 0, py = 0;
  for (const o of g.o) {
    if (o === "Z") { cs.push(cur); continue; }
    const x = val(i), y = val(i + 1); i += 2;
    if (o === "M") { cur = [x, y]; px = x; py = y; }
    else if (o === "L") { cur.push(x, y); px = x; py = y; }
    else { const ex = val(i), ey = val(i + 1); i += 2; for (let k = 1; k <= passos; k++) { const t = k / passos, m = 1 - t; cur.push(m * m * px + 2 * m * t * x + t * t * ex, m * m * py + 2 * m * t * y + t * t * ey); } px = ex; py = ey; }
  }
  r = { cs, adv }; if (memo.size > 6000) memo.clear(); memo.set(id, r); return r;
}
export const medir = (s, tam, peso, larg, trk = 0) => [...s].reduce((w, c) => w + (c === " " ? 220 : contorno(c, peso, larg).adv) * tam / 1000 + trk, -trk);

// Acrescenta o texto ao caminho atual. tam = corpo (caixa-alta ≈ 0,686 do corpo). por(i, ch) pode mudar peso, largura, escala e posição de cada letra.
export function texto(ctx, s, x, y, tam, peso, larg, { trk = 0, alinha = "e", mapa = null, por = null } = {}) {
  const ls = [...s].map((ch, i) => ({ ch, peso, larg, e: 1, dx: 0, dy: 0, ...(por ? por(i, ch) : null) }));
  const wd = (l) => (l.ch === " " ? 220 : contorno(l.ch, l.peso, l.larg).adv) * tam * l.e / 1000 + trk;
  const W = ls.reduce((w, l) => w + wd(l), -trk);
  let cx = alinha === "c" ? x - W / 2 : alinha === "d" ? x - W : x;
  for (const l of ls) {
    if (l.ch !== " ") for (const c of contorno(l.ch, l.peso, l.larg).cs) poli(ctx, c, (a, b) => { const X = cx + l.dx + a * tam * l.e / 1000, Y = y + l.dy - b * tam * l.e / 1000; return mapa ? mapa(X, Y) : [X, Y]; });
    cx += wd(l);
  }
  return W;
}
function poli(ctx, c, f) {
  for (let k = 0; k < c.length; k += 2) { const p = f(c[k], c[k + 1]); if (k) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }
  ctx.closePath();
}

// ---------- letra de cartaz: cabe na caixa, traço constante ----------
const LARG = { I: 0, "!": 0, M: 1.32, W: 1.4, N: 1.08, O: 1.05, Q: 1.08, G: 1.05, L: 0.88, F: 0.9, E: 0.92, T: 0.96, A: 1.08, "1": 0.62 };
const ACENTO = { Ã: ["A", "~"], Õ: ["O", "~"], Á: ["A", "´"], É: ["E", "´"], Í: ["I", "´"], Ó: ["O", "´"], Ú: ["U", "´"] };

// mapa por trechos: os trechos "fixos" guardam a espessura, os vãos esticam
function trechos(fix, a, b, esc, tam) {
  const F = fix.reduce((s, r) => s + r[1] - r[0], 0), vaos = b - a - F;
  let s = esc; if (F * s > tam * 0.84) s = (tam * 0.84) / F;
  const k = vaos > 0 ? (tam - F * s) / vaos : 0;
  return (v) => {
    let out = 0, p = a;
    for (const r of fix) {
      if (v <= r[0]) return out + (v - p) * k;
      out += (r[0] - p) * k; p = r[0];
      if (v <= r[1]) return out + (v - p) * s;
      out += (r[1] - p) * s; p = r[1];
    }
    return out + (v - p) * k;
  };
}
const quad = (ctx, ...p) => { ctx.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]); ctx.closePath(); };

// pe: { e, d, se, sd } desloca e levanta os pés (esquerdo, direito) das letras que andam
export function letra(ctx, ch, x, y, w, h, s, { pe = null, mapa = null } = {}) {
  if (w < 1 || h < 1) return;
  if (ACENTO[ch]) {
    const [base, ac] = ACENTO[ch], ah = Math.min(h * 0.17, Math.max(s * 0.95, h * 0.13));
    marcaAc(ctx, ac, x + w * 0.12, y, w * 0.76, ah * 0.82, mapa);
    return letra(ctx, base, x, y + ah * 1.08, w, h - ah * 1.08, s, { pe, mapa });
  }
  if (ch === "Ç") {
    const ah = Math.min(h * 0.15, Math.max(s * 0.9, h * 0.12));
    marcaAc(ctx, "¸", x + w * 0.3, y + h - ah, w * 0.42, ah, mapa);
    return letra(ctx, "C", x, y, w, h - ah * 0.98, s, { pe, mapa });
  }
  const m = mapa ?? ((a, b) => [a, b]);
  const q = (...p) => { const r = []; const n = p.length / 2; for (let i = 0; i < n; i++) { const ax = p[2 * i], ay = p[2 * i + 1], bx = p[(2 * i + 2) % (2 * n)], by = p[(2 * i + 3) % (2 * n)]; const k = mapa ? 10 : 1; for (let j = 0; j < k; j++) r.push(...m(x + lerp(ax, bx, j / k), y + lerp(ay, by, j / k))); } quad(ctx, ...r); };
  const st = Math.min(s, w * 0.46), bar = Math.min(s * 0.8, h * 0.23), P = { e: 0, d: 0, se: 0, sd: 0, ...pe };
  const col = (xt, xb, la, lift, y0 = 0) => q(xt, y0, xt + la, y0, xb + la, h - lift, xb, h - lift);
  switch (ch) {
    case "I": return col(0, P.e, w, P.se);
    case "E": q(0, 0, w, 0, w, bar, 0, bar); q(0, (h - bar) / 2, w * 0.92, (h - bar) / 2, w * 0.92, (h + bar) / 2, 0, (h + bar) / 2); q(0, h - bar, w, h - bar, w, h, 0, h); return q(0, 0, st, 0, st, h, 0, h);
    case "F": q(0, 0, w, 0, w, bar, 0, bar); q(0, h * 0.43, w * 0.9, h * 0.43, w * 0.9, h * 0.43 + bar, 0, h * 0.43 + bar); return q(0, 0, st, 0, st, h, 0, h);
    case "L": q(0, h - bar, w, h - bar, w, h, 0, h); return q(0, 0, st, 0, st, h, 0, h);
    case "T": q(0, 0, w, 0, w, bar, 0, bar); return q((w - st) / 2, 0, (w + st) / 2, 0, (w + st) / 2, h, (w - st) / 2, h);
    case "H": q(0, (h - bar) / 2, w, (h - bar) / 2, w, (h + bar) / 2, 0, (h + bar) / 2); col(0, P.e, st, P.se); return col(w - st, w - st + P.d, st, P.sd);
    case "A": {
      const d = Math.min(s * 1.02, w * 0.4), a = Math.min(d * 0.66, w * 0.3), c = w / 2, yl = h - P.se, yr = h - P.sd;
      col(c - a, P.e, d, P.se); col(c + a - d, w - d + P.d, d, P.sd);
      const yb = h * 0.6, yb2 = Math.min(yb + bar, Math.min(yl, yr) - 2), L = (yy) => lerp(c - a, P.e, yy / yl) + d / 2, R = (yy) => lerp(c + a - d, w - d + P.d, yy / yr) + d / 2;
      return q(L(yb), yb, R(yb), yb, R(yb2), yb2, L(yb2), yb2);
    }
    case "N": { const s2 = Math.min(st, w * 0.34), d = s2 * 1.25; col(0, P.e, s2, P.se); col(w - s2, w - s2 + P.d, s2, P.sd); return q(0, 0, d, 0, w + P.d * 0.8, h - P.sd, w - d + P.d * 0.8, h - P.sd); }
    case "M": { const s2 = Math.min(st, w * 0.25), d = s2 * 1.05, v = h * 0.8; col(0, P.e, s2, P.se); col(w - s2, w - s2 + P.d, s2, P.sd); q(0, 0, d, 0, w / 2 + d / 2, v, w / 2 - d / 2, v); return q(w - d, 0, w, 0, w / 2 + d / 2, v, w / 2 - d / 2, v); }
    case "V": { const d = Math.min(s * 1.02, w * 0.4), a = Math.min(d * 0.66, w * 0.3); q(0, 0, d, 0, w / 2 - a + d, h, w / 2 - a, h); return q(w - d, 0, w, 0, w / 2 + a, h, w / 2 + a - d, h); }
    case "Z": { const d = Math.min(s * 1.15, w * 0.6); q(0, 0, w, 0, w, bar, 0, bar); q(0, h - bar, w, h - bar, w, h, 0, h); return q(w - d, bar * 0.5, w, bar * 0.5, d, h - bar * 0.5, 0, h - bar * 0.5); }
    case "×": { const d = s * 0.9; q(0, d * 0.7, d * 0.7, 0, w, h - d * 0.7, w - d * 0.7, h); return q(w - d * 0.7, 0, w, d * 0.7, d * 0.7, h, 0, h - d * 0.7); }
  }
  const g = G[ch]; if (!g) return;
  if (!g.s) {   // sem medida: só estica
    const c = contorno(ch, 900, 100, 10); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const k of c.cs) for (let i = 0; i < k.length; i += 2) { x0 = Math.min(x0, k[i]); x1 = Math.max(x1, k[i]); y0 = Math.min(y0, k[i + 1]); y1 = Math.max(y1, k[i + 1]); }
    for (const k of c.cs) poli(ctx, k, (a, b) => m(x + (a - x0) / (x1 - x0) * w, y + (y1 - b) / (y1 - y0) * h));
    return;
  }
  const hs = (i) => g.s[i].h ?? G["O"].s[i].h * 0.95;
  // largura de desenho mais próxima da caixa
  const nat = (i) => (g.s[i].x[1] - g.s[i].x[0]) / hs(i), alvo = w / s;
  let i0 = 0, u = 0;
  if (alvo <= nat(0)) { i0 = 0; u = 0; } else if (alvo >= nat(2)) { i0 = 1; u = 1; } else if (alvo < nat(1)) { i0 = 0; u = (alvo - nat(0)) / (nat(1) - nat(0)); } else { i0 = 1; u = (alvo - nat(1)) / (nat(2) - nat(1)); }
  const larg = i0 === 0 ? lerp(62, 100, u) : lerp(100, 125, u), A = g.s[i0], B = g.s[i0 + 1], mi = (f) => lerp(f(A), f(B), u);
  const x0 = mi((z) => z.x[0]), x1 = mi((z) => z.x[1]), y0 = mi((z) => z.y[0]), y1 = mi((z) => z.y[1]), hst = lerp(hs(i0), hs(i0 + 1), u), esc = s / hst;
  const bs = A.b.map((r, i) => [lerp(r[0], B.b[i]?.[0] ?? r[0], u), lerp(r[1], B.b[i]?.[1] ?? r[1], u)]).sort((p, r) => p[0] - r[0]);
  const fy = trechos(bs, y0, y1, esc, h), fx = g.s[0].h || "S235".includes(ch) ? trechos([[x0, x0 + hst], [x1 - hst, x1]], x0, x1, esc, w) : (v) => (v - x0) / (x1 - x0) * w;
  for (const c of contorno(ch, 900, larg, Math.round(clamp(h / 60, 8, 16))).cs) poli(ctx, c, (a, b) => m(x + fx(a), y + h - fy(b)));
}
function marcaAc(ctx, ac, x, y, w, h, mapa) {
  const c = contorno(ac, 900, 100, 8); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const k of c.cs) for (let i = 0; i < k.length; i += 2) { x0 = Math.min(x0, k[i]); x1 = Math.max(x1, k[i]); y0 = Math.min(y0, k[i + 1]); y1 = Math.max(y1, k[i + 1]); }
  for (const k of c.cs) poli(ctx, k, (a, b) => { const X = x + (a - x0) / (x1 - x0) * w, Y = y + (y1 - b) / (y1 - y0) * h; return mapa ? mapa(X, Y) : [X, Y]; });
}

// Caixas de cada letra. pesoLetra(i) multiplica a largura da letra (1 = natural): é assim que um "O" engole a palavra.
export function caixas(s, x, w, { haste, vao, pesoLetra = null } = {}) {
  const ls = [...s], n = ls.length;
  const k = ls.map((c, i) => (c === " " ? 0.35 : (LARG[c] ?? 1)) * (pesoLetra ? pesoLetra(i) : 1));
  const mh = haste ?? 0.37 * (w / (k.reduce((a, b) => a + b, 0) + ls.filter((c) => "I!".includes(c)).length * 0.4) );
  const gv = vao ?? mh * 0.17;
  const fixos = ls.reduce((t, c, i) => t + ("I!".includes(c) ? mh * (pesoLetra ? Math.min(1, pesoLetra(i)) : 1) : 0), 0);
  const livre = Math.max(0, w - gv * (n - 1) - fixos), S = k.reduce((a, b) => a + b, 0) || 1;
  let cx = x;
  return ls.map((ch, i) => { const lw = "I!".includes(ch) ? mh * (pesoLetra ? Math.min(1, pesoLetra(i)) : 1) : livre * k[i] / S; const r = { ch, i, x: cx, w: lw, s: mh }; cx += lw + gv; return r; });
}
export function palavra(ctx, s, x, y, w, h, { haste = null, vao = null, pesoLetra = null, por = null, mapa = null, teto = 0.3 } = {}) {
  const cs = caixas(s, x, w, { haste, vao, pesoLetra });
  for (const c of cs) {
    if (c.ch === " ") continue;
    const b = { x: c.x, y, w: c.w, h, s: Math.min(c.s, h * teto), pe: null, mapa, ...(por ? por(c.i, c) : null) };
    letra(ctx, c.ch, b.x, b.y, b.w, b.h, b.s, { pe: b.pe, mapa: b.mapa });
  }
  return cs;
}
