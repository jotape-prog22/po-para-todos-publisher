// "A esteira de Houston" — cartaz suíço/brutalista em movimento: a letra faz o que diz.
// Cor tem sentido fixo: verde = andando, preto = parado, laranja = reclamação, branco = medida.
// Fonte: Archivo (The Archivo Project Authors, github.com/Omnibus-Type/Archivo), SIL Open Font License 1.1 —
// texto da licença em OFL-Archivo.txt; contornos em glifos.json e subconjunto em archivo.woff2 derivados dela.
import { prog, ease, clamp, lerp, springStep, pulse, hash, TAU } from "../../design-system/motion/util.mjs";
import { carregarFonte, marca, legenda as desenharLegenda } from "../../design-system/motion/livre/ajuda.mjs";
import { usar, texto, medir, palavra, letra, caixas } from "./letras.mjs";

const VERDE = "#51AA04", PRETO = "#0E0E0C", BRANCO = "#F4F0E6", LARANJA = "#FF4A14";
const W = 1080, H = 1920, X0 = 64, X1 = 940, Y0 = 354, Y1 = 1362, LG = X1 - X0, AL = Y1 - Y0;
const BPM = 102, B = 60 / BPM, B0 = 0.035;            // trilha "faiscas-espertas", que começa junto com o vídeo
const { outExpo, outCubic, outQuart, inOutCubic, inCubic, inExpo, inOutExpo, outBack } = ease;

const noTempo = (t, div = 2) => B0 + Math.round((t - B0) / (B / div)) * (B / div);   // meia batida mais próxima
const bate = (t, hl = 0.09, div = 1) => { const p = B / div, k = ((t - B0) % p + p) % p; return Math.pow(0.5, k / hl); };
const passoDe = (t, div = 1) => { const p = B / div, n = Math.floor((t - B0) / p), k = (t - B0) / p - n; return n + outExpo(clamp(k * 1.7)); };   // anda em degraus, no compasso

let passo0 = 0, cortes = [], tela = null, tc = null;
export async function preparar({ comp, base }) {
  usar(await (await fetch(base + "glifos.json")).json());
  await carregarFonte("ArchivoPO", base + "archivo.woff2", { weight: "100 900", stretch: "62% 125%" });
  cortes = comp.cenas.map((c, i) => (i ? noTempo(c.inicio) : 0));
  passo0 = passoDe(comp.cenas[1].inicio + comp.cenas[1].ev.fila.t - 0.1, 2);   // a fila só começa a andar quando a câmera se afasta
  tela = document.createElement("canvas"); tela.width = W; tela.height = H; tc = tela.getContext("2d");
}

// ---------- utilidades de desenho ----------
const cheio = (c, cor) => { c.fillStyle = cor; c.fillRect(0, 0, W, H); };
const ret = (c, x, y, w, h, cor) => { if (w <= 0 || h <= 0) return; c.fillStyle = cor; c.fillRect(x, y, w, h); };
const pal = (c, cor, ...a) => { c.beginPath(); palavra(c, ...a); c.fillStyle = cor; c.fill(); };
const miudo = (c, s, x, y, tam, cor, alinha = "left", peso = 700) => { c.font = `${peso} ${tam}px ArchivoPO`; c.textAlign = alinha; c.textBaseline = "alphabetic"; c.fillStyle = cor; c.fillText(s, x, y); };
const ev = (cena, n) => cena.ev?.[n]?.t ?? 99;

// A letra que anda: pés alternados, corpo que sobe no meio do passo, tronco inclinado.
// No contato os pés abrem; na passagem um deles sobe. O vão da letra nunca fecha, para ela continuar legível.
function andar(t, { vel = 1, amp = 0.13 } = {}) {
  return (i, c, h) => {
    const f = (t - B0) / B * Math.PI * vel + i * 1.9, a = c.w * amp, ab = Math.abs(Math.cos(f)), al = Math.min(h * 0.16, c.w * 0.42);
    return { __f: f, a, pe: { e: -a * ab, d: a * ab, se: Math.max(0, Math.sin(f)) * al, sd: Math.max(0, -Math.sin(f)) * al } };
  };
}
// palavra ANDA caminhando dentro de uma caixa
function anda(c, cor, x, y, w, h, t, o = {}) {
  const passo = andar(t, o), incl = o.incl ?? 0.1;
  c.save(); c.beginPath();
  palavra(c, o.s ?? "ANDA", x, y, w, h, {
    haste: o.haste ?? null, vao: o.vao ?? w * 0.035, por: (i, k) => {
      const p = passo(i, k, h), bob = Math.abs(Math.cos(p.__f)) * Math.min(h * 0.06, 34);
      const balanco = k.ch === "D" ? Math.cos(p.__f) * 0.05 : 0;
      const mapa = (X, Y) => [X + (y + h - Y) * (incl * Math.min(1, w / h) + balanco * Math.min(1, w / h)) - h * incl * Math.min(1, w / h) * 0.5, Y];
      return { y: y + bob, h: h - bob, x: k.x + p.a * 0.5, w: k.w - p.a, pe: p.pe, mapa };
    },
  });
  c.fillStyle = cor; c.fill(); c.restore();
}
// placa de aeroporto: a linha fecha e reabre com outra palavra
function placa(c, k, y, h, velha, nova) {
  const s = k < 0.5 ? 1 - ease.inQuad(k * 2) : outCubic(k * 2 - 1);
  c.save(); c.translate(0, y + h / 2); c.scale(1, Math.max(0.001, s)); c.translate(0, -(y + h / 2));
  (k < 0.5 ? velha : nova)(); c.restore();
}

// ---------- as faixas que gritam (planos 1 e 5) ----------
function alturas(t, n = 5, forca = 0.85) {
  const p = Array.from({ length: n }, (_, i) => Math.exp(forca * 1.25 * Math.sin(t * 3.4 + i * 1.75) + 0.25 * Math.sin(t * 6.1 + i * 2.9)));
  const S = p.reduce((a, b) => a + b, 0); let y = 0;
  return p.map((v) => { const h = v / S * H, r = { y, h }; y += h; return r; });
}
function gritos(c, t, { abre = 0, meio = 2 } = {}) {
  const fs = alturas(t);
  // "abre": uma faixa nova nasce no meio e empurra as outras para fora
  fs.forEach((f, i) => {
    const desl = abre * (i < meio ? -1 : i > meio ? 1 : 0) * 1100, inv = i % 2;
    let y = f.y + desl, h = f.h; if (i === meio) { const m = f.y + f.h / 2; h = f.h * (1 - abre); y = m - h / 2; }
    if (h < 2) return;
    ret(c, 0, y - 1, W, h + 2, inv ? PRETO : LARANJA);
    const treme = Math.sin(t * 61 + i * 9) * 3 * bate(t, 0.12);
    const pad = Math.min(20, h * 0.1);
    pal(c, inv ? LARANJA : PRETO, "RECLAMAÇÃO", 22 + treme, y + pad, W - 44, h - 2 * pad, { teto: 0.26 });
  });
  return fs[meio];
}

// ---------- plano 1 ----------
function p1(c, { cena, lt, t }) {
  const a = ev(cena, "aero"), m = ev(cena, "mais"), f = ev(cena, "func");
  let recorte = null;
  if (lt < a + 0.5) {
    const k = prog(lt, a, a + 0.42, inOutExpo), fx = gritos(c, t, { abre: k });
    if (k > 0) { const y = lerp(fx.y + fx.h / 2, 0, k), h = lerp(0, H, k); ret(c, 0, y, W, h, VERDE); recorte = [y, h]; }
  } else cheio(c, VERDE);
  if (lt >= a) {
    c.save(); if (recorte) { c.beginPath(); c.rect(0, recorte[0], W, recorte[1]); c.clip(); }
    const k = prog(lt, a + 0.02, a + 0.5, outExpo);
    const r = prog(lt, m - 0.06, m + 0.34, outBack), n = 3;
    const hs = [0, 1, 2].map((i) => lerp(i === 1 ? AL : 0, AL / n - 18, r)), gap = 27 * r;
    let y = Y0 + (AL - (hs[0] + hs[1] + hs[2] + 2 * gap)) / 2;
    const silabas = ["FUN", "CIO", "NOU"];
    if (lt >= f - 0.02) cheio(c, PRETO);
    [0, 1, 2].forEach((i) => {
      const h = hs[i] * (i === 1 ? k : 1); const yy = y + (hs[i] - h) / 2; y += hs[i] + gap;
      const kf = prog(lt, f + i * 0.13, f + i * 0.13 + 0.26);
      const desenha = () => {
        if (h < 12) return;
        const entra = i === 1 ? 0 : (1 - clamp(r)) * (i ? 900 : -900);
        anda(c, lt >= f - 0.02 ? VERDE : PRETO, X0 + 20 + entra, yy, LG - 40, h - 26, t, { vel: 1.6 });
        // o chão corre por baixo
        const cor = lt >= f - 0.02 ? VERDE : PRETO, d = (t * 620 * (i % 2 ? 1 : 1.15)) % 220;
        for (let x = -220 - d; x < W; x += 220) ret(c, x, yy + h - 16, 150, 14, cor);
      };
      const hit = 1 + 0.06 * pulse(lt, f + i * 0.13 + 0.13, 0.07);
      placa(c, kf, yy, h, desenha, () => { c.save(); c.translate(502, yy + h / 2); c.scale(hit, hit); c.translate(-502, -(yy + h / 2)); pal(c, i === 2 ? VERDE : BRANCO, silabas[i], X0, yy, LG, h, { teto: 0.34 }); c.restore(); });
    });
    c.restore();
  }
}

// ---------- plano 2 ----------
const anel = (x, y, w, h, s) => { // estádio: centro da esteira
  const r = (Math.min(w, h) - s) / 2, cx0 = x + s / 2 + r, cx1 = x + w - s / 2 - r, cy0 = y + s / 2 + r, cy1 = y + h - s / 2 - r, A = cx1 - cx0, V = cy1 - cy0, q = Math.PI * r / 2, P = 2 * A + 2 * V + 4 * q;
  return { P, r, em(d) { // anti-horário a partir do canto superior direito, indo para a esquerda
    d = ((d % P) + P) % P;
    const arco = (cx, cy, a0, u) => { const a = a0 - u / r; return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a), a }; };
    if (d < A) return { x: cx1 - d, y: cy0 - r, a: -Math.PI / 2 }; d -= A;
    if (d < q) return arco(cx0, cy0, -Math.PI / 2, d); d -= q;
    if (d < V) return { x: cx0 - r, y: cy0 + d, a: Math.PI }; d -= V;
    if (d < q) return arco(cx0, cy1, Math.PI, d); d -= q;
    if (d < A) return { x: cx0 + d, y: cy1 + r, a: Math.PI / 2 }; d -= A;
    if (d < q) return arco(cx1, cy1, Math.PI / 2, d); d -= q;
    if (d < V) return { x: cx1 + r, y: cy1 - d, a: 0 }; d -= V;
    return arco(cx1, cy0, 0, d);
  } };
};
function estadio(c, x, y, w, h, s, cor) {
  c.fillStyle = cor; c.beginPath(); c.roundRect(x, y, w, h, Math.min(w, h) / 2);
  if (w > 2 * s && h > 2 * s) c.roundRect(x + s, y + s, w - 2 * s, h - 2 * s, Math.min(w, h) / 2 - s);
  c.fill("evenodd");
}
function houston(c, { cena, lt, t }) {
  cheio(c, PRETO);
  const m = ev(cena, "mala"), k = prog(lt, m - 0.12, m + 0.5, inOutExpo), d = ev(cena, "demorava");
  const hs = lerp(66, 178, k);
  const cs = caixas("HOUSTON", X0, LG, { haste: lerp(44, 60, k), vao: lerp(12, 0, k), pesoLetra: (i) => (i === 1 ? lerp(1, 60, k) : Math.max(0.0001, 1 - k)) });
  for (const b of cs) {
    const e = prog(lt, -0.12 + b.i * 0.05, 0.3 + b.i * 0.05, outExpo);
    if (b.i === 1 || b.w < 3 || e <= 0) continue;
    c.beginPath(); letra(c, b.ch, b.x, b.i % 2 ? Y1 - AL * e : Y0, b.w, AL * e, Math.min(48, b.w * 0.42)); c.fillStyle = BRANCO; c.fill();
  }
  const o = cs[1], esp = Math.min(hs, o.w * 0.42), sO = prog(lt, -0.1, 0.35, outExpo), ow = o.w, oh = AL * sO;
  estadio(c, o.x, Y0 + (AL - oh) / 2, ow, oh, esp, BRANCO);
  if (k > 0.5) {
    const a = anel(X0, Y0, LG, AL, 178), v = prog(lt, m + 0.25, m + 0.6);
    // a esteira: desacelera, engasga e se arrasta em "demorava"
    const anda1 = (u) => 330 * u, tq = Math.max(0, lt - m - 0.2), td = Math.max(0, lt - d);
    const s = anda1(Math.min(tq, d - m - 0.2)) + 190 * (1 - Math.exp(-td * 1.7)) + 26 * td;
    c.save(); c.beginPath(); c.roundRect(X0, Y0, LG, AL, LG / 2); c.roundRect(X0 + 178, Y0 + 178, LG - 356, AL - 356, LG / 2 - 178); c.clip("evenodd");
    c.strokeStyle = PRETO; c.lineWidth = 5;
    const n = Math.floor(a.P / 46); c.globalAlpha = v * 0.9;
    for (let i = 0; i < n; i++) { const p = a.em(i * a.P / n + s), ux = Math.cos(p.a), uy = Math.sin(p.a); c.beginPath(); c.moveTo(p.x - ux * 95, p.y - uy * 95); c.lineTo(p.x + ux * 95, p.y + uy * 95); c.stroke(); }
    c.restore();
    [..."MALA"].forEach((ch, i) => {
      const p = a.em(s + a.P * 0.965 - i * 214 + 150), e = prog(lt, m + 0.1 + i * 0.1, m + 0.36 + i * 0.1, outBack);
      if (e <= 0) return;
      c.save(); c.translate(p.x, p.y); c.scale(e, e); c.rotate(Math.sin(t * 5 + i) * 0.03);
      ret(c, -84, -78, 168, 170, LARANJA); c.strokeStyle = LARANJA; c.lineWidth = 16; c.strokeRect(-36, -112, 72, 40);
      c.beginPath(); letra(c, ch, -58, -54, 116, 122, 36); c.fillStyle = PRETO; c.fill(); c.restore();
    });
    // no vão da esteira, o relógio de quem espera: só reticências que não andam
    const q = prog(lt, m + 0.3, m + 0.6, outCubic), nb = Math.floor((t - B0) / (B / 2));
    for (let j = 0; j < 3; j++) { const lig = (nb % 4) > j ? 1 : 0.22; c.globalAlpha = q * lig; ret(c, 502 - 190 + j * 140, CY8 - 50, 100, 100, BRANCO); }
    c.globalAlpha = 1;
  }
}
const CEL = LG / 4, LIN = AL + 130;
// A fila: F I L A repetida sem fim; tudo anda uma casa por meia batida.
function fila(c, t, z, { so = 0, gente = 0, corLetra = PRETO, corCab = VERDE, lt = 0, entra = 99, cai = -1 } = {}) {
  const passo = Math.max(0, passoDe(t, 2) - passo0), cols = Math.ceil(W / (CEL * z)) + 3, lins = Math.ceil(H / (LIN * z)) + 2;
  const r0 = -Math.ceil(Y0 / (LIN * z)), c0 = -Math.ceil(X0 / (CEL * z)) - 1;
  const fr = z > 0.98 ? 0 : passo - Math.floor(passo), base = z > 0.98 ? 0 : Math.floor(passo);
  for (let r = r0; r < r0 + lins; r++) for (let q = c0; q < c0 + cols; q++) {
    const n = (((q + base + r * 3) % 4) + 4) % 4, ch = "FILA"[n];
    let x = X0 + (q - fr) * CEL * z, y = Y0 + r * LIN * z, w = CEL * z * 0.9, h = AL * z;
    if (y > H + 10 || y + h < -10 || x > W + 10 || x + w < -10) continue;
    const u = hash(r, q + base, 3);
    if (z > 0.98) { if (r !== 0 || q < 0 || q > 3) continue; const e = prog(lt, entra + q * 0.14, entra + q * 0.14 + 0.36, outExpo); x += (1 - e) * 1100; }
    const eu = ch === "I" ? 1 : prog(gente, u * 0.7, u * 0.7 + 0.3, outBack);
    const some = ch === "I" ? 1 : 1 - so;
    if (cai >= 0) { const tq = Math.max(0, cai - u * 0.05), gy = 2600 * tq * tq - 900 * (0.4 + u) * tq; y += gy; x += (u - 0.5) * 500 * tq; }
    if (some > 0.01 && (so < 1 || ch === "I") && !(ch === "I" && so > 0)) {
      c.beginPath(); letra(c, ch, ch === "I" ? x + w * 0.26 : x, y + h * (1 - some), ch === "I" ? w * 0.48 : w, h * some, w * 0.48); c.fillStyle = corLetra; c.fill();
    }
    if (so > 0) for (const meia of [0, 1]) { // o I ganha cabeça e vira gente; "mais gente" abre uma fileira entre as outras
      const ev2 = meia ? prog(gente, 0.45 + u * 0.3, 0.75 + u * 0.25, outBack) : eu; if (ev2 <= 0.01) continue;
      const LH = LIN * z / 2, yy = y + h - (meia ? 0 : LH) + (meia ? 6 : 6), R = w * 0.33, pulo = Math.max(0, Math.sin((t - B0) * TAU / B + (q + r) * 0.8)) * 16;
      const inteiro = ch === "I" && !meia, kk = inteiro ? prog(so, 0, 1, inOutCubic) : 1, hh = lerp(h, LH * 0.5, kk) * (inteiro ? 1 : ev2), pe = inteiro ? lerp(y + h, yy, kk) : yy, p = prog(so, 0.3, 1, outBack), lw = w * lerp(0.48, 0.66, kk);
      c.fillStyle = corLetra; c.beginPath(); c.roundRect(x + w / 2 - lw / 2, pe - hh - pulo, lw, hh + pulo * 0.6, [lw / 2 * kk, lw / 2 * kk, 0, 0]); c.fill();
      c.beginPath(); c.arc(x + w / 2, pe - hh - R * 1.25 - pulo, Math.max(0, R * clamp(p) * clamp(ev2)), 0, TAU); c.fillStyle = corCab; c.fill();
    }
  }
}
const ZF = 0.2;
function p2(c, e) {
  const { cena, lt, t } = e, r = ev(cena, "recl");
  if (lt < r) return houston(c, e);
  cheio(c, LARANJA);
  const f = ev(cena, "fila"), z = Math.exp(lerp(0, Math.log(ZF), prog(lt, f - 0.1, f + 0.5, inOutExpo)));
  fila(c, t, z >= 0.999 ? 1 : z, { lt, entra: r });
}

// ---------- plano 3 ----------
const lem = (u, A, Bz) => [A * Math.sin(2 * u), Bz * Math.cos(u)];   // um 8 de uma linha só
const PTS = 160;
function fita(c, pts, larg, cor) { c.strokeStyle = cor; c.lineWidth = larg; c.lineJoin = "round"; c.lineCap = "butt"; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); }
function letrasNaFita(c, pts, s, tam, desl, cor, peso = 900, larg = 100, filtro = null) {
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const tot = L.at(-1), rep = Math.max(1, Math.round(tot / (medir(s, tam, peso, larg)))), T = s.repeat(rep), esc = tot / medir(T, tam, peso, larg);
  let d = ((desl % tot) + tot) % tot, i = 0;
  c.fillStyle = cor;
  for (const ch of T) {
    const adv = medir(ch, tam, peso, larg) * esc, m = (d + adv / 2) % tot;
    i = 0; let lo = 0, hi = L.length - 1; while (hi - lo > 1) { const q = (lo + hi) >> 1; if (L[q] < m) lo = q; else hi = q; } i = lo;
    const u = (m - L[i]) / Math.max(1e-6, L[i + 1] - L[i]), x = lerp(pts[i][0], pts[i + 1][0], u), y = lerp(pts[i][1], pts[i + 1][1], u), a = Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]);
    if (ch !== " " && (!filtro || filtro(i / pts.length))) { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); texto(c, ch, 0, tam * 0.343, tam, peso, larg, { alinha: "c" }); c.fill(); c.restore(); }
    d += adv;
  }
}
const CX8 = 372, CY8 = (Y0 + Y1) / 2, A8 = 218, B8 = AL / 2 - 92, S8 = 184;
const pts8 = (cx, cy, A, Bz, giro, n = PTS * 2) => Array.from({ length: n + 1 }, (_, i) => { const [x, y] = lem(i / n * TAU + Math.PI / 2, A, Bz), co = Math.cos(giro), si = Math.sin(giro); return [cx + x * co - y * si, cy + x * si + y * co]; });
// letras correndo no infinito, com uma volta passando por cima da outra no cruzamento
function laco8(c, pt, desl, op, fundo) {
  if (op <= 0) return;
  const n = pt.length - 1, d = (u, v) => Math.abs(((u - v + 1.5) % 1) - 0.5), baixo = 0.5, cima = 0;   // frações em que a linha cruza o centro
  const s = "RECLAMAÇÃO "; c.globalAlpha = op;
  letrasNaFita(c, pt, s, 112, desl, BRANCO, 900, 90, (u) => d(u, cima) > 0.07);
  const tr = []; for (let i = -Math.round(n * 0.085); i <= Math.round(n * 0.085); i++) tr.push(pt[((i + n) % n)]);
  c.globalAlpha = 1; fita(c, tr, S8 + 14, fundo); fita(c, tr, S8 - 24, PRETO); c.globalAlpha = op;
  letrasNaFita(c, pt, s, 112, desl, BRANCO, 900, 90, (u) => d(u, cima) <= 0.1);
  c.globalAlpha = 1;
}
function p3(c, { cena, lt, t }) {
  const g = ev(cena, "gente"), m = ev(cena, "mais"), ca = ev(cena, "caiu"), o = ev(cena, "oito"), p = ev(cena, "padrao"), r = ev(cena, "recl"), cont = ev(cena, "cont");
  if (lt < o + 0.02) {
    cheio(c, BRANCO);
    fila(c, t, ZF, { so: prog(lt, 0.0, 0.3), gente: prog(lt, m, g + 0.35), lt });
  }
  if (lt < r) {
    if (lt >= o + 0.02) { cheio(c, BRANCO); if (lt < o + 1.1) fila(c, t, ZF, { so: 1, gente: 1, cai: lt - o }); }
    const q = prog(lt, Math.max(ca, o - 0.34), o, inCubic), y = lerp(-1300, 0, q);
    if (q > 0) {
      const im = lt - o, sq = im > 0 ? 1 - 0.3 * Math.exp(-im * 9) * Math.cos(im * 26) : 1 + 0.12 * q, sx = 1 / Math.sqrt(sq);
      const gr = lt > p - 0.05 ? 0 : 0;
      c.save(); c.translate(CX8, Y1 + y); c.scale(sx, sq); c.translate(-CX8, -Y1);
      fita(c, pts8(CX8, CY8, A8, B8, gr), S8, PRETO); c.restore();
      const mi = prog(lt, o + 0.1, o + 0.42, outBack);   // MIN sobe ao lado, deitado
      if (mi > 0) { c.save(); c.beginPath(); c.rect(0, 0, W, Y1 + 2); c.clip(); c.translate(930, Y1 + (1 - mi) * AL); c.rotate(-Math.PI / 2); pal(c, PRETO, "MIN", 0, -236, AL, 236, { teto: 0.4 }); c.restore(); }
    }
    if (lt > p - 0.3) { // a régua do setor: o 8 cabe certinho entre as linhas
      const k = prog(lt, p - 0.3, p + 0.05, inOutExpo), k2 = prog(lt, p - 0.2, p + 0.15, inOutExpo);
      ret(c, 0, Y0 - 96, W * k, 92, VERDE); ret(c, W * (1 - k2), Y1 + 4, W * k2, H, VERDE);
      c.save(); c.beginPath(); c.rect(0, Y0 - 96, W * k, 92); c.clip(); c.beginPath(); texto(c, "DENTRO DO PADRÃO", X0, Y0 - 24, 76, 900, 84); c.fillStyle = BRANCO; c.fill(); c.restore();
    }
    return;
  }
  // 8 tomba e vira infinito
  cheio(c, LARANJA);
  const k = prog(lt, r, r + 0.5, outBack), z = 1 + 0.09 * prog(lt, cont, cont + 1.4) + 0.035 * bate(t, 0.1), giro = k * Math.PI / 2 + 0.05 * Math.sin((lt - r) * 2.2);
  const cx = lerp(CX8, 502, clamp(k)), cy = CY8 - 20, A = lerp(A8, 236, k), Bz = lerp(B8, 356, k);
  const eco = prog(lt, cont - 0.12, cont + 0.5, outExpo);
  for (let j = 5; j >= 1; j--) if (eco > 0) { const e = 1 + j * 0.62 * eco; fita(c, pts8(cx, cy, A * e * z, Bz * e * z, giro), (S8 - 60) * (j % 2 ? 0.29 : 0.42) * eco * e, j % 2 ? PRETO : LARANJA); }
  fita(c, pts8(cx, cy, A * z, Bz * z, giro), eco > 0.02 ? S8 - 10 + 40 * eco : lerp(S8, S8 - 24, clamp(k)), eco > 0.02 ? LARANJA : PRETO);
  const pt = pts8(cx, cy, A * z, Bz * z, giro); fita(c, pt, S8 - 24, PRETO);
  const ap = prog(lt, r + 0.12, r + 0.4); laco8(c, pt, (lt - r) * 330, ap, LARANJA);
}

// ---------- a coluna de 8 minutos (planos 4 e 8) ----------
const CY0 = 362, U = 125, CY1 = CY0 + 8 * U;
function coluna(c, t, { b, pinga = null, kA = 1, kE = 1, treme = 0, n1 = "1", n2 = "7", abre = 1, fundo = BRANCO }) {
  const yb = CY0 + b * U, h = 8 * U;
  ret(c, 0, CY0, W, b * U, VERDE); ret(c, 0, yb, W, h - b * U, PRETO);
  const pad = 13, hA = b * U - 2 * pad, hE = (8 - b) * U - 2 * pad;
  if (kA > 0 && hA > 8) {
    c.save(); c.beginPath(); c.rect(0, CY0, W, b * U); c.clip(); c.translate((1 - kA) * -1000, 0);
    const u = clamp((b - 1) / 5); anda(c, PRETO, lerp(300, 290, u), CY0 + pad, lerp(600, 630, u), hA, t, { vel: 1.6, haste: 62, incl: 0.16 }); c.restore();
    c.beginPath(); letra(c, n1, X0 + (n1 === "1" ? 30 : 0), CY0 + pad + (1 - kA) * 200, n1 === "1" ? 96 : 176, hA, 50); c.save(); c.clip(); ret(c, 0, CY0, W, b * U, BRANCO); c.restore();
  }
  if (kE > 0 && hE > 8) {
    c.save(); c.beginPath(); c.rect(0, yb, W, h - b * U); c.clip();
    c.beginPath(); letra(c, n2, X0, yb + pad, 176, hE * (pinga ? pinga(0) : 1), 50);
    palavra(c, "ESPERA", 290, yb + pad, 640, hE, { haste: 37, vao: 13, teto: 0.36, por: pinga ? (i) => ({ h: Math.max(2, hE * pinga(i + 1)) }) : null });
    c.fillStyle = BRANCO; c.fill(); c.restore();
  }
}
function regua(c, k, cor = PRETO) { for (let i = 1; i < 8; i++) ret(c, 968, CY0 + i * U - 3, 112 * clamp(k * 9 - i), 6, cor); }
function p4(c, { cena, lt, t }) {
  const me = ev(cena, "mediram"), um = ev(cena, "um"), se = ev(cena, "sete"), na = ev(cena, "parado");
  cheio(c, BRANCO);
  const k = prog(lt, 0, Math.max(0.35, me + 0.25), inOutCubic), w = prog(lt, me + 0.08, me + 0.45, inOutExpo);
  if (w < 1) { // o infinito se desenrola e vira régua
    const a = pts8(502, CY8 - 20, 236 * 1.1, 356 * 1.1, Math.PI / 2), n = a.length;
    const pt = a.map((p, i) => { const u = i / (n - 1), kk = clamp(k * 1.5 - 0.5 * (1 - u)); return [lerp(p[0], 540, kk), lerp(p[1], lerp(CY0, CY1, u), kk)]; });
    fita(c, pt, lerp(S8 - 24, 1080, w), PRETO);
    if (k < 0.02) laco8(c, pt, lt * 330 + 500, 1, BRANCO);
    else if (k < 0.55) { c.globalAlpha = 1 - k / 0.55; letrasNaFita(c, pt, "RECLAMAÇÃO ", 112, lt * 330 + 500, BRANCO, 900, 90); c.globalAlpha = 1; }
  } else {
    const b = prog(lt, um - 0.05, um + 0.2, outBack);
    const dur = Math.max(0.85, na + 0.4 - se);
    const pinga = (i) => { const at = hash(i, 5) * 0.22, v = clamp((lt - se - at) / (dur * (0.72 + 0.2 * hash(i, 8)))); const d = v * 7, n = Math.floor(d); return lt < se ? 0 : clamp((n + outCubic(clamp((d - n) * 1.6))) / 7 + (v >= 1 ? 0.012 * Math.exp(-(lt - se - dur) * 5) * Math.sin((lt - se) * 30) : 0), 0.02, 1); };
    coluna(c, t, { b: Math.max(0, b), kA: prog(lt, um, um + 0.3, outExpo), kE: lt >= se ? 1 : 0, pinga });
    if (lt < se) for (let i = 1; i < 8; i++) ret(c, 0, CY0 + i * U - 4, W * prog(lt, me + 0.4 + i * 0.03, me + 0.7 + i * 0.03, outExpo), 8, BRANCO);
    regua(c, prog(lt, me + 0.4, me + 0.9), BRANCO);
  }
}

// ---------- plano 5 ----------
function p5(c, { cena, lt, t }) {
  const a = ev(cena, "afastaram"), s = ev(cena, "seis"), ma = ev(cena, "maior"), r = ev(cena, "recl"), q = ev(cena, "quase"), su = ev(cena, "sumiu");
  if (lt < r) {
    cheio(c, VERDE);
    const M = 831, g1 = 560, ant = prog(lt, a - 0.22, a, ease.outQuad) * (1 - prog(lt, a, a + 0.1)), m = springStep(Math.max(0, lt - a), 1.7, 0.5);
    const g = lerp(132, g1, lt > a ? m : 0) - 46 * ant, hb = lerp(440, 226, clamp(m));
    const yT = M - g / 2, yB = M + g / 2, ent = prog(lt, 0, 0.3, outExpo);
    if (g > 20) {
      const n = lt < s ? 1 : Math.min(6, 1 + Math.floor((lt - s) / Math.max(0.05, (ma - s) / 6))), fun = prog(lt, ma, ma + 0.3, inOutExpo);
      if (lt < s) { // a palavra se espalha em escada para cobrir a distância nova
        const ab = prog(lt, a + 0.02, a + 0.4, outBack), lw = lerp(146, 196, ab), hh = lerp(Math.min(g - 26, 106), 128, ab);
        [..."ANDA"].forEach((ch, i) => { const y0 = M - 53, y1 = yT + 14 + i * 134; anda(c, i % 2 && ab > 0.5 ? BRANCO : PRETO, lerp(300 + i * 158, 72 + i * 224, ab), lerp(y0, y1, ab), lw, hh, t + i * 0.3, { s: ch, vel: 2, haste: lerp(54, 66, ab), incl: 0.08 }); });
      }
      else if (fun < 0.5) {
        const uh = g / 6;
        for (let i = 0; i < n; i++) { const kk = prog(lt, s + i * (ma - s) / 6, s + i * (ma - s) / 6 + 0.16, outBack), hh = uh * (1 - fun * 0.0); anda(c, i % 2 ? BRANCO : PRETO, 300 + (1 - kk) * -700, yT + i * uh + 6, 620, hh - 12, t + i * 0.1, { vel: 2, haste: 50, incl: 0.16 }); }
      } else anda(c, PRETO, 372, yT + 24, 550, g - 48, t, { vel: 1.7, haste: 66, incl: 0.1 });
      if (lt >= s) { const kk = prog(lt, s, s + 0.2, outBack); c.beginPath(); palavra(c, "6×", 70, yT + 24 + (1 - kk) * 300, 218, g - 48, { haste: 44, vao: 10, por: (i, b) => (i ? { x: 226, y: yT + g / 2 - 46, h: 92, w: 84, s: 34 } : { w: 140 }) }); c.save(); c.clip(); ret(c, 0, yT, W, g, BRANCO); c.restore(); }
    }
    ret(c, 0, 0, W, yT, PRETO); ret(c, 0, yB, W, H - yB, PRETO);
    const dx = (1 - ent) * 1100;
    pal(c, BRANCO, "PORTÃO", X0 - dx, yT - hb - 22, LG, hb, { teto: 0.34 });
    pal(c, BRANCO, "ESTEIRA", X0 + dx, yB + 22, LG, hb, { teto: 0.34 });
    return;
  }
  // a reclamação volta enorme e murcha até quase nada
  const k = prog(lt, q - 0.05, su + 0.22, inOutCubic), f = alturas(t);
  cheio(c, BRANCO);
  if (k <= 0) return void gritos(c, t);
  const vivo = f[2], alvo = { x: 502 - 190, y: 895, w: 380, h: 54 };
  f.forEach((b, i) => {
    if (i === 2) return; const kk = prog(k, Math.abs(i - 2) === 2 ? 0 : 0.14, Math.abs(i - 2) === 2 ? 0.4 : 0.58, inOutCubic), h = b.h * (1 - kk), y = i < 2 ? lerp(b.y, vivo.y * (1 - kk) + 800 * kk - h * (2 - i), kk) : lerp(b.y, 1000 + (i - 3) * h, kk);
    if (h < 3) return; ret(c, 0, y, W, h, i % 2 ? PRETO : LARANJA); pal(c, i % 2 ? LARANJA : PRETO, "RECLAMAÇÃO", 22, y + h * 0.08, W - 44, h * 0.84, { teto: 0.26 });
  });
  const k3 = prog(k, 0.35, 1, inOutExpo), x = lerp(22, alvo.x, k3), y = lerp(vivo.y, alvo.y, k3), w = lerp(W - 44, alvo.w, k3), h = lerp(vivo.h, alvo.h, k3);
  const fx = 1 - prog(k, 0.2, 0.75); ret(c, 0, y + h / 2 - (h / 2 + 20) * fx, W * 1, (h + 40) * fx, LARANJA);
  pal(c, lerp(0, 1, k3) > 0.5 ? LARANJA : PRETO, "RECLAMAÇÃO", x, y + h * 0.06, w, h * 0.88, { haste: lerp(36, 6.5, k3), vao: lerp(6, 10, k3), teto: 0.26 });
}

// ---------- plano 6 ----------
const CXR = 502, CYR = 985, RR = 372;
function p6(c, { cena, lt, t }) {
  const p = ev(cena, "psi"), v = lt < p ? 0 : 1, sen = ev(cena, "sente");
  cheio(c, v ? LARANJA : BRANCO);
  const mole = v ? Math.min(1.25, springStep(lt - p, 1.1, 0.28)) * (1 + 0.35 * prog(lt, sen, sen + 0.5)) : 0;
  const onda = (a) => 1 + mole * (0.15 * Math.sin(2 * a + t * 2.3) + 0.08 * Math.sin(3 * a - t * 3.1));
  const pt = (a, r) => { const R = r * onda(a); return [CXR + R * Math.cos(a), CYR + R * Math.sin(a)]; };
  const ent = prog(lt, 0.05, 0.6, outExpo);
  // cabeçalho
  const hd = (s1, s2, cor, larg) => { const y = 296, h1 = 138, h2 = 112, e = prog(lt, v ? p : 0.1, (v ? p : 0.1) + 0.35, outExpo);
    c.save(); c.beginPath(); c.rect(0, y - 8, W, (h1 + h2 + 40) * e); c.clip(); c.beginPath();
    palavra(c, s1, X0, y, LG, h1, { pesoLetra: larg, teto: 0.36 }); palavra(c, s2, X0, y + h1 + 22, LG, h2, { pesoLetra: larg ? (i) => larg(i + 3) : null, teto: 0.36 }); c.fillStyle = cor; c.fill(); c.restore(); };
  if (!v) hd("TEORIA", "DAS FILAS", PRETO, null); else hd("PSICOLOGIA", "DAS FILAS", PRETO, (i) => Math.exp(0.75 * Math.sin(t * 3.2 + i * 1.15)));
  // mostrador: 60 marcas e ESPERA duas vezes no lugar das 12 horas
  c.fillStyle = PRETO;
  for (let i = 0; i < 60; i++) { const kk = prog(ent, i / 75, i / 75 + 0.2); if (kk <= 0) continue; const a = -Math.PI / 2 + i * TAU / 60, g = i % 5 ? 5 : 11, l = (i % 5 ? 30 : 46) * kk, [x0, y0] = pt(a, RR), [x1, y1] = pt(a, RR - l); c.strokeStyle = PRETO; c.lineWidth = g; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
  [..."ESPERAESPERA"].forEach((ch, i) => {
    const kk = prog(ent, 0.2 + i / 18, 0.5 + i / 18, outBack); if (kk <= 0) return;
    const a = -Math.PI / 2 + i * TAU / 12, [x, y] = pt(a, RR - 108), inc = mole * Math.sin(a * 2 + t * 2.6), e = (1 + 0.62 * inc) * kk, tam = 128 * e;
    c.save(); c.translate(x, y); c.rotate(mole * 0.35 * Math.sin(t * 2 + i)); c.beginPath(); texto(c, ch, 0, tam * 0.343, tam, 800 + 100 * inc, 92 + 30 * inc, { alinha: "c" }); c.fill(); c.restore();
  });
  // ponteiro: nasce da "reclamação" miúda que sobrou no plano anterior
  const ach = prog(lt, -0.15, 0.1, inCubic); // a palavra miúda se achata até virar traço
  if (ach < 1) { const h = lerp(54, 8, ach); pal(c, LARANJA, "RECLAMAÇÃO", 312, 922 - h / 2, 380, h, { haste: lerp(6.5, 34, ach), vao: lerp(10, 0, ach), teto: 0.5 }); return; }
  const nasce = prog(lt, 0.1, 0.45, inOutCubic), passo = passoDe(t, 2) - passoDe(cortes[5] ?? 0, 2);
  const ang = v ? -Math.PI / 2 + (passo * 0 + t * 1.6 + 1.1 * Math.sin(t * 2.1)) : lerp(0, -Math.PI / 2 + Math.round(0) + passo * TAU / 12, nasce);
  const comp = lerp(190, 208, nasce), tras = lerp(190, 56, nasce), gr = lerp(8, 22, nasce), ox = lerp(0, 0, nasce), oy = lerp(922 - CYR, 0, nasce);
  c.strokeStyle = v ? BRANCO : LARANJA; c.lineWidth = gr; c.lineCap = "butt"; c.lineJoin = "round"; c.beginPath();
  for (let i = 0; i <= 24; i++) { const d = lerp(-tras, comp, i / 24), w = mole * 34 * Math.sin(i / 24 * 5.2 + t * 6) * (i / 24), x = CXR + ox + Math.cos(ang) * d - Math.sin(ang) * w, y = CYR + oy + Math.sin(ang) * d + Math.cos(ang) * w; i ? c.lineTo(x, y) : c.moveTo(x, y); }
  c.stroke(); c.beginPath(); c.arc(CXR, CYR + oy, 26 * nasce, 0, TAU); c.fillStyle = PRETO; c.fill();
}

// ---------- plano 7 ----------
function p7(c, { cena, lt, t }) {
  const o = ev(cena, "ocupado"), cu = ev(cena, "curto"), va = ev(cena, "vazio"), te = ev(cena, "tempo2");
  const meio = 820, ab = prog(lt, 0, 0.3, outExpo);
  ret(c, 0, 0, W, meio, VERDE); ret(c, 0, meio, W, H - meio, PRETO);
  // ocupado: letras cheias, espremidas, encolhendo
  const k = springStep(Math.max(0, lt - cu + 0.05), 2.2, 0.45), w = lerp(LG, 330, k), y = 330, h = 430, hs = lerp(58, 34, clamp(k));
  const pul = 1 + 0.02 * bate(t, 0.1, 2);
  c.save(); c.translate(X0, 0); c.scale(pul, 1); c.translate(-X0, 0); c.beginPath(); c.rect(0, 0, W, meio); c.clip();
  pal(c, PRETO, "TEMPO", X0, y + (1 - ab) * -500, w, h * 0.48, { vao: 5, teto: 0.36 });
  pal(c, BRANCO, "OCUPADO", X0, y + h * 0.52 + (1 - prog(lt, o - 0.05, o + 0.25, outExpo)) * 400, w, h * 0.48, { vao: 4, teto: 0.36 });
  c.restore();
  // vazio: só o contorno, esticando até sair da tela
  const e = prog(lt, te - 0.1, te + 0.25, outExpo), s = prog(lt, va - 0.05, va + 1.5, outCubic), w2 = lerp(330, LG, e) + s * 560, yy = meio + 50, hh = 460;
  if (e > 0) {
    c.save(); c.beginPath(); c.rect(0, meio, W, H); c.clip(); c.lineJoin = "miter"; c.miterLimit = 3;
    const oco = (s1, y1, h1, kk) => { if (kk <= 0) return; c.beginPath(); palavra(c, s1, X0 + 5, y1 + (1 - kk) * 500, w2 - 10, h1, { teto: 0.34, vao: 22, haste: lerp(60, 74, s) }); c.strokeStyle = BRANCO; c.lineWidth = 22; c.stroke(); c.fillStyle = PRETO; c.fill(); };
    oco("TEMPO", yy, hh * 0.47, e); oco("VAZIO", yy + hh * 0.54, hh * 0.47, prog(lt, va - 0.08, va + 0.22, outExpo));
    c.restore();
  }
}

// ---------- plano 8 ----------
function p8(c, { cena, lt, t }) {
  const n = ev(cena, "nao"), m = ev(cena, "mudou2"), q = ev(cena, "oque"), ot = ev(cena, "otimizar");
  if (lt < ot - 0.06) {
    cheio(c, BRANCO);
    const k = springStep(Math.max(0, lt - m), 1.5, 0.42), ant = prog(lt, m - 0.16, m, ease.outQuad) * (lt < m ? 1 : 0), b = lt < m ? 1 - 0.18 * ant : 1 + 5 * k;
    const ent = prog(lt, 0, 0.3, outExpo);
    c.save(); c.translate((1 - ent) * -1080, 0);
    coluna(c, t, { b: clamp(b, 0.6, 7.2), n1: b > 3.5 ? "6" : "1", n2: b > 3.5 ? "2" : "7" }); c.restore();
    regua(c, 1, BRANCO);
    // o total não se mexe
    const kk = prog(lt, n - 0.1, n + 0.2, outExpo);
    ret(c, 0, CY0 - 100, W * kk, 100, PRETO); c.save(); c.beginPath(); c.rect(0, CY0 - 100, W * kk, 100); c.clip(); c.beginPath(); texto(c, "TOTAL 8 MINUTOS", X0, CY0 - 24, 80, 900, 82); c.fillStyle = BRANCO; c.fill(); c.restore();
    return;
  }
  cheio(c, PRETO);
  const hs = AL / 3 - 20; ["OTI", "MI", "ZAR"].forEach((s, i) => {
    const k = prog(lt, ot - 0.06 + i * 0.1, ot + 0.2 + i * 0.1, outExpo), y = Y0 + i * (hs + 30), lado = i % 2 ? 1 : -1;
    c.save(); c.translate((1 - k) * 1100 * lado, 0);
    if (i === 0) { // o O é o alvo
      pal(c, BRANCO, "TI", X0 + 400, y, LG - 400, hs, { haste: 104, teto: 0.34 });
      const cx = X0 + hs / 2, cy = y + hs / 2; for (let j = 4; j >= 0; j--) { const R = (hs / 2) * ((j + 1) / 5) * (1 + 0.05 * bate(t - j * 0.04, 0.1)); c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.fillStyle = j % 2 ? PRETO : j === 0 ? LARANJA : VERDE; c.fill(); }
    } else pal(c, i === 1 ? VERDE : BRANCO, s, X0, y, LG, hs, { haste: i === 1 ? 150 : 104, teto: 0.36 });
    c.restore();
  });
}

// ---------- plano 9 ----------
function raizes() { // feixes que descem de cada pé, se abrem em ângulo reto e nunca se cruzam
  const pes = [];
  for (const b of caixas("RAIZ", X0, LG)) { const s = Math.min(b.s, 120); if (b.ch === "I") pes.push([b.x, b.w]); else if (b.ch === "Z") pes.push([b.x, b.w]); else pes.push([b.x, s], [b.x + b.w - s, s]); }
  const fios = []; for (const [x, w] of pes) { const n = w > 150 ? 6 : 3, g = 24, v = (w - n * g) / (n - 1); for (let j = 0; j < n; j++) fios.push(x + g / 2 + j * (g + v)); }
  const N = fios.length, alvos = fios.map((_, i) => 26 + i * (1028 / (N - 1)));
  return fios.map((x, i) => {
    const X = alvos[i], esq = X < x; let k = 0; // quem vai mais longe dobra antes
    if (esq) { for (let j = i - 1; j >= 0 && alvos[j] < fios[j]; j--) k++; } else for (let j = i + 1; j < N && alvos[j] > fios[j]; j++) k++;
    const y = 70 + k * 33, q = Math.min(24, Math.abs(X - x) / 2), sg = Math.sign(X - x), fim = 560 + hash(i, 4) * 200;
    return { pts: [[x, -6], [x, y - q], [x + sg * q, y], [X - sg * q, y], [X, y + q], [X, fim]], g: 24, d0: hash(i, 9) * 160 };
  });
}
let RZ = null;
function p9(c, { cena, lt, t }) {
  const r = ev(cena, "raiz"), q = ev(cena, "quem"), cr = Math.max(q + 0.1, ev(cena, "criou") - 0.1);
  if (lt < cr) { // MANDA vira seta e dispara
    cheio(c, BRANCO);
    const n = 7, h = 128, vai = prog(lt, 0, 0.35, outExpo), sai = prog(lt, cr - 0.25, cr, inExpo);
    for (let i = 0; i < n; i++) { const d = Math.abs(i - 3), x = 64 + (3 - d) * 92 - (1 - vai) * (1200 + d * 160) + sai * (1500 - d * 60); const y = 845 + (i - 3) * (h + 14) - h / 2;
      pal(c, i === 3 ? VERDE : PRETO, "MANDA", x, y, 580, h, { teto: 0.38 }); if (d < 3) ret(c, x - 1400, y, 1384, h, i === 3 ? VERDE : PRETO); }
    return;
  }
  cheio(c, VERDE);
  const yb = 740, hl = 430, k = prog(lt, cr, cr + 0.3, outBack), esteira = 1262, cres = prog(lt, r, r + 1.15, inOutCubic);
  // esteira correndo
  ret(c, 0, esteira, W, 110, PRETO); const d = (t * 330) % 90; for (let x = -90 - d; x < W + 90; x += 90) { c.beginPath(); c.moveTo(x + 40, esteira + 14); c.lineTo(x + 62, esteira + 14); c.lineTo(x + 32, esteira + 96); c.lineTo(x + 10, esteira + 96); c.fillStyle = BRANCO; c.fill(); }
  // a palavra tenta ir com a esteira, e a raiz segura
  const puxa = -18 * (1 - bate(t, 0.2)) * cres, mapa = (X, Y) => [X + puxa * clamp((yb - Y) / hl), Y];
  RZ ??= raizes();
  c.save(); c.lineJoin = "miter"; c.lineCap = "butt";
  for (const z of RZ) { let falta = cres * 1500 - z.d0; if (falta <= 0) continue; c.beginPath(); c.moveTo(z.pts[0][0], yb - 6 + z.pts[0][1]); for (let i = 1; i < z.pts.length && falta > 0; i++) { const a = z.pts[i - 1], b = z.pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = Math.min(1, falta / l); c.lineTo(lerp(a[0], b[0], u), yb - 6 + lerp(a[1], b[1], u)); falta -= l; } c.strokeStyle = PRETO; c.lineWidth = z.g; c.stroke(); }
  c.restore();
  c.save(); c.translate(0, (1 - k) * -900); pal(c, PRETO, "RAIZ", X0, yb - hl, LG, hl, { mapa, teto: 0.3 }); c.restore();
}

// Crédito da história, ao lado da marca, enquanto o caso é contado.
function credito(c, i, lt, cena) {
  if (i < 1 || i > 4) return;
  const cor = i === 1 ? (lt < ev(cena, "recl") ? BRANCO : PRETO) : i === 4 && lt < ev(cena, "recl") ? BRANCO : PRETO;
  const placa = (i === 2 && lt < ev(cena, "recl")) || (i === 1 && lt >= ev(cena, "recl")) || (i === 4 && lt >= ev(cena, "recl"));
  if (i === 4 && lt >= ev(cena, "recl") && lt < ev(cena, "sumiu") + 0.2) return;
  if (placa) { c.fillStyle = i === 1 ? LARANJA : BRANCO; c.fillRect(152, 166, 590, 88); }
  miudo(c, "Caso contado por Alex Stone,", 170, 202, 40, cor, "left", 650); miudo(c, "The New York Times, 2012", 170, 248, 40, cor, "left", 650);
}

// ---------- montagem ----------
const PLANOS = [p1, p2, p3, p4, p5, p6, p7, p8, p9];
// instantes em que a cor inteira troca: o desfoque de movimento não atravessa um corte seco
const SECOS = [["func"], ["recl"], ["oito", "recl"], [], ["recl"], ["psi"], [], ["otimizar"], ["criou"]];
const folga = { func: -0.02, oito: 0.02, otimizar: -0.06 };

export function desenhar(ctx, { comp, t, kit, legenda }) {
  let i = cortes.findLastIndex((x) => t >= x - 1e-6); if (i < 0) i = 0;
  const cena = comp.cenas[i];
  let piso = cortes[i];
  for (const n of SECOS[i]) { const x = cena.inicio + (n === "criou" ? Math.max(ev(cena, "quem") + 0.1, ev(cena, "criou") - 0.1) : ev(cena, n) + (folga[n] ?? 0)); if (x <= t) piso = Math.max(piso, x + 1e-4); }
  // amostras do desfoque: muitas só perto de um acontecimento, que é quando algo corre
  const lq = t - cena.inicio, corre = lq < 0.5 || Object.values(cena.ev).some((e) => lq > e.t - 0.35 && lq < e.t + 0.6) || (i === 4 && lq > ev(cena, "seis") && lq < ev(cena, "maior") + 0.5);
  const N = corre ? 9 : 4, obt = 1 / 30 * 0.6;   // obturador de ~216°
  for (let k = 0; k < N; k++) {
    const tt = Math.max(Math.min(piso, t), t - obt * k / (N - 1));
    if (k && tt <= piso && t - obt * (k - 1) / (N - 1) <= piso) break;
    tc.setTransform(1, 0, 0, 1, 0, 0); tc.globalAlpha = 1; tc.lineCap = "butt"; tc.lineJoin = "miter";
    PLANOS[i](tc, { cena, lt: tt - cena.inicio, t: tt });
    ctx.globalAlpha = 1 / (k + 1); ctx.drawImage(tela, 0, 0);
  }
  ctx.globalAlpha = 1;
  // grão de impressão
  ctx.save(); ctx.globalAlpha = 0.07; ctx.globalCompositeOperation = "overlay"; const g = Math.floor(t * 12); ctx.translate(-hash(g, 1) * 256, -hash(g, 2) * 256); ctx.fillStyle = ctx.createPattern(kit.grao, "repeat"); ctx.fillRect(0, 0, W + 256, H + 256); ctx.restore();
  marca(ctx, kit, { x: X0, y: 166, tam: 88, opacidade: 1 });
  credito(ctx, i, t - cena.inicio, cena);
  desenharLegenda(ctx, legenda, t, {
    x: 502, y: 1432, tam: 56, fonte: "ArchivoPO", peso: 800,
    estilo: (c, s, w, k) => { const L = w + 56; c.fillStyle = BRANCO; c.fillRect(-L / 2, -46, L, 92); c.lineWidth = 6; c.strokeStyle = PRETO; c.strokeRect(-L / 2, -46, L, 92); c.fillStyle = PRETO; c.fillText(s, 0, 4); },
  });
}
