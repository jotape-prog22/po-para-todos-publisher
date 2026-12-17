// A ponte aérea de Berlim em colagem documental: fotos de arquivo recortadas sobre uma mesa, um barbante vermelho
// que atravessa a história e uma câmera só. Os papéis andam a 12 poses por segundo; a câmera, a 30.
// Fotos: domínio público (USAF, US Army, US Navy, USDA, Casa Branca). Origem e licença de cada uma em creditos.md.
// Fontes: Anton, Courier Prime e Caveat Brush, as três na SIL Open Font License 1.1 (arquivos .woff2 desta pasta, via Fontsource).
import { clamp, lerp, ease, prog, keys, mulberry32, hash, noise1, polylineLengths, pointAtLength, TAU } from "../../design-system/motion/util.mjs";
import { Camera } from "../../design-system/motion/camera.mjs";
import { carregarFonte, legenda as desenharLegenda } from "../../design-system/motion/livre/ajuda.mjs";

const COR = { creme: [236, 224, 199], branco: [247, 242, 230], preto: [27, 25, 24], vermelho: [200, 38, 30], verde: [81, 170, 4], kraft: [205, 183, 146], noite: [38, 41, 48], grafico: [238, 235, 218] };
const css = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const PRETO = css(COR.preto), VERMELHO = css(COR.vermelho), VERDE = css(COR.verde), BRANCO = css(COR.branco);
const ANTON = "AntonPO", MAQ = "MaquinaPO", MAO = "MaoPO";
const q12 = (t) => Math.floor(t * 12 + 1e-6) / 12;
const A = {}, TILE = {}, cacheDePecas = new Map();
let CAM = null, T = [], subCtx = null;

// ---------- papel, recorte e tinta ----------

const lona = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return [c, c.getContext("2d")]; };

function ruidoRepetido(n, celula, semente) {
  const g = n / celula, r = mulberry32(semente), v = Float32Array.from({ length: g * g }, () => r()), s = new Float32Array(n * n);
  const sv = (x) => x * x * (3 - 2 * x);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = Math.floor(x / celula), j = Math.floor(y / celula), u = sv(x / celula - i), w = sv(y / celula - j), i1 = (i + 1) % g, j1 = (j + 1) % g;
    s[y * n + x] = lerp(lerp(v[j * g + i], v[j * g + i1], u), lerp(v[j1 * g + i], v[j1 * g + i1], u), w);
  }
  return s;
}

function texturaPapel(cor, forca, semente) {
  const n = 512, [c, g] = lona(n, n), im = g.createImageData(n, n), r = mulberry32(semente);
  const a = ruidoRepetido(n, 128, semente + 1), b = ruidoRepetido(n, 32, semente + 2), d = ruidoRepetido(n, 4, semente + 3);
  for (let i = 0; i < n * n; i++) {
    const v = ((a[i] - 0.5) * 1.1 + (b[i] - 0.5) * 0.6 + (d[i] - 0.5) * 0.5 + (r() - 0.5) * 0.55) * forca;
    im.data[i * 4] = cor[0] + v; im.data[i * 4 + 1] = cor[1] + v * 1.02; im.data[i * 4 + 2] = cor[2] + v * 1.15; im.data[i * 4 + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  for (let k = 0; k < 130; k++) {   // fibras
    const x = r() * n, y = r() * n, an = r() * TAU, l = 6 + r() * 16;
    g.strokeStyle = r() < 0.5 ? "rgba(60,45,25,.13)" : "rgba(255,255,255,.16)"; g.lineWidth = 0.8;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(an) * l * 0.5 + r() * 5, y + Math.sin(an) * l * 0.5, x + Math.cos(an) * l, y + Math.sin(an) * l); g.stroke();
  }
  return c;
}

// foto → tinta preta sobre papel, com a retícula da impressão
function impressa(img, { cel = 7, forca = 0.34, claro = COR.branco, colorida = false } = {}) {
  const [c, g] = lona(img.width, img.height); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data, w = c.width, k = TAU / cel, s = Math.SQRT1_2;
  for (let i = 0; i < p.length; i += 4) {
    if (!p[i + 3]) continue;
    const x = (i / 4) % w, y = (i / 4 / w) | 0, tela = 0.5 + 0.25 * (Math.cos((x + y) * s * k) + Math.cos((x - y) * s * k));
    if (colorida) { const f = 1 - 0.16 * (1 - tela); p[i] *= f; p[i + 1] *= f; p[i + 2] *= f; continue; }
    const v = p[i] / 255, ponto = clamp((v - (1 - tela)) * 5 + 0.5), m = v > 0.965 ? v : lerp(v, ponto, forca * (1 - Math.abs(v - 0.5) * 0.9));
    for (let j = 0; j < 3; j++) p[i + j] = lerp(COR.preto[j] - 4, claro[j], m);
  }
  g.putImageData(d, 0, 0);
  return c;
}

function peca(c) {
  const e = 0.25, m = 14, [s, g] = lona(c.width * e + m * 2, c.height * e + m * 2);
  g.filter = "blur(3.5px)"; g.drawImage(c, m, m, c.width * e, c.height * e); g.filter = "none";
  g.globalCompositeOperation = "source-in"; g.fillStyle = "rgb(30,20,10)"; g.fillRect(0, 0, s.width, s.height);
  const mips = [c]; let u = c;
  while (u.width > 160) { const [n, h] = lona(u.width / 2, u.height / 2); h.imageSmoothingQuality = "high"; h.drawImage(u, 0, 0, n.width, n.height); mips.push(n); u = n; }
  return { c, s, m: m / e, w: c.width, h: c.height, mips };
}
const guardar = (chave, fn) => { let p = cacheDePecas.get(chave); if (!p) { p = fn(); cacheDePecas.set(chave, p); } return p; };

function contornoRasgado(w, h, sem, amp, lados, folga = 0) {
  const r = (i, s) => (noise1(i * 0.23, sem + s) * 0.75 + noise1(i * 0.9, sem + s + 7) * 0.45) * amp, pts = [], passo = 9;
  const L = (x) => lados.includes(x);
  for (let x = 0; x <= w; x += passo) pts.push([x, L("t") ? amp + r(x / passo, 1) + folga : 0]);
  for (let y = 0; y <= h; y += passo) pts.push([w - (L("r") ? amp + r(y / passo, 2) + folga : 0), y]);
  for (let x = w; x >= 0; x -= passo) pts.push([x, h - (L("b") ? amp + r(x / passo, 3) + folga : 0)]);
  for (let y = h; y >= 0; y -= passo) pts.push([L("l") ? amp + r(y / passo, 4) + folga : 0, y]);
  const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p;
}

// pedaço de papel (ou foto) com lados rasgados: a franja branca é a fibra do papel aparecendo
function rasgado(w, h, sem, { papel = "creme", lados = "tblr", amp = 9, desenho = null, franja = 5 } = {}) {
  const [c, g] = lona(w, h);
  g.fillStyle = "rgb(250,247,240)"; g.fill(contornoRasgado(w, h, sem, amp, lados));
  g.save(); g.clip(contornoRasgado(w, h, sem + 40, amp, lados, franja));
  g.fillStyle = g.createPattern(TILE[papel], "repeat"); g.fillRect(0, 0, w, h);
  desenho?.(g, w, h);
  g.restore();
  return peca(c);
}

function gastar(g, w, h, forca = 0.5, sem = 3) {   // falhas de tinta
  const r = mulberry32(sem); g.save(); g.globalCompositeOperation = "destination-out";
  const n = Math.round((w * h) / 420 * forca);
  for (let i = 0; i < n; i++) { g.globalAlpha = 0.25 + r() * 0.6; const s = 0.6 + r() * r() * 3.4; g.fillRect(r() * w, r() * h, s, s); }
  g.restore();
}

const medir = (() => { let g; return (f, s) => { g ??= lona(4, 4)[1]; g.font = f; return g.measureText(s).width; }; })();

// tira de papel com texto impresso
function tira(texto, { fonte = ANTON, tam = 100, cor = PRETO, papel = "branco", px = 0.32, py = 0.2, sem = 1, lados = "lr", esp = 0.01 } = {}) {
  return guardar(`t|${texto}|${fonte}|${tam}|${cor}|${papel}|${px}|${py}|${sem}|${lados}`, () => {
    const linhas = String(texto).split("\n"), f = `${fonte === MAQ ? 700 : 400} ${tam}px ${fonte}`, alt = fonte === ANTON ? 1.14 : fonte === MAQ ? 1.08 : 1.0;
    const tw = Math.max(...linhas.map((l) => medir(f, l) + l.length * esp * tam)), w = tw + tam * px * 2, h = linhas.length * tam * alt + tam * py * 2;
    return rasgado(w, h, sem * 13 + texto.length, { papel, lados, amp: 5, franja: 3, desenho: (g) => {
      const [c2, g2] = lona(w, h); g2.font = f; g2.letterSpacing = `${esp * tam}px`; g2.textAlign = "left"; g2.textBaseline = "alphabetic"; g2.fillStyle = cor;
      linhas.forEach((l, i) => g2.fillText(l, tam * px, tam * py + i * tam * alt + tam * (fonte === ANTON ? 1.0 : 0.82)));
      gastar(g2, w, h, 0.4, sem + 5); g.drawImage(c2, 0, 0);
    } });
  });
}

function carimbo(texto, { tam = 110, cor = VERMELHO, sem = 2 } = {}) {
  return guardar(`c|${texto}|${tam}|${cor}`, () => {
    const f = `400 ${tam}px ${ANTON}`, ls = texto.split("\n"), w = Math.max(...ls.map((l) => medir(f, l) + l.length * tam * 0.05)) + tam * 0.8, h = ls.length * tam * 1.16 + tam * 0.55, [c, g] = lona(w, h);
    g.strokeStyle = g.fillStyle = cor; g.lineWidth = tam * 0.085; g.strokeRect(g.lineWidth, g.lineWidth, w - 2 * g.lineWidth, h - 2 * g.lineWidth);
    g.font = f; g.letterSpacing = `${tam * 0.05}px`; g.textAlign = "center";
    ls.forEach((l, i) => g.fillText(l, w / 2 + tam * 0.025, tam * 0.27 + tam * 1.0 + i * tam * 1.16));
    gastar(g, w, h, 2.6, sem);
    const r = mulberry32(sem + 9); g.globalCompositeOperation = "destination-out";   // pontos onde a borracha não encostou
    for (let i = 0; i < 9; i++) { const x = r() * w, y = r() * h, R = tam * (0.15 + r() * 0.4), gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, "rgba(0,0,0,.5)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
    return { c, w, h, mips: [c], s: null };
  });
}

// ---------- desenhar as peças ----------

function por(ctx, P, x, y, { e = 1, ex = 1, rot = 0, alt = 1, a = 1, modo = null } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(e * ex, e); ctx.globalAlpha *= a;
  if (P.s && alt > 0) {
    ctx.save(); ctx.globalAlpha *= 0.42 / (1 + (alt - 1) * 0.25); ctx.rotate(-rot); ctx.translate((7 * alt) / e, (12 * alt) / e); ctx.rotate(rot);
    ctx.drawImage(P.s, -P.w / 2 - P.m, -P.h / 2 - P.m, P.w + 2 * P.m, P.h + 2 * P.m); ctx.restore();
  }
  if (modo) ctx.globalCompositeOperation = modo;
  const escala = e * CAM.zAgora; let i = 0; while (i < P.mips.length - 1 && escala < 0.62 / 2 ** i) i++;
  ctx.drawImage(P.mips[i], -P.w / 2, -P.h / 2, P.w, P.h);
  ctx.restore();
}

// cada papel parado ainda "respira": meio grau e um pixel e meio a cada duas poses, como em stop motion
const treme = (t, s, f = 1) => { const k = Math.floor(t * 5 + hash(s) * 3); return { x: (hash(k, s) - 0.5) * 3 * f, y: (hash(k, s, 2) - 0.5) * 3 * f, r: (hash(k, s, 3) - 0.5) * 0.009 * f }; };

// cai na mesa: vem do alto (maior e com a sombra longe), passa do ponto e assenta
function cair(ctx, P, x, y, t, t0, { e = 1, ex = 1, rot = 0, de = [0, -300], giro = 0.22, cresce = 0.35, dur = 0.42, sai = null, saiPara = [0, 1200], s = 1, f = 1, modo = null, a = 1 } = {}) {
  const q = q12(t); if (q < t0 - 0.002) return false;
  const k = ease.outBack(clamp((q - t0 + 0.04) / dur), 1.35), b = treme(q, s + x * 0.01 + y * 0.013, f), m = 1 - k;
  let X = x + de[0] * m + b.x, Y = y + de[1] * m + b.y, R = rot + giro * m + b.r, al = 1 + Math.abs(m) * 3;
  if (sai != null && q > sai) { const u = ease.inCubic(clamp((q - sai) / 0.5)); if (u >= 1) return false; X += saiPara[0] * u; Y += saiPara[1] * u; R += u * 0.3; al += u * 2; }
  por(ctx, P, X, Y, { e: e * (1 + cresce * m), ex, rot: R, alt: al, modo, a }); return true;
}

function bater(ctx, P, x, y, t, t0, { e = 1, rot = -0.1 } = {}) {   // carimbo
  const q = q12(t); if (q < t0 - 0.002) return;
  const k = clamp((q - t0) / 0.17), es = lerp(1.7, 1, ease.inQuad(k));
  por(ctx, P, x + (k >= 1 && q - t0 < 0.3 ? (hash(q) - 0.5) * 9 : 0), y, { e: e * es, rot: rot + (1 - k) * 0.12, a: 0.35 + 0.6 * k, modo: "multiply", alt: 0 });
}

const curva = (pts, n = 18) => { const s = []; for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)]; for (let j = 0; j < n; j++) { const u = j / n, f = (a, b, c, d) => 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u); s.push({ x: f(p0[0], p1[0], p2[0], p3[0]), y: f(p0[1], p1[1], p2[1], p3[1]) }); } } const u = pts.at(-1); s.push({ x: u[0], y: u[1] }); return s; };
const trilha = (pts) => { const p = Array.isArray(pts[0]) ? curva(pts) : pts, L = polylineLengths(p); return { p, L, total: L[L.length - 1] }; };

function tracar(ctx, tr, k0, k1) { const a = tr.total * k0, b = tr.total * k1, p = pointAtLength(tr.p, tr.L, a); ctx.beginPath(); ctx.moveTo(p.x, p.y); for (let i = 0; i < tr.p.length; i++) if (tr.L[i] > a && tr.L[i] < b) ctx.lineTo(tr.p[i].x, tr.p[i].y); const f = pointAtLength(tr.p, tr.L, b); ctx.lineTo(f.x, f.y); return f; }

function barbante(ctx, tr, k = 1, { larg = 9, cor = COR.vermelho } = {}) {
  if (k <= 0) return null; ctx.save(); ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.save(); ctx.translate(6, 11); tracar(ctx, tr, 0, k); ctx.strokeStyle = "rgba(40,25,10,.28)"; ctx.lineWidth = larg * 1.15; ctx.stroke(); ctx.restore();
  const f = tracar(ctx, tr, 0, k); ctx.strokeStyle = css(cor.map((v) => v * 0.62)); ctx.lineWidth = larg; ctx.stroke();
  ctx.strokeStyle = css(cor); ctx.lineWidth = larg * 0.72; ctx.stroke();
  ctx.lineCap = "butt"; ctx.setLineDash([larg * 0.42, larg * 0.75]); ctx.strokeStyle = css(cor.map((v) => Math.min(255, v * 0.6 + 130)), 0.75); ctx.lineWidth = larg * 0.34; ctx.stroke();
  ctx.restore(); return f;
}

function caneta(ctx, tr, k, { larg = 13, cor = VERMELHO, sem = 1 } = {}) {   // marcador: dois traços que quase coincidem
  if (k <= 0) return null; ctx.save(); ctx.globalCompositeOperation = "multiply"; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = cor; let f;
  for (let j = 0; j < 2; j++) { ctx.save(); ctx.translate((hash(sem, j) - 0.5) * larg * 0.35, (hash(sem, j, 1) - 0.5) * larg * 0.35); ctx.globalAlpha *= 0.82; ctx.lineWidth = larg * (j ? 0.72 : 0.95); f = tracar(ctx, tr, 0, k); ctx.stroke(); ctx.restore(); }
  ctx.restore(); return f;
}
const xis = (ctx, x, y, r, t, t0, o = {}) => { const q = q12(t); caneta(ctx, trilha([{ x: x - r, y: y - r * 0.9 }, { x: x + r, y: y + r }]), prog(q, t0, t0 + 0.17), { larg: 24, ...o }); caneta(ctx, trilha([{ x: x + r * 0.95, y: y - r }, { x: x - r, y: y + r * 0.92 }]), prog(q, t0 + 0.13, t0 + 0.3), { larg: 24, sem: 4, ...o }); };
const circular = (x, y, rx, ry, sem = 1) => trilha(Array.from({ length: 44 }, (_, i) => { const a = -2.2 + (i / 43) * TAU * 1.12, d = 1 + noise1(i * 0.16, sem) * 0.06 + i * 0.0016; return { x: x + Math.cos(a) * rx * d, y: y + Math.sin(a) * ry * d }; }));
function seta(ctx, pts, k, o = {}) {
  const tr = trilha(pts), f = caneta(ctx, tr, Math.min(1, k / 0.75), { larg: 15, ...o }); if (k < 0.75) return;
  const g = pointAtLength(tr.p, tr.L, tr.total).angle, n = (o.larg ?? 15) * 3.4, u = clamp((k - 0.75) / 0.25);
  for (const s of [-1, 1]) caneta(ctx, trilha([{ x: f.x, y: f.y }, { x: f.x - Math.cos(g + s * 0.62) * n, y: f.y - Math.sin(g + s * 0.62) * n }]), u, { larg: 15, ...o });
}
function manuscrito(ctx, s, x, y, tam, t, t0, { cor = PRETO, rot = -0.04, alinhar = "left", letras = 26, sai = Infinity } = {}) {
  if (t > sai) return; const q = q12(t), n = Math.floor((q - t0) * letras); if (n <= 0) return; const b = treme(q, x + y, 0.6);
  ctx.save(); ctx.translate(x + b.x, y + b.y); ctx.rotate(rot); ctx.font = `400 ${tam}px ${MAO}`; ctx.fillStyle = cor; ctx.textBaseline = "middle"; ctx.textAlign = "left"; ctx.globalCompositeOperation = cor === BRANCO ? "source-over" : "multiply";
  const w = ctx.measureText(s).width; ctx.fillText(s.slice(0, n), alinhar === "center" ? -w / 2 : alinhar === "right" ? -w : 0, 0); ctx.restore();
}
function alfinete(ctx, x, y, t, t0, cor = COR.vermelho, r = 17) {
  const q = q12(t); if (q < t0 - 0.002) return; const k = ease.outBack(clamp((q - t0) / 0.25), 2.2), R = r * (1.9 - 0.9 * k), dy = -(1 - k) * 130;
  ctx.save(); ctx.fillStyle = "rgba(30,20,10,.35)"; ctx.beginPath(); ctx.ellipse(x + 10, y + 9, r * 1.1, r * 0.6, 0.5, 0, TAU); ctx.fill();
  const g = ctx.createRadialGradient(x - R * 0.35, y + dy - R * 0.75, 1, x, y + dy - R * 0.4, R * 1.15); g.addColorStop(0, "#fff"); g.addColorStop(0.22, css(cor.map((v) => Math.min(255, v + 60)))); g.addColorStop(0.7, css(cor)); g.addColorStop(1, css(cor.map((v) => v * 0.5)));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y + dy - R * 0.4, R, 0, TAU); ctx.fill(); ctx.restore();
}
const fita = (sem, w = 190, h = 58) => guardar(`f|${sem}|${w}`, () => { const [c, g] = lona(w, h), r = mulberry32(sem); g.beginPath(); for (let i = 0; i <= 8; i++) g.lineTo(i % 2 ? 7 : 0, (i / 8) * h); for (let i = 8; i >= 0; i--) g.lineTo(w - (i % 2 ? 7 : 0), (i / 8) * h); g.closePath(); g.fillStyle = "rgba(222,202,150,.72)"; g.fill(); g.clip(); for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(255,255,255,${0.05 + r() * 0.12})`; g.fillRect(r() * w, 0, 2 + r() * 16, h); } return peca(c); });

function raios(ctx, x, y, r0, r1, n, cor, giro = 0) { ctx.save(); ctx.translate(x, y); ctx.rotate(giro); ctx.fillStyle = cor; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, d = (TAU / n) * 0.25; ctx.beginPath(); ctx.moveTo(Math.cos(a - d) * r0, Math.sin(a - d) * r0); ctx.lineTo(Math.cos(a - d) * r1, Math.sin(a - d) * r1); ctx.lineTo(Math.cos(a + d) * r1, Math.sin(a + d) * r1); ctx.lineTo(Math.cos(a + d) * r0, Math.sin(a + d) * r0); ctx.fill(); } ctx.restore(); }

function reticula(g, x0, y0, w, h, cor, raio, passo = 14) { g.fillStyle = cor; for (let j = 0, y = y0; y < y0 + h; y += passo * 0.7, j++) for (let x = x0 + (j % 2) * passo * 0.5; x < x0 + w; x += passo) { const r = raio((x - x0) / w, (y - y0) / h) * passo * 0.62; if (r > 0.4) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } } }

// C-54 recortado, com as hélices girando por cima da foto parada
const HELICES = [[178, 352, 62], [84, 372, 46], [556, 262, 78], [822, 190, 92]];
function aviao(ctx, x, y, t, { e = 0.6, rot = 0, ex = 1, alt = 2.4, P = A.c54, helices = true, s = 1 } = {}) {
  const b = treme(q12(t), s, 0.8); por(ctx, P, x + b.x, y + b.y, { e, ex, rot: rot + b.r, alt });
  if (!helices || P !== A.c54 || e * CAM.zAgora < 0.16) return;
  ctx.save(); ctx.translate(x + b.x, y + b.y); ctx.rotate(rot + b.r); ctx.scale(e * ex, e); ctx.translate(-P.w / 2, -P.h / 2);
  HELICES.forEach(([hx, hy, r], i) => { const g0 = Math.floor(t * 12) * 1.9 + i; ctx.save(); ctx.translate(hx, hy); ctx.rotate(-0.12); ctx.scale(0.62, 1); ctx.fillStyle = "rgba(240,234,220,.30)"; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); ctx.strokeStyle = "rgba(27,25,24,.5)"; ctx.lineWidth = r * 0.16; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(0, 0, r * 0.62, g0 + (k * TAU) / 3, g0 + (k * TAU) / 3 + 0.5); ctx.stroke(); } ctx.restore(); });
  ctx.restore();
}

// ---------- mundo e câmera ----------

const LUGAR = { gancho: [0, 0], mapa: [0, -2700], fila: [1500, -5000], tunner: [3100, -5000], ritmo: [3100, -1950], dilema: [3100, 350], conta: [4900, 350], grafico: [4900, 1890], elo: [4900, 4250], licao: [2900, 4250] };

const REGRA = 1500;

function no(ctx, cam, lugar, p, fn) {   // p: profundidade (1 = a mesa; >1 mais perto da câmera)
  p = 1 + (p - 1) * clamp((cam.z - 0.2) / 0.5); const z = cam.z ** p;   // de longe, o quadro inteiro fica num plano só
  ctx.save(); ctx.translate(540, 960); ctx.rotate(cam.giro); ctx.scale(z, z); ctx.translate((lugar[0] - cam.cx) * p, (lugar[1] - cam.cy) * p); fn(ctx); ctx.restore();
}
const simples = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");

function montarTempos(comp) {
  T = comp.cenas.map((c, i) => ({ ini: c.inicio, fim: c.fim, f: (n = 1) => c.inicio + c.falas[n - 1].t0, ff: (n = 1) => c.inicio + c.falas[n - 1].t1,
    w: (palavra, d = 0, vez = 1) => { const ws = c.falas.flatMap((f) => f.palavras).filter((x) => simples(x.texto) === simples(palavra)); if (!ws[vez - 1]) throw new Error(`plano ${i + 1}: não achei "${palavra}"`); return c.inicio + ws[vez - 1].t0 + d; } }));
}

function montarCamera(comp) {
  const c = new Camera(1080, 1920), L = LUGAR, K = (t, l, dx, dy, z, g = 0, e = ease.inOutCubic) => c.chave(t, l[0] + dx, l[1] + dy, z, g, e), lin = ease.linear, [p1, p2, p3, p4, p5, p6, p7, p8, p9] = T;
  K(0, L.gancho, 60, -90, 1.16, 0.02); K(p1.w("Pra", -0.08), L.gancho, 0, -30, 1.03, -0.006, ease.outCubic); K(p1.w("dois", 0.35), L.gancho, 0, 0, 0.98, 0, ease.inOutCubic); K(p1.fim - 0.28, L.gancho, 0, -30, 1.02, 0, lin);
  K(p2.ini + 0.38, L.mapa, 0, 0, 0.98, -0.012); K(p2.w("fecham", 0.1), L.mapa, 0, 10, 1.03, 0, lin); K(p2.ff() - 0.1, L.mapa, 6, 20, 1.07, 0.004, lin); K(p2.fim - 0.25, L.mapa, 60, -40, 1.12, 0.012, lin);
  K(p3.ini + 0.36, L.fila, 0, 120, 1.04, 0.02); K(p3.w("Na", -0.05), L.fila, 0, 0, 0.98, -0.006, lin); K(p3.fim - 0.26, L.fila, 0, -70, 1.03, -0.02, lin);
  K(p4.ini + 0.36, L.tunner, 0, 0, 1.0, 0); K(p4.w("errou", -0.12), L.tunner, -10, -20, 1.09, 0.008, lin); K(p4.w("errou", 0.42), L.tunner, 0, REGRA, 1.0, -0.008); K(p4.fim - 0.25, L.tunner, -20, REGRA + 10, 1.05, 0.004, lin);
  K(p5.ini + 0.32, L.ritmo, 0, 0, 1, 0); K(p5.w("No", -0.1), L.ritmo, 0, 10, 1.05, 0.004, lin); K(p5.w("recorde", 0.25), L.ritmo, 0, 20, 0.98, -0.004); K(p5.fim - 0.3, L.ritmo, 0, 10, 1.03, 0, lin);
  K(p6.ini + 0.38, L.dilema, 0, 0, 0.97, -0.01); K(p6.w("ou", -0.05), L.dilema, 0, -40, 1.04, 0.006, lin); K(p6.w("construir", 0.3), L.dilema, 0, 40, 1.03, 0.0); K(p6.fim - 0.25, L.dilema, 0, 20, 0.99, -0.004, lin);
  K(p7.ini + 0.38, L.conta, 0, 0, 1, 0.012); K(p7.w("programação", -0.15), L.conta, 0, 20, 1.06, -0.004, lin); K(p7.w("programação", 0.42), L.grafico, 0, 0, 0.98, 0); K(p7.fim - 0.28, L.grafico, 10, -10, 1.06, 0.008, lin);
  K(p8.ini + 0.38, L.elo, 0, 0, 1, -0.01); K(p8.w("Mas"), L.elo, 0, -10, 1.04, 0, lin); K(p8.fim - 0.25, L.elo, 0, 0, 1.0, 0.008, lin);
  K(p9.ini + 0.36, L.licao, 0, 0, 1, 0.008); K(p9.ff() + 0.02, L.licao, 0, -20, 1.04, -0.004, lin);
  K(p9.f(2) + 0.62, [2250, -470], 0, 0, 0.152, 0.012, ease.inOutCubic); K(p9.w("acha", 0.05), [2250, -470], 20, 0, 0.158, 0.0, lin); K(p9.w("planejar", 0.45), L.gancho, 0, 0, 0.99, 0, ease.inOutCubic); K(p9.fim, L.gancho, 0, -20, 1.03, 0, ease.outQuad);
  return c;
}

// ---------- cenas ----------

const CENAS = {
  gancho(c, t, N) {
    const [p1] = T, p9 = T[8], fim = t > p1.fim + 2, t2 = p1.w("dois"), q = q12(t);
    N(0.82, (g) => { por(g, A.sol, 70, -330, { rot: treme(q, 4).r * 2, alt: 0.6 }); });
    N(0.9, (g) => { por(g, A.nuvem1, -330 + (fim ? 0 : t * 14), -140, { e: 1 }); por(g, A.nuvem2, 360 - (fim ? 0 : t * 10), -560, { e: 0.9 }); });
    // carvão: a pilha, a grua e as duas pessoas são da mesma foto
    if (!fim) N(1, (g) => { const u = ease.inBack(prog(q, t2 - 0.17, t2 + 0.25), 1.2), b = treme(q, 2, 0.7); por(g, A.coal, b.x, 196 + b.y + u * 1900, { e: 0.86, rot: b.r * 0.5 - u * 0.12, alt: 1.6 }); });
    if (!fim) {
      const k = keys(q12(t) * 0.5 + t * 0.5, [[0, 0], [p1.w("Pra"), 1, ease.outCubic], [p1.fim - 0.3, 1.35, ease.linear]]);   // meio pose, meio câmera: pula sem tremer
      if (t < p1.fim - 0.3) N(1.25, (g) => aviao(g, lerp(250, -10, k), lerp(-310, -270, k), t, { e: lerp(0.6, 0.72, Math.min(1, k)), rot: lerp(0.1, -0.02, Math.min(1, k)) + Math.sin(t * 2.1) * 0.012, alt: 4 }));
      else { passageiro(c, camAtual, t); voou = true; }
      N(1.1, (g) => {
        cair(g, tira("CARVÃO", { tam: 190, papel: "preto", cor: BRANCO, sem: 3 }), -110, -545, t, Math.max(0, p1.w("carvão", -0.06)), { rot: -0.045, sai: t2 - 0.15, saiPara: [-900, -200], de: [-500, -60] });
        cair(g, tira("DE AVIÃO", { tam: 120, papel: "vermelho", cor: BRANCO, sem: 5 }), 170, -385, t, p1.w("avião", -0.06), { rot: 0.03, sai: t2 - 0.1, saiPara: [900, -100], de: [500, 0] });
      });
    } else {   // volta no fim: a fila de aviões agora tem ritmo
      N(1.1, (g) => { const tr = trilha([[560, -700], [250, -560], [-120, -470], [-620, -420]]); barbante(g, tr, 1, { larg: 7 }); const v = (q - p9.ini) * 0.11; for (let i = 0; i < 4; i++) { const u = (v + i / 4) % 1, p = pointAtLength(tr.p, tr.L, u * tr.total); aviao(g, p.x, p.y + 40, t, { e: 0.17 + 0.1 * u, s: i, alt: 2 }); } });
    }
    N(1.12, (g) => { const b = treme(q, 8, 0.7), u = fim ? 1 : ease.outBack(prog(q, t2 - 0.1, t2 + 0.38), 1.1); if (u > 0) por(g, A.crowd, b.x - 40, 560 + (1 - u) * 1150 + b.y, { e: 0.9, rot: b.r * 0.5, alt: 2.4 }); });
    N(1.15, (g) => {
      if (!fim) { cair(g, tira("2 MILHÕES", { tam: 200, papel: "vermelho", cor: BRANCO, sem: 7 }), -40, -545, t, t2, { rot: -0.035, de: [0, -420], giro: -0.2 }); cair(g, tira("de pessoas", { fonte: MAQ, tam: 64, sem: 8 }), 180, -400, t, p1.w("pessoas", -0.1), { rot: 0.02, de: [400, 0] }); }
      else { cair(g, tira("PLANEJAR", { tam: 170, papel: "verde", cor: PRETO, sem: 9 }), -60, -90, t, p9.w("planejar", -0.02), { rot: -0.04, de: [-700, 0] }); cair(g, tira("não é perda de tempo", { fonte: MAQ, tam: 56, sem: 10 }), 20, 45, t, p9.w("perda", 0.05), { rot: 0.015, de: [700, 0] }); }
    });
  },

  mapa(c, t, N) {
    const p = T[1], q = q12(t), M = (x, y) => [(x - 1180) * 1.25, (y - 700) * 1.25], berlim = M(1480, 560);
    N(1, (g) => {
      por(g, A.folhaMapa, 0, 0, { alt: 1.2 });
      const tz = p.w("soviéticos", -0.05);
      cair(g, A.zona, M(1250, 560)[0], M(1250, 560)[1], t, tz, { de: [700, -200], giro: 0.12, dur: 0.5, modo: "multiply", f: 0.4 });
      // estrada e trilho: tiras que chegam a Berlim e são rasgadas ao meio
      const corta = (P, x, y, rot, t0, s) => { const k = ease.outBack(prog(q, t0, t0 + 0.3), 1.6); for (const l of [0, 1]) { const d = l ? 1 : -1; por(g, P[l], x + Math.cos(rot) * d * (230 + 34 * k), y + Math.sin(rot) * d * 230 + (l ? 26 : 8) * k, { rot: rot + d * 0.09 * k + treme(q, s + l).r * 0.5, alt: 1 + k }); } };
      const e0 = p.ini + 0.1; if (q > e0) { const x0 = -190, vem = 1 - ease.outCubic(prog(q, e0, e0 + 0.45)); g.save(); g.translate(-900 * vem, 0); corta(A.estrada, -130, -20, -0.16, p.w("estradas", 0.1), 5); g.restore(); }
      const e1 = p.ini + 0.3; if (q > e1) { const vem = 1 - ease.outCubic(prog(q, e1, e1 + 0.45)); g.save(); g.translate(-900 * vem, 0); corta(A.trilho, -130, 190, -0.36, p.w("trilhos", 0.1), 9); g.restore(); }
      cair(g, A.fechado, -140, -20, t, p.w("estradas", 0.12), { rot: -0.2, de: [0, -90], cresce: 0.9, giro: 0.1, dur: 0.22 }); cair(g, A.fechado, -120, 190, t, p.w("trilhos", 0.12), { rot: -0.31, de: [0, -90], cresce: 0.9, giro: -0.1, dur: 0.22 });
      alfinete(g, berlim[0], berlim[1], t, p.w("Berlim", 0.02), COR.vermelho, 24);
      const tc = p.w("trilhos", 0.5), tr = trilha([[-640, 420], M(788, 906), M(1140, 755), berlim]); const k = ease.inOutCubic(prog(t, tc, tc + 0.6)); barbante(g, tr, k, { larg: 11 });
      if (k > 0.02) { const v = pointAtLength(tr.p, tr.L, tr.total * k); aviao(g, v.x, v.y - 46, t, { e: 0.17, ex: -1, rot: -0.3, alt: 3 }); }
    });
    N(1.1, (g) => {
      cair(g, tira("BERLIM, 1948", { tam: 140, papel: "preto", cor: BRANCO, sem: 12 }), -20, -525, t, p.w("Berlim", -0.1), { rot: -0.03, de: [-800, 0] });
      cair(g, tira("SÓ SOBRA O CÉU", { tam: 104, papel: "vermelho", cor: BRANCO, sem: 13 }), -60, -300, t, p.w("trilhos", 0.62), { rot: 0.025, de: [0, -420] });
    });
  },

  fila(c, t, N) {
    const p = T[2], q = q12(t), ch = p.w("Na"), mais = p.w("empilharam"), n = Math.round(keys(q, [[p.ini, 2], [p.w("fila", 0.1), 5, ease.linear], [ch, 6, ease.linear], [mais + 0.3, 11, ease.linear]]));
    N(0.92, (g) => por(g, A.noite, 0, 0, { alt: 2 }));
    N(0.96, (g) => { const b = treme(q, 3, 0.5); por(g, A.tempel, b.x, 690 + b.y, { e: 1.0, rot: -0.03, alt: 2 }); });
    const andar = 11, Y = (i) => 300 - i * 64, orb = (i, u) => { const a = u * TAU; return { x: Math.cos(a) * (300 + (i % 2) * 40), y: Math.sin(a) * 34, f: Math.sin(a) }; };
    const avs = Array.from({ length: n }, (_, i) => { const u = hash(i, 3) + q * 0.16 * (1 + 0.1 * hash(i)), o = orb(i, u), chega = ease.outBack(clamp((q - (p.ini + i * 0.18)) / 0.5), 1.1); return { ...o, i, y: o.y + Y(i % andar), dir: -Math.sin(u * TAU) }; });
    const volta = (i) => trilha(Array.from({ length: 40 }, (_, j) => { const a = (j / 39) * TAU; return { x: Math.cos(a) * 320, y: Math.sin(a) * 34 + Y(i) - (j / 39) * 0 }; }));
    N(1.05, (g) => { g.globalAlpha = 0.9; for (let i = 0; i < Math.min(n, andar); i++) barbante(g, A.voltas[i] ??= volta(i), 1, { larg: 4 }); });
    N(0.98, (g) => por(g, A.nuvemE, -330 + Math.sin(t * 0.7) * 14, -330, { e: 1.15, alt: 2 }));
    N(1.08, (g) => { for (const a of avs.sort((x, y) => x.f - y.f)) aviao(g, a.x, a.y - 14, t, { e: 0.215 + 0.03 * a.f, ex: a.dir > 0 ? -1 : 1, rot: a.dir * 0.05, alt: 1.6, s: a.i, P: a.i % 3 ? A.c54 : A.r5dG }); });
    N(1.2, (g) => por(g, A.nuvemE2, 350 - Math.sin(t * 0.6) * 18, 120, { e: 1, alt: 3 }));
    N(1.3, (g) => {   // chuva riscada à mão, outra a cada pose
      const f = keys(t, [[ch - 0.25, 0.12], [ch + 0.25, 1]]), pose = Math.floor(t * 12); g.strokeStyle = "rgba(238,232,215,.62)"; g.lineCap = "round";
      for (let i = 0; i < 150 * f; i++) { const x = hash(i, pose) * 1500 - 750, y = hash(i, pose, 2) * 2100 - 1050, l = 40 + hash(i, pose, 3) * 90; g.lineWidth = 1.5 + hash(i, 5) * 2.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x - l * 0.3, y + l); g.stroke(); }
    });
    N(1.12, (g) => {
      cair(g, tira("FILA NO CÉU", { tam: 150, papel: "branco", sem: 15 }), -20, -520, t, p.w("fila", -0.08), { rot: -0.03, de: [0, -420] });
      cair(g, tira("13 de agosto de 1948", { fonte: MAQ, tam: 50, papel: "vermelho", cor: BRANCO, sem: 16 }), -60, 262, t, ch, { rot: 0.02, de: [-700, 0] });
    });
  },

  tunner(c, t, N) {
    const p = T[3], q = q12(t), te = p.w("errou"), tv = p.w("Volta");
    N(0.9, (g) => { por(g, A.papelTunner, 0, -80, { alt: 1 }); g.save(); g.beginPath(); g.rect(-680, -845, 1360, 1530); g.clip(); raios(g, -20, -380, 120, 1300, 22, css([158, 130, 88], 0.55), Math.floor(t * 6) * 0.018); g.restore(); });
    N(1.02, (g) => cair(g, A.tunner, -10, -200, t, p.ini - 0.1, { e: 0.8, rot: -0.02, de: [0, 900], giro: 0.1, cresce: 0, dur: 0.5 }));
    N(1.14, (g) => { cair(g, tira("GENERAL TUNNER", { tam: 118, papel: "vermelho", cor: BRANCO, sem: 18 }), -30, 190, t, p.w("general", -0.05), { rot: -0.035, de: [-900, 0] }); cair(g, tira("comandante da ponte aérea", { fonte: MAQ, tam: 46, sem: 19 }), 20, 308, t, p.w("Tunner", 0.1), { rot: 0.012, de: [800, 0] }); });
    // a regra: passou da pista, segue em frente e volta para a base
    N(1, (g) => { g.translate(0, REGRA); por(g, A.folhaRegra, 0, 0, { alt: 1.4 }); por(g, A.tempelG, 60, 40, { rot: -0.05, alt: 1.5 }); por(g, fita(5), -400, -190, { rot: -0.7, alt: 0.4 }); por(g, fita(6), 490, -220, { rot: 0.6, alt: 0.4 });
      const ida = trilha([[640, -470], [330, -240], [60, -120], [-190, -150], [-330, -300]]), vol = trilha([[-330, -300], [-390, -420], [-250, -500], [60, -440], [700, -560]]);
      const k = ease.outQuad(prog(t, te - 0.1, tv)), k2 = ease.inOutCubic(prog(t, tv, tv + 0.75)); barbante(g, ida, k, { larg: 10 }); barbante(g, vol, k2, { larg: 10 });
      const u = k2 > 0 ? pointAtLength(vol.p, vol.L, vol.total * k2) : pointAtLength(ida.p, ida.L, ida.total * k), esq = k2 > 0.3; aviao(g, u.x, u.y - 50, t, { e: 0.36, ex: esq ? -1 : 1, rot: k2 > 0 ? (esq ? -0.05 : 0.15) : lerp(-0.16, 0.14, k), alt: 5 });
    });
    N(1.12, (g) => { g.translate(0, REGRA); xis(g, 70, 70, 70, t, te + 0.42);
      cair(g, tira("ERROU O POUSO?", { tam: 108, papel: "branco", sem: 20 }), 15, -520, t, te, { rot: -0.03, de: [800, 0] });
      cair(g, tira("VOLTA PRA BASE", { tam: 128, papel: "vermelho", cor: BRANCO, sem: 21 }), 0, 325, t, tv, { rot: 0.025, de: [0, 500] }); });
  },

  ritmo(c, t, N) {
    const p = T[4], q = q12(t), tr = p.w("No"), tq = p.w("três");
    N(0.95, (g) => { por(g, A.papelRitmo, 0, 0, { alt: 1 }); });
    const linha = A.linhaRitmo;
    N(1, (g) => {
      cair(g, A.corte, 0, -520, t, p.ini - 0.15, { rot: -0.015, de: [900, 0], dur: 0.5 });
      caneta(g, A.circulo3, prog(q, tq - 0.1, tq + 0.35), { larg: 13 });
      const sai = tr - 0.05;
      cair(g, tira("3", { tam: 560, papel: "preto", cor: BRANCO, sem: 23, px: 0.16, py: 0.04 }), -270, -35, t, p.w("cada", -0.04), { rot: -0.04, sai, saiPara: [-1000, 0], de: [0, -600] });
      cair(g, tira("MINUTOS", { tam: 150, papel: "vermelho", cor: BRANCO, sem: 24 }), 170, -130, t, p.w("minutos", -0.05), { rot: 0.03, sai, saiPara: [1000, 0], de: [700, 0] });
      barbante(g, linha, 1, { larg: 9 });
      const bt = (t - p.ini) / 0.62, passo = Math.floor(bt) + ease.outBack(clamp((bt % 1) / 0.45), 1.2);   // anda no compasso: um lugar por batida
      for (let i = -1; i < 5; i++) { const u = (i + passo - Math.floor(passo)) / 4.2; if (u < -0.12 || u > 1.1) continue; const v = pointAtLength(linha.p, linha.L, clamp(u) * linha.total); aviao(g, v.x + (u > 1 ? -(u - 1) * 900 : u < 0 ? -u * 900 : 0), v.y - 48, t, { e: 0.25, rot: -0.05, s: i - Math.floor(passo) + 60, alt: 3 }); }
    });
    N(1.06, (g) => {   // o recorde: um desenho de avião por voo
      const k = ease.outBack(prog(q, tr - 0.12, tr + 0.36), 1.05); if (k <= 0) return; const b = treme(q, 6, 0.5); g.translate(b.x, 50 + (1 - k) * 1700 + b.y); g.rotate(-0.012 + b.r * 0.4); por(g, A.folhaRecorde, 0, -40, { alt: 2.5 });
      const total = 1398, feitos = Math.round(total * ease.inOutQuad(prog(q, tr + 0.2, p.w("minuto", 0.1)))), L = A.mural, cheias = Math.floor(feitos / L.col), resto = feitos % L.col;
      g.save(); g.translate(-L.w / 2, -390); if (cheias) g.drawImage(L.c, 0, 0, L.w, cheias * L.p, 0, 0, L.w, cheias * L.p); if (resto) g.drawImage(L.c, 0, cheias * L.p, resto * L.p, L.p, 0, cheias * L.p, resto * L.p, L.p); g.restore();
      g.fillStyle = PRETO; g.textAlign = "left"; g.textBaseline = "alphabetic"; g.font = `400 190px ${ANTON}`; g.fillText(feitos.toLocaleString("pt-BR"), -430, -450); g.font = `700 52px ${MAQ}`; g.fillStyle = VERMELHO; g.fillText("voos", 60, -540); g.fillText("em 24 horas", 60, -480);
    });
    N(1.14, (g) => cair(g, tira("PÁSCOA DE 1949", { tam: 92, papel: "vermelho", cor: BRANCO, sem: 26 }), 130, 325, t, p.w("quase", -0.02), { rot: -0.035, de: [800, 0] }));
  },

  dilema(c, t, N) {
    const p = T[5], q = q12(t), tc = p.w("comida"), tp = p.w("construir"), foco = t < tp ? 0 : 1;
    N(0.95, (g) => por(g, A.papelDilema, 0, 0, { alt: 1 }));
    N(1.03, (g) => cair(g, A.plank2, -60, 900, t, p.ini, { e: 0.8, rot: -0.05, de: [0, 900] }));
    N(1, (g) => { const z = 1 + 0.05 * ease.outCubic(prog(t, tc - 0.1, tc + 0.6)); cair(g, A.flour, -20, -440, t, p.ini - 0.1, { e: 0.9 * z, rot: -0.03, de: [-900, 0], dur: 0.5 }); });
    N(1, (g) => cair(g, A.graderF, 30, 190, t, p.ini + 0.1, { e: 0.86, rot: 0.022, de: [900, 0], dur: 0.5 }));
    N(1.09, (g) => { const k = prog(q, p.ini + 0.1, p.ini + 0.55); if (k >= 1) { g.save(); g.beginPath(); g.rect(-560, -300, 1180, 838); g.clip(); por(g, A.grader, 30 - 18, 190 + 34, { e: 0.8, rot: 0.022, alt: 2.5 }); g.restore(); } });
    N(1.12, (g) => {
      cair(g, tira("COMIDA", { tam: 160, papel: "branco", sem: 28 }), -150, -545, t, tc - 0.06, { rot: -0.05, de: [-700, 0] });
      cair(g, tira("OUTRA PISTA", { tam: 150, papel: "preto", cor: BRANCO, sem: 29 }), 90, 330, t, p.w("outra", -0.08), { rot: 0.03, de: [700, 0] });
    });
    N(1.2, (g) => {
      if (!cair(g, A.ficha, 105, -125, t, p.w("dilema", -0.05), { rot: 0.04, de: [0, -700] })) return;
      g.save(); g.translate(105, -125); g.rotate(0.04); xis(g, -217, 28 - 14, 22, t, tc + 0.1, { larg: 13 }); if (q > tp + 0.3) { caneta(g, trilha([{ x: -178, y: 18 }, { x: 10, y: 10 }]), prog(q, tp + 0.1, tp + 0.3), { larg: 12 }); } xis(g, -217, 92 - 12, 22, t, tp + 0.3, { larg: 13 }); g.restore();
      manuscrito(g, "?", 372, -150, 230, t, p.w("pista", 0.05), { cor: VERMELHO, rot: 0.12, letras: 60 });
    });
  },

  conta(c, t, N) {
    const p = T[6], q = q12(t), te = p.w("equações");
    N(0.95, (g) => por(g, A.quadriculado, 0, 770, { alt: 1 }));
    N(1.02, (g) => cair(g, A.carry, 60, 745, t, p.ini - 0.1, { e: 0.7, rot: 0.06, de: [0, 900] }));
    N(0.97, (g) => { const k = ease.outBack(prog(q, p.ini, p.ini + 0.4)); if (k > 0) por(g, A.discoVerde, -190, -340, { e: k * 0.95, alt: 0.6 }); });
    N(1.03, (g) => { cair(g, A.dantzig, -190, -330, t, p.ini - 0.05, { e: 0.56, rot: 0.01, de: [-800, 0], giro: -0.1, cresce: 0, dur: 0.5 }); });
    N(1.1, (g) => {
      cair(g, tira("GEORGE DANTZIG", { tam: 78, papel: "preto", cor: BRANCO, sem: 31 }), -195, -120, t, p.w("Dantzig", -0.05), { rot: -0.03, de: [-700, 0] });
      cair(g, tira("Dantzig, 1976", { fonte: MAQ, tam: 40, sem: 32 }), 240, -196, t, p.w("Dantzig", 0.1), { rot: 0.02, de: [-500, 0] });
      cair(g, A.cartaoWood, 265, -380, t, p.w("Wood", -0.08), { rot: 0.05, de: [700, -100] });
    });
    N(1.08, (g) => {
      const q0 = te - 0.35; if (!cair(g, A.equacao, -10, 222, t, q0, { rot: -0.012, de: [0, 700], giro: 0.06 })) return;
    });
  },

  grafico(c, t, N) {
    const p = T[6], q = q12(t), t0 = p.w("programação"), tm = p.w("melhor"), tl = p.w("limites"), O = [-400, 330], X = (x, y) => ({ x: O[0] + x, y: O[1] - y });
    N(1.04, (g) => { const b = treme(q, 5, 0.5); por(g, A.plank, 190 + b.x, 960 + b.y, { e: 0.72, rot: -0.07, alt: 2 }); por(g, fita(21), 190, 540, { rot: 0.05, alt: 0.4 }); });
    N(1, (g) => {
      g.save(); g.lineCap = "round"; const k = ease.outCubic(prog(q, t0 + 0.1, t0 + 0.5)); if (k > 0) { seta(g, [X(0, -20), X(0, 330 * k), X(0, 650 * k)].map((v) => [v.x, v.y]), k, { cor: PRETO, larg: 11 }); seta(g, [X(-20, 0), X(380 * k, 0), X(760 * k, 0)].map((v) => [v.x, v.y]), k, { cor: PRETO, larg: 11 }); } g.restore();
      const kr = ease.outBack(prog(q, t0 + 0.3, t0 + 0.65), 1.1); if (kr > 0) por(g, A.regiao, O[0] + 345, O[1] - 272, { e: kr, rot: (1 - kr) * 0.3, alt: 1.2 });
      const lim = [[A.lim1, 618, 172, 1.195], [A.lim2, 402, 462, 0.59], [A.lim3, 118, 556, 0]], tq = Math.max(t0 + 0.45, 0);
      lim.forEach(([P, x, y, r], i) => { const v = X(x, y), viva = q > tl - 0.1 && q < tl + 0.5; cair(g, P, v.x, v.y, t, tq + i * 0.12, { rot: r, de: [300, -300], e: viva ? 1.05 : 1 }); });
      // o barbante varre a região até encostar no último canto possível
      const n = [0.75, 0.66], B = X(534, 360), s = keys(t, [[tm - 0.3, 0.12], [p.w("plano", 0.02), 1, ease.inOutCubic]]), d = { x: O[0] + (B.x - O[0]) * s, y: O[1] + (B.y - O[1]) * s };
      if (t > tm - 0.35) barbante(g, trilha([{ x: d.x - 420 * n[1], y: d.y - 420 * n[0] }, { x: d.x + 400 * n[1], y: d.y + 400 * n[0] }]), prog(t, tm - 0.35, tm - 0.1), { larg: 11, cor: COR.verde });
      alfinete(g, B.x, B.y, t, p.w("plano", 0.02), COR.verde, 27);
    });
    N(1.1, (g) => {
      cair(g, tira("PROGRAMAÇÃO\nLINEAR", { tam: 118, papel: "verde", cor: PRETO, sem: 34 }), -30, -500, t, t0 - 0.06, { rot: -0.025, de: [0, -500] });
      cair(g, tira("MELHOR PLANO", { tam: 68, papel: "preto", cor: BRANCO, sem: 35 }), 265, -178, t, p.w("plano", 0.06), { rot: 0.04, de: [500, -200] });
      manuscrito(g, "pista nova", -355, -282, 56, t, t0 + 0.5, { rot: -0.03 }); manuscrito(g, "comida hoje", 90, 362, 48, t, t0 + 0.6, { rot: 0.0 });
    });
  },

  elo(c, t, N) {
    const p = T[7], q = q12(t), tn = p.w("não"), tv = p.w("virou"), tx = p.w("exemplos");
    N(0.95, (g) => por(g, A.papelElo, 0, 0, { alt: 1 }));
    N(1, (g) => {
      cair(g, A.c47, 10, 330, t, p.ini - 0.15, { e: 0.86, rot: 0.02, de: [0, 900], dur: 0.5 }); por(g, fita(11), -440, -30, { rot: -0.6, alt: 0.4 }); por(g, fita(12), 480, -30, { rot: 0.55, alt: 0.4 });
      seta(g, [[-250, -445], [-345, -310], [-260, -150]], prog(q, p.ini + 0.15, p.ini + 0.5), { cor: PRETO, larg: 17 });
      xis(g, -325, -300, 62, t, tn + 0.05);
      seta(g, [[250, -130], [372, -280], [290, -430]], prog(q, tv - 0.1, tv + 0.35), { cor: VERDE, larg: 22 });
    });
    N(1.1, (g) => {
      cair(g, tira("PROGRAMAÇÃO LINEAR", { tam: 104, papel: "verde", cor: PRETO, sem: 37 }), -20, -530, t, p.ini - 0.05, { rot: -0.02, de: [0, -400] });
      cair(g, tira("A PONTE AÉREA", { tam: 84, papel: "branco", sem: 38 }), -150, -15, t, p.w("ponte", -0.1), { rot: -0.03, de: [-700, 0] });
      manuscrito(g, "não comandou", -262, -296, 64, t, p.w("comandou", -0.05), { sai: p.w("um"), cor: VERMELHO, rot: -0.05 });
      manuscrito(g, "um dos primeiros", -110, -325, 62, t, p.w("um", -0.05), { cor: css([50, 120, 0]), rot: -0.04 }); manuscrito(g, "exemplos", -10, -255, 70, t, tx - 0.1, { cor: css([50, 120, 0]), rot: -0.04 });
      cair(g, A.fichaArtigo, 20, 232, t, tv + 0.2, { rot: -0.03, de: [0, 700] });
    });
  },

  licao(c, t, N) {   // 95 mil t por pista e por trimestre; a obra da segunda gasta 2 mil. Tudo na mesma escala.
    const p = T[8], q = q12(t), tm = p.w("menos"), ta = p.w("mais"), base = 320, U = 3.6, h1 = 95 * U, xH = -265, xA = 165;
    N(0.95, (g) => { por(g, A.papelLicao, 0, 0, { alt: 1 }); por(g, A.nuvem2, 330, -330, { e: 0.9 }); por(g, A.nuvem1, -400, -420, { e: 0.8 }); });
    N(1, (g) => { const b = treme(q, 3, 0.4); por(g, A.tempel, b.x, base + 372 + b.y, { e: 1.02, rot: 0.01, alt: 2 }); });
    N(1, (g) => {
      const sobe = (P, x, pe, k) => { if (k <= 0) return; g.save(); g.beginPath(); g.rect(x - 200, pe - P.h * k - 8, 400, P.h * k + 10); g.clip(); por(g, P, x, pe - (P.h * k) / 2 + (P.h * (1 - k)) / 2 * 0, { alt: 1.6 }); g.restore(); };
      sobe(A.barra1, xH, base, ease.outBack(prog(q, p.ini - 0.1, p.ini + 0.4), 1.1));
      sobe(A.barra1, xA, base, ease.outBack(prog(q, ta - 0.2, ta + 0.16), 1.1)); sobe(A.barra2, xA, base - h1 + 2, ease.outBack(prog(q, ta + 0.1, ta + 0.55), 1.1));
      if (q > tm - 0.35 && q < ta + 0.9) { const u = keys(t, [[tm - 0.35, 0], [tm + 0.15, 1, ease.outCubic], [ta - 0.1, 2, ease.inOutCubic], [ta + 0.8, 3, ease.inCubic]]), vx = keys(u, [[0, -900], [1, xH - 10], [2, xA - 10], [3, 950]]), vy = keys(u, [[0, -330], [1, base - h1 - 105], [1.5, base - h1 - 190], [2, base - 150], [3, -620]]); aviao(g, vx, vy, t, { e: 0.3, ex: -1, rot: u < 2 ? 0.02 : -0.22, alt: 4 }); }
      // a fatia de 2 mil t sai de cima da primeira barra e vira o alicerce da segunda
      const k = ease.inOutCubic(prog(q, tm + 0.15, ta - 0.1)), b = treme(q, 4, 0.5); por(g, A.fatia, lerp(xH, xA, k) + b.x, lerp(base - h1 - 4, base - 4, k) - Math.sin(k * Math.PI) * 90 - 26 * prog(q, tm - 0.1, tm + 0.1) * (1 - k), { rot: k * Math.PI, alt: 1 + 3 * Math.sin(k * Math.PI) });
      
    });
    N(1.08, (g) => {
      cair(g, tira("1 pista", { fonte: MAQ, tam: 50, sem: 46 }), xH, base + 22, t, p.ini + 0.1, { de: [0, 300] }); cair(g, tira("2 pistas", { fonte: MAQ, tam: 50, sem: 47 }), xA, base + 22, t, ta + 0.1, { de: [0, 300] });
      cair(g, tira("−2 MIL t", { tam: 118, papel: "vermelho", cor: BRANCO, sem: 41 }), xH + 10, -120, t, tm + 0.2, { rot: -0.04, de: [-600, 0] });
      cair(g, tira("ATÉ +95 MIL t", { tam: 100, papel: "verde", cor: PRETO, sem: 42 }), xA - 30, -425, t, ta + 0.25, { rot: 0.03, de: [700, 0] });
      cair(g, tira("a cada 3 meses", { fonte: MAQ, tam: 50, sem: 43 }), xA, -275, t, p.w("amanhã", -0.1), { rot: -0.015, de: [700, 0] });
      cair(g, tira("carga entregue, modelo de 1951", { fonte: MAQ, tam: 42, papel: "preto", cor: BRANCO, sem: 44 }), 20, -560, t, p.ini + 0.1, { rot: -0.012, de: [0, -300] });
    });
  },
};
const ORDEM = ["mapa", "fila", "tunner", "ritmo", "dilema", "conta", "grafico", "elo", "licao", "gancho"];
const ALCANCE = { gancho: [760, 1250], mapa: [1150, 1050], fila: [820, 1250], tunner: [760, 1900], ritmo: [700, 1100], dilema: [700, 1100], conta: [700, 1000], grafico: [750, 1400], elo: [700, 1100], licao: [700, 1100] };

function mundo(ctx, t) {
  const cam = CAM.em(t), tr = 1 / cam.z ** 0.3; cam.cx += noise1(t * 0.9, 1) * 5 * tr; cam.cy += noise1(t * 0.8, 2) * 6 * tr; cam.giro += noise1(t * 0.6, 3) * 0.004; CAM.zAgora = cam.z; camAtual = cam; voou = false;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
  no(ctx, cam, [0, 0], 1, (g) => { const m = 1300 / cam.z; g.fillStyle = css(COR.kraft); g.fillRect(cam.cx - m, cam.cy - m, m * 2, m * 2); g.globalAlpha = clamp((cam.z - 0.2) / 0.4); if (g.globalAlpha) { g.fillStyle = A.mesa; g.fillRect(cam.cx - m, cam.cy - m, m * 2, m * 2); } });
  // o barbante que liga um assunto ao outro, por baixo dos papéis
  no(ctx, cam, [0, 0], 1, (g) => A.fios.forEach(([tr2, t0]) => { if (t > t0) barbante(g, tr2, ease.inOutCubic(prog(t, t0, t0 + 0.8)), { larg: 11 / Math.min(1, cam.z * 2.2) }); }));
  const mx = 560 / cam.z + 60, my = 980 / cam.z + 60;
  for (const n of ORDEM) { const l = LUGAR[n], [ax, ay] = ALCANCE[n]; if (Math.abs(l[0] - cam.cx) > ax + mx || l[1] + (n === "tunner" ? 2300 : ay) < cam.cy - my || l[1] - Math.min(ay, 1250) > cam.cy + my) continue; CENAS[n](ctx, t, (p, fn) => no(ctx, cam, l, p, fn)); }
  if (!voou) passageiro(ctx, cam, t);
}

// o avião da abertura acompanha a câmera até o mapa e sai de quadro quando ela pousa
let camAtual, voou = false;   // enquanto a abertura está no quadro, ela mesma desenha o avião, atrás das tiras; depois ele fica por cima de tudo
function passageiro(ctx, cam, t) {
  const f = T[0].fim, a = f - 0.3, b = f + 0.8; if (t < a || t > b) return; const u = prog(t, a, b);
  no(ctx, cam, [cam.cx, cam.cy], 1.25, (g) => aviao(g, -101 + 60 * Math.sin(u * 3) - 1150 * ease.inCubic(clamp((u - 0.35) / 0.65)), -240 - 40 * Math.sin(u * Math.PI) - 260 * ease.inQuad(clamp((u - 0.35) / 0.65)), t, { e: 0.72, rot: -0.02 + 0.1 * Math.sin(u * Math.PI) + Math.sin(a * 2.1) * 0.012 * (1 - u), alt: 4 }));
}

export async function preparar({ comp, base, imagem }) {
  await Promise.all([carregarFonte(ANTON, `${base}anton.woff2`), carregarFonte(MAQ, `${base}courier-prime.woff2`, { weight: "700" }), carregarFonte(MAO, `${base}caveat-brush.woff2`)]);
  Object.entries({ creme: 17, branco: 10, preto: 15, vermelho: 20, verde: 20, kraft: 20, noite: 15, grafico: 12 }).forEach(([k, f], i) => { TILE[k] = texturaPapel(COR[k], f, i * 31 + 5); });
  cacheDePecas.clear();
  const nomes = ["c54", "r5d", "crowd", "coal", "tunner", "dantzig", "grader", "grader-foto", "flour", "c47", "tempel", "plank", "plank2", "carry", "mapa"], im = {};
  await Promise.all(nomes.map(async (n) => { im[n] = await imagem(`${n}.webp`); if (!im[n]) throw new Error(`não achei ${n}.webp`); }));
  for (const n of ["c54", "crowd", "coal", "tunner", "dantzig", "grader"]) A[n] = peca(impressa(im[n]));
  const FT = (n, w, h, sem, o = {}) => { const im2 = impressa(im[n], o.impressa), [cx, cy, cw, ch] = o.corte ?? [0, 0, im2.width, im2.height]; return rasgado(w, h, sem, { lados: o.lados ?? "tblr", amp: o.amp ?? 10, franja: o.franja ?? 8, desenho: (g) => { const e = Math.max(w / cw, h / ch); g.drawImage(im2, cx, cy, cw, ch, (w - cw * e) / 2, (h - ch * e) / 2, cw * e, ch * e); } }); };
  { const p = impressa(im.r5d, { cel: 6 }), [c, g] = lona(1564, 609); g.drawImage(p, 0, 90, 1564, (1564 / p.width) * p.height); A.r5dG = peca(c); }
  A.tempel = FT("tempel", 1240, 800, 5); A.tempelG = FT("tempel", 900, 600, 6); A.flour = FT("flour", 1100, 760, 7, { corte: [0, 100, 1200, 830] }); A.graderF = FT("grader-foto", 1200, 835, 8, { lados: "tr" }); A.c47 = FT("c47", 1300, 900, 9);
  A.plank = peca(impressa(im.plank, { colorida: true })); A.plank2 = peca(impressa(im.plank2, { colorida: true })); A.carry = peca(impressa(im.carry, { colorida: true }));

  // mesa
  { const [c, g] = lona(1024, 1024); g.fillStyle = g.createPattern(TILE.kraft, "repeat"); g.fillRect(0, 0, 1024, 1024); g.strokeStyle = "rgba(90,60,25,.10)"; g.lineWidth = 2; for (let i = 0; i < 1024; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 1024); g.moveTo(0, i); g.lineTo(1024, i); g.stroke(); } A.mesa = g.createPattern(c, "repeat"); }

  // gancho
  A.sol = guardar("sol", () => { const [c, g] = lona(960, 960); g.beginPath(); for (let i = 0; i <= 70; i++) { const a = (i / 70) * TAU, r = 452 + (hash(i % 70, 4) - 0.5) * 9; g.lineTo(480 + Math.cos(a) * r, 480 + Math.sin(a) * r); } g.closePath(); g.fillStyle = g.createPattern(TILE.vermelho, "repeat"); g.fill(); g.clip(); reticula(g, 0, 0, 960, 960, "rgba(120,12,10,.75)", (x, y) => clamp(y * 1.25 - 0.35), 17); return peca(c); });
  const nuvem = (w, h, sem, escura) => {   // cúmulo recortado: bolas sobre uma base quase reta
    const r = mulberry32(sem), n = 8, bolas = Array.from({ length: n }, (_, i) => { const u = (i + 0.5) / n, R = h * (0.16 + 0.24 * Math.sin(u * Math.PI) * (0.65 + r() * 0.5)); return [w * (0.12 + 0.76 * u), h * 0.74 - R * 0.55 - Math.sin(u * Math.PI) * h * 0.12, R]; });
    const forma = (g, f) => { g.beginPath(); for (const [x, y, R] of bolas) { g.moveTo(x + R - f, y); g.arc(x, y, R - f, 0, TAU); } g.roundRect(w * 0.05 + f, h * 0.6, w * 0.9 - 2 * f, h * 0.2 - f, h * 0.09); g.fill(); };
    const [c, g] = lona(w, h), [m, k] = lona(w, h); g.fillStyle = "rgb(250,247,240)"; forma(g, 0); forma(k, 9); k.globalCompositeOperation = "source-in"; k.fillStyle = k.createPattern(TILE[escura ? "noite" : "branco"], "repeat"); k.fillRect(0, 0, w, h); k.globalCompositeOperation = "source-atop"; reticula(k, 0, 0, w, h, escura ? "rgba(236,228,208,.55)" : "rgba(40,36,32,.5)", (x, y) => (escura ? clamp(0.7 - y * 0.95) : clamp(y * 1.5 - 0.6)), 15); g.drawImage(m, 0, 0); return peca(c);
  };
  A.nuvem1 = nuvem(760, 330, 3); A.nuvem2 = nuvem(680, 300, 8); A.nuvemE = nuvem(820, 380, 5, true); A.nuvemE2 = nuvem(760, 340, 11, true);

  // mapa
  const escM = 1.25, Mx = (x) => (x - 1180) * escM, My = (y) => (y - 700) * escM;
  A.folhaMapa = rasgado(2360, 1960, 21, { papel: "creme", amp: 12, desenho: (g, w, h) => { g.save(); g.translate(w / 2, h / 2); g.beginPath(); g.rect(Mx(0), My(0), im.mapa.width * escM, im.mapa.height * escM); g.rect(Mx(500), My(60), 880 * escM, 112 * escM); g.clip("evenodd"); g.drawImage(im.mapa, Mx(0), My(0), im.mapa.width * escM, im.mapa.height * escM); g.restore(); for (const [a, b, c2, d] of [[w / 3, 0, w / 3, h], [(2 * w) / 3, 0, (2 * w) / 3, h], [0, h / 2, w, h / 2]]) { const v = a === c2, gr = v ? g.createLinearGradient(a - 30, 0, a + 30, 0) : g.createLinearGradient(0, b - 30, 0, b + 30); gr.addColorStop(0, "rgba(90,60,20,0)"); gr.addColorStop(0.48, "rgba(90,60,20,.16)"); gr.addColorStop(0.52, "rgba(255,255,255,.35)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; v ? g.fillRect(a - 30, 0, 60, h) : g.fillRect(0, b - 30, w, 60); } } });
  A.zona = guardar("zona", () => { const B = [[618, 170], [560, 420], [572, 540], [655, 690], [745, 795], [865, 885], [915, 960], [1260, 975], [1860, 965], [1880, 560], [1860, 150], [1250, 160]], x0 = 550, y0 = 140, [c, g] = lona(1340 * escM, 850 * escM), P = (x, y) => [(x - x0) * escM, (y - y0) * escM], r = mulberry32(4); g.beginPath(); B.forEach(([x, y], i) => { const [ax, ay] = P(x, y), [bx, by] = P(...B[(i + 1) % B.length]); for (let k = 0; k < 12; k++) g.lineTo(lerp(ax, bx, k / 12) + (r() - 0.5) * 9, lerp(ay, by, k / 12) + (r() - 0.5) * 9); }); g.closePath(); const [bx, by] = P(1480, 560); for (let i = 0; i <= 40; i++) { const a = (-i / 40) * TAU; g[i ? "lineTo" : "moveTo"](bx + Math.cos(a) * 128 + (hash(i % 40) - 0.5) * 9, by + Math.sin(a) * 118 + (hash(i % 40, 2) - 0.5) * 9); } g.closePath(); g.fillStyle = "rgba(214,62,50,.80)"; g.fill("evenodd"); g.clip("evenodd"); reticula(g, 0, 0, c.width, c.height, "rgba(170,20,16,.8)", (x) => clamp(x * 0.5 + 0.12), 16); return peca(c); });
  const meia = (sem, lado, desenho) => rasgado(462, 92, sem, { papel: "branco", lados: lado, amp: 9, desenho });
  const asfalto = (g, w, h) => { g.fillStyle = "rgb(52,49,47)"; g.fillRect(0, 10, w, h - 20); g.fillStyle = "rgb(240,232,212)"; for (let x = 12; x < w; x += 74) g.fillRect(x, h / 2 - 4, 44, 8); };
  const trilhos = (g, w, h) => { g.fillStyle = "rgb(92,70,50)"; for (let x = 8; x < w; x += 34) g.fillRect(x, 10, 15, h - 20); g.fillStyle = PRETO; g.fillRect(0, 24, w, 8); g.fillRect(0, h - 32, w, 8); };
  A.estrada = [meia(51, "r", asfalto), meia(52, "l", asfalto)]; A.trilho = [meia(53, "r", trilhos), meia(54, "l", trilhos)];

  A.fechado = rasgado(390, 130, 55, { papel: "branco", lados: "lr", amp: 5, franja: 2, desenho: (g, w, h) => { g.strokeStyle = g.fillStyle = VERMELHO; g.lineWidth = 8; g.strokeRect(20, 14, w - 40, h - 28); g.font = `400 84px ${ANTON}`; g.letterSpacing = "3px"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("FECHADO", w / 2, h / 2 + 5); } });

  // fila, regra, ritmo
  A.noite = rasgado(1640, 2500, 31, { papel: "noite", amp: 16, franja: 12, desenho: (g, w, h) => { g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(0, 0, w, h); reticula(g, 0, h * 0.45, w, h * 0.55, "rgba(200,192,172,.30)", (x, y) => clamp(y * 0.95 - 0.1), 18); } }); A.voltas = [];
  const fundo = (sem, papel = "creme", d = null) => rasgado(1360, 2120, sem, { papel, amp: 14, franja: 10, desenho: d });
  A.papelTunner = rasgado(1400, 1560, 61, { papel: "creme", amp: 14, franja: 10 }); A.folhaRegra = rasgado(1380, 1500, 62, { papel: "branco", amp: 14, franja: 10, desenho: (g, w, h) => reticula(g, 0, h * 0.55, w, h * 0.45, "rgba(40,36,32,.28)", (x, y) => clamp(y - 0.15) * 0.9, 18) });
  A.papelRitmo = fundo(63, "creme"); A.papelDilema = fundo(64, "noite"); A.papelElo = fundo(65, "kraft", (g) => { g.globalAlpha = 0.32; g.drawImage(im.mapa, -900, 60, 1860 * 1.6, 1360 * 1.6); g.globalAlpha = 1; }); A.papelLicao = fundo(66, "creme");
  const corteX = 790, corteY = 905; A.corte = rasgado(1090, 310, 71, { papel: "branco", lados: "tblr", amp: 7, desenho: (g, w) => g.drawImage(im.mapa, corteX - 40, corteY, 1060, 260, 8, 18, w - 16, ((w - 16) / 1060) * 260) });
  { const e = 1074 / 1060, x = -545 + 8 + (1293 - corteX + 40) * e, y = -520 - 155 + 18 + (965 - corteY) * e; A.circulo3 = circular(x, y, 66, 46, 5); }
  A.linhaRitmo = trilha([[640, 130], [250, 215], [-150, 300], [-640, 345]]);
  { const p = 21.6, col = 42, lin = 34, [c, g] = lona(col * p, lin * p); g.fillStyle = PRETO; for (let i = 0; i < 1398; i++) { g.save(); g.translate(((i % col) + 0.5) * p, (Math.floor(i / col) + 0.5) * p); g.rotate((hash(i) - 0.5) * 0.16); g.scale(0.93, 0.93); g.fillRect(-1.7, -9, 3.4, 18); g.beginPath(); g.moveTo(-9.5, 0.5); g.lineTo(0, -3.8); g.lineTo(9.5, 0.5); g.lineTo(9.5, 2.4); g.lineTo(-9.5, 2.4); g.fill(); g.fillRect(-4.4, 6.4, 8.8, 2.4); g.restore(); } A.mural = { c, w: col * p, p, col }; }
  A.folhaRecorde = rasgado(1010, 1330, 72, { papel: "branco", amp: 9 });

  // dilema e conta
  const maquina = (g, s, x, y, tam, cor = PRETO) => { g.font = `700 ${tam}px ${MAQ}`; g.fillStyle = cor; g.textAlign = "left"; g.textBaseline = "alphabetic"; g.fillText(s, x, y); };
  A.ficha = rasgado(650, 310, 81, { papel: "branco", lados: "t", amp: 6, desenho: (g, w) => { maquina(g, "NESTE VOO VAI:", 42, 74, 50, VERMELHO); g.fillStyle = PRETO; g.fillRect(42, 94, w - 84, 4); g.lineWidth = 5; g.strokeStyle = PRETO; for (const [i, s] of ["comida", "material de obra"].entries()) { g.strokeRect(88, 148 + i * 68, 40, 40); maquina(g, s, 156, 184 + i * 68, 46); } } });
  A.quadriculado = rasgado(1400, 3640, 82, { papel: "grafico", amp: 14, franja: 10, desenho: (g, w, h) => { for (let i = 0; i < Math.max(w, h); i += 30) { g.strokeStyle = i % 150 ? "rgba(60,110,40,.16)" : "rgba(60,110,40,.34)"; g.lineWidth = i % 150 ? 1.5 : 2.5; g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } } });
  A.discoVerde = guardar("disco", () => { const [c, g] = lona(760, 760); g.beginPath(); for (let i = 0; i <= 60; i++) { const a = (i / 60) * TAU, r = 356 + (hash(i % 60, 9) - 0.5) * 9; g.lineTo(380 + Math.cos(a) * r, 380 + Math.sin(a) * r); } g.closePath(); g.fillStyle = g.createPattern(TILE.verde, "repeat"); g.fill(); g.clip(); reticula(g, 0, 0, 760, 760, "rgba(30,80,0,.6)", (x, y) => clamp(y * 1.1 - 0.3), 16); return peca(c); });
  A.cartaoWood = rasgado(430, 300, 83, { papel: "kraft", lados: "b", amp: 5, desenho: (g, w) => { g.font = `400 84px ${ANTON}`; g.fillStyle = PRETO; g.fillText("MARSHALL", 34, 106); g.fillText("WOOD", 34, 202); maquina(g, "Força Aérea", 34, 262, 44, VERMELHO); } });
  A.equacao = rasgado(960, 400, 84, { papel: "branco", lados: "tb", amp: 8, desenho: (g) => { maquina(g, "o que chega a Berlim =", 44, 76, 50); g.font = `400 120px ${ANTON}`; g.fillStyle = css([50, 120, 0]); g.fillText("95 × VOOS", 44, 214); g.fillStyle = VERMELHO; g.fillText("− 2 × PISTAS", 44, 350); maquina(g, "mil t por", 590, 160, 42, "rgb(80,70,60)"); maquina(g, "10 mil voos", 590, 206, 42, "rgb(80,70,60)"); maquina(g, "mil t", 690, 300, 42, "rgb(80,70,60)"); maquina(g, "de obra", 690, 346, 42, "rgb(80,70,60)"); } });
  A.regiao = guardar("regiao", () => { const [c, g] = lona(690, 560), P = [[4, 556], [676, 556], [534, 196], [260, 12], [4, 12]]; g.beginPath(); P.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.fillStyle = "rgb(214,226,190)"; g.fill(); g.clip(); reticula(g, 0, 0, 690, 560, css(COR.verde, 0.8), (x, y) => 0.25 + 0.5 * clamp((x + 1 - y) / 2), 17); return peca(c); });
  const lim = (s, w, sem) => rasgado(w, 66, sem, { papel: "vermelho", lados: "lr", amp: 5, franja: 3, desenho: (g) => { g.font = `700 44px ${MAQ}`; g.fillStyle = BRANCO; g.textAlign = "center"; g.fillText(s, w / 2, 48); } });
  A.lim1 = lim("AVIÕES", 330, 91); A.lim2 = lim("TRIPULAÇÕES", 356, 92); A.lim3 = lim("DINHEIRO", 256, 93);
  A.fichaArtigo = rasgado(800, 350, 94, { papel: "branco", lados: "r", amp: 5, desenho: (g, w) => { for (let y = 104; y < 350; y += 58) { g.fillStyle = "rgba(40,90,140,.25)"; g.fillRect(0, y + 12, w, 2); } g.fillStyle = VERMELHO; g.fillRect(0, 84, w, 3); maquina(g, "Econometrica, 1949", 36, 66, 52, VERMELHO); maquina(g, "Wood e Dantzig", 36, 152, 48); g.font = `400 62px ${MAO}`; g.fillStyle = PRETO; g.fillText("“Programming of", 36, 222); g.fillText("Interdependent Activities”", 36, 288); } });
  { const fl = impressa(im.flour), barra = (sem, papel, sx, fundo) => rasgado(270, 95 * 3.6, sem, { papel, lados: "lr", amp: 5, franja: 4, desenho: (g, w, h) => { g.drawImage(fl, sx, 400, 420, 532, 0, 0, w, h); if (fundo) { g.globalCompositeOperation = "multiply"; g.fillStyle = fundo; g.fillRect(0, 0, w, h); } } }); A.barra1 = barra(95, "branco", 20); A.barra2 = barra(97, "branco", 740, "rgba(150,205,95,.85)"); }
  A.fatia = (() => { const [c, g] = lona(270, 8); g.fillStyle = VERMELHO; g.fillRect(0, 0, 270, 2 * 3.6); return peca(c); })();
  montarTempos(comp); CAM = montarCamera(comp);
  const F = (a, b, dx = 0, dy = 0) => trilha([[a[0], a[1]], [(a[0] + b[0]) / 2 + dx, (a[1] + b[1]) / 2 + dy], [b[0], b[1]]]), L = LUGAR, R = [L.tunner[0], L.tunner[1] + REGRA];
  A.fios = [[F(L.gancho, L.mapa, 60), T[0].fim - 0.5], [F([L.mapa[0] + 375, L.mapa[1] - 175], L.fila, -60, 90), T[1].fim - 0.45], [F(L.fila, L.tunner, 0, 90), T[2].fim - 0.5], [F(R, L.ritmo, 50), T[3].fim - 0.5], [F(L.ritmo, L.dilema, -60), T[4].fim - 0.5], [F(L.dilema, L.conta, 0, 80), T[5].fim - 0.5], [F(L.grafico, L.elo, 50), T[6].fim - 0.5], [F(L.elo, L.licao, 0, 80), T[7].fim - 0.5], [F(L.licao, L.gancho, 100, -100), T[8].f(2) - 0.1]];
  [A.sub, subCtx] = lona(1080, 1920);
  A.vinheta = (() => { const [c, g] = lona(1080, 1920), v = g.createRadialGradient(470, 820, 520, 540, 960, 1240); v.addColorStop(0, "rgba(255,246,225,0)"); v.addColorStop(1, "rgba(52,34,14,.50)"); g.fillStyle = v; g.fillRect(0, 0, 1080, 1920); return c; })();
}

export function desenhar(ctx, { t, kit, legenda }) {
  // desfoque de movimento: nas viradas de câmera, várias tomadas do mesmo quadro
  const a = CAM.em(t), b = CAM.em(t + 1 / 60), v = Math.hypot((b.cx - a.cx) * a.z, (b.cy - a.cy) * a.z) + Math.abs(Math.log(b.z / a.z)) * 700, n = clamp(Math.ceil(v / 13), 1, 9);
  if (n === 1) mundo(ctx, t);
  else for (let i = 0; i < n; i++) { subCtx.save(); mundo(subCtx, t + (i / n) / 60); subCtx.restore(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1 / (i + 1); ctx.drawImage(A.sub, 0, 0); ctx.globalAlpha = 1; }
  if (n > 1) {   // preenche o espaço entre as tomadas, na direção do movimento
    let dx = (-(b.cx - a.cx) * a.z) / n, dy = (-(b.cy - a.cy) * a.z) / n; subCtx.setTransform(1, 0, 0, 1, 0, 0); subCtx.globalAlpha = 1; subCtx.globalCompositeOperation = "source-over";
    for (let i = 0; i < 3; i++) { dx /= 2; dy /= 2; if (Math.hypot(dx, dy) < 0.7) break; subCtx.drawImage(ctx.canvas, 0, 0); ctx.globalAlpha = 0.5; ctx.drawImage(A.sub, dx, dy); ctx.globalAlpha = 1; }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "multiply"; ctx.drawImage(A.vinheta, 0, 0);
  ctx.globalCompositeOperation = "overlay"; ctx.globalAlpha = 0.11; const pose = Math.floor(t * 12), gx = Math.floor(hash(pose) * 256), gy = Math.floor(hash(pose, 2) * 256); for (let x = -gx; x < 1080; x += 256) for (let y = -gy; y < 1920; y += 256) ctx.drawImage(kit.grao, x, y);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
  if (kit.imagens.logo) { ctx.save(); ctx.translate(112, 186); ctx.rotate(-0.04); ctx.shadowColor = "rgba(30,20,10,.45)"; ctx.shadowBlur = 8; ctx.shadowOffsetY = 5; ctx.fillStyle = BRANCO; ctx.fillRect(-50, -50, 100, 100); ctx.shadowColor = "transparent"; ctx.drawImage(kit.imagens.logo, -44, -44, 88, 88); ctx.restore(); }
  desenharLegenda(ctx, legenda, t, { x: 520, y: 1425, tam: 60, fonte: MAQ, peso: 700, estilo: tirinhaDaLegenda });
}

const FORTES = new Set(["carvao", "avioes", "milhoes", "dois", "fecham", "fila", "empilharam", "volta", "base", "tres", "recorde", "dilema", "pista", "comida", "programacao", "linear", "limites", "exemplos", "nao", "menos", "mais", "planejar"]);
function tirinhaDaLegenda(ctx, texto, w, k) {
  const P = guardar(`l|${texto}`, () => rasgado(w + 76, 108, texto.length * 7 + 3, { papel: "branco", lados: "lr", amp: 5, franja: 3 })), gi = (hash(texto.length, texto.charCodeAt(0)) - 0.5) * 0.03;
  ctx.rotate(gi); const z = CAM.zAgora; CAM.zAgora = 1; por(ctx, P, 0, 0, { e: 0.94 + 0.06 * k, alt: 1.4 }); CAM.zAgora = z;
  ctx.textAlign = "left"; let x = -w / 2; for (const pal of texto.split(" ")) { ctx.fillStyle = FORTES.has(simples(pal)) ? VERMELHO : PRETO; ctx.fillText(pal, x, 4); x += ctx.measureText(pal + " ").width; }
}
