// Laranjas de Kepler: quadros 3D do Blender (laranjas.py → quadros/<trecho>/) com texto, selos e legenda por cima.
// Cada plano toca um trecho. As "chaves" do reel.json casam palavras da fala com quadros do trecho (marcos.json);
// entre elas o trecho estica ou comprime sem degrau de velocidade, então a voz real não pede novo render.
// Fonte: Bricolage Grotesque (Mathieu Triay), SIL Open Font License 1.1 — github.com/ateliertriay/bricolage
import { clamp, lerp, ease, prog, springStep, pulse } from "../../design-system/motion/util.mjs";
import { marca, carregarFonte } from "../../design-system/motion/livre/ajuda.mjs";

const VERDE = "#51AA04", MARINHO = "#0E2841", CREME = "#FFF3DC", LARANJA = "#FF7A12", LIMA = "#A6F04A";
const F = "Bricolage, Poppins, sans-serif";
let marcos, pistas, base;
const imgs = new Map();

export async function preparar(o) {
  base = o.base;
  const json = (n) => fetch(base + n).then((r) => r.json());
  [marcos, pistas] = await Promise.all([json("marcos.json"), json("pistas.json")]);
  await carregarFonte("Bricolage", base + "bricolage.woff2", { weight: "200 800", stretch: "75% 100%" });
}

// ---------- quadro certo na hora certa ----------
// Interpolação monótona (PCHIP) pelos pares [segundo, quadro]: passa pelas chaves sem tranco nem marcha a ré.
function curva(ps) {
  const n = ps.length, h = [], d = [], m = [];
  for (let i = 0; i < n - 1; i++) { h[i] = Math.max(1e-3, ps[i + 1][0] - ps[i][0]); d[i] = (ps[i + 1][1] - ps[i][1]) / h[i]; }
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (3 * (h[i - 1] + h[i])) / ((2 * h[i] + h[i - 1]) / d[i - 1] + (h[i] + 2 * h[i - 1]) / d[i]);
  return (t) => {
    if (t <= ps[0][0]) return ps[0][1];
    if (t >= ps[n - 1][0]) return ps[n - 1][1];
    let i = 0; while (t > ps[i + 1][0]) i++;
    const s = (t - ps[i][0]) / h[i], s2 = s * s, s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * ps[i][1] + (s3 - 2 * s2 + s) * h[i] * m[i] + (-2 * s3 + 3 * s2) * ps[i + 1][1] + (s3 - s2) * h[i] * m[i + 1];
  };
}
const curvas = new Map();
function quadroDe(cena) {
  if (!curvas.has(cena)) {
    const M = marcos[cena.trecho], dur = cena.fim - cena.inicio;
    const ps = [[0, M.inicio ?? 1], ...(cena.chaves ?? []).map((c) => [c.t, M[c.marco]]), [dur, M.quadros]].sort((a, b) => a[0] - b[0]);
    curvas.set(cena, { f: curva(ps.filter((p, i) => !i || p[0] - ps[i - 1][0] > 0.02)), M });
  }
  return curvas.get(cena);
}
// instante (s, no plano) em que o trecho passa por um quadro
function quando(cena, q) { const { f } = quadroDe(cena); let a = 0, b = cena.fim - cena.inicio; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (f(m) < q) a = m; else b = m; } return (a + b) / 2; }

const tentar = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
async function carregar(trecho, n) {
  const k = `${trecho}/${n}`;
  if (!imgs.has(k)) {
    imgs.set(k, tentar(`${base}quadros/${trecho}/${String(n).padStart(4, "0")}.jpg`));
    if (imgs.size > 90) imgs.delete(imgs.keys().next().value);
  }
  return imgs.get(k);
}

// ---------- tipografia ----------
const fonte = (tam, peso = 800, larg = 100) => `${peso} ${larg === 75 ? "condensed " : ""}${tam}px ${F}`;
function texto(ctx, s, x, y, tam, { cor = CREME, peso = 800, alinha = "center", larg = 100, sombra = 0.55, esp = "-0.02em", maxW = 860 } = {}) {
  ctx.save(); ctx.font = fonte(tam, peso, larg); ctx.letterSpacing = esp; ctx.textAlign = alinha; ctx.textBaseline = "middle";
  const w = ctx.measureText(s).width; if (w > maxW) { ctx.translate(x, y); ctx.scale(maxW / w, maxW / w); ctx.translate(-x, -y); }
  if (sombra) { ctx.shadowColor = `rgba(4,14,28,${sombra})`; ctx.shadowBlur = tam * 0.22; ctx.shadowOffsetY = tam * 0.05; }
  ctx.fillStyle = cor; ctx.fillText(s, x, y); ctx.restore();
}
// palavra que sobe de trás de uma linha, letra por letra
function sobe(ctx, s, x, y, tam, lt, t0, o = {}) {
  ctx.save(); ctx.font = fonte(tam, o.peso ?? 800); ctx.letterSpacing = "-0.02em";
  const W = ctx.measureText(s).width, k = Math.min(1, (o.maxW ?? 800) / W); ctx.translate(x, y); ctx.scale(k, k);
  ctx.beginPath(); ctx.rect(-W, -tam * 0.72, 2 * W, tam * 1.36); ctx.clip();
  ctx.textAlign = "left"; ctx.textBaseline = "middle";
  for (const sombra of [true, false]) { let cx = -W / 2; [...s].forEach((ch, i) => {   // sombras antes: a de uma letra não suja a vizinha
    const w = ctx.measureText(s.slice(0, i + 1)).width - ctx.measureText(s.slice(0, i)).width;
    const p = springStep(lt - t0 - i * 0.022, 2.6, 0.62), fora = o.sai != null ? prog(lt, o.sai + i * 0.012, o.sai + 0.22 + i * 0.012, ease.inCubic) : 0;
    ctx.fillStyle = o.cor ?? CREME; ctx.shadowColor = sombra ? "rgba(4,14,28,.55)" : "transparent"; ctx.shadowBlur = tam * 0.2;
    ctx.fillText(ch, cx, tam * (1.35 * (1 - p) - 1.35 * fora)); cx += w;
  }); }
  ctx.restore();
}
function curvo(ctx, s, raio, centro, tam, embaixo = false) {
  ctx.save(); ctx.font = fonte(tam, 700); ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const ls = [...s].map((c) => ctx.measureText(c).width + tam * 0.07), tot = ls.reduce((a, b) => a + b, 0); let a = -tot / 2;
  [...s].forEach((c, i) => {
    const m = (a + ls[i] / 2) / raio; a += ls[i]; ctx.save();
    if (embaixo) { ctx.rotate(centro - m); ctx.translate(0, raio); } else { ctx.rotate(centro + m); ctx.translate(0, -raio); }
    ctx.fillText(c, 0, 0); ctx.restore();
  });
  ctx.restore();
}
// Selo de fruta: cai na tela, cola com peso e (se pedido) descola.
function selo(ctx, { x, y, r = 235, giro = -0.12, cor = MARINHO, cima = "", baixo = "", meio, tam = 190, lt, t0, sai = null }) {
  const u = lt - t0; if (u < 0) return;
  const cola = prog(u, 0, 0.17, ease.inCubic), bate = springStep(u - 0.17, 3.2, 0.34), fora = sai == null ? 0 : prog(lt, sai, sai + 0.26, ease.inCubic);
  if (fora >= 1) return;
  const esc = u < 0.17 ? lerp(1.9, 0.94, cola) : lerp(0.94, 1, bate), alt = (1 - cola) * 70 + fora * 80;
  ctx.save(); ctx.globalAlpha = clamp(u / 0.06) * (1 - fora * fora);
  ctx.translate(x, y - fora * 120); ctx.rotate(giro + (1 - cola) * 0.35 + 0.06 * (1 - bate) * (u > 0.17 ? 1 : 0) - fora * 0.5); ctx.scale(esc * (1 + fora * 0.3), esc * (1 + fora * 0.3));
  ctx.shadowColor = "rgba(3,10,22,.5)"; ctx.shadowBlur = 26 + alt; ctx.shadowOffsetY = 10 + alt;
  const oval = (k) => { ctx.beginPath(); ctx.ellipse(0, 0, r * k, r * 0.94 * k, 0, 0, Math.PI * 2); };
  ctx.fillStyle = CREME; oval(1); ctx.fill(); ctx.shadowColor = "transparent";
  const g = ctx.createRadialGradient(-r * 0.4, -r * 0.5, r * 0.1, 0, 0, r * 1.2); g.addColorStop(0, cor === MARINHO ? "#1B4470" : "#63C40C"); g.addColorStop(1, cor); ctx.fillStyle = g; oval(0.935); ctx.fill();
  ctx.strokeStyle = CREME; ctx.lineWidth = 4; oval(0.63); if (cima || baixo) ctx.stroke();
  ctx.fillStyle = CREME; if (cima) curvo(ctx, cima, r * 0.775, 0, 41); if (baixo) curvo(ctx, baixo, r * 0.775, 0, 41, true);
  texto(ctx, meio, 0, 6, tam, { sombra: 0, maxW: r * (cima || baixo ? 1.13 : 1.6), esp: "-0.05em" });
  // brilho do plástico correndo na batida
  ctx.save(); oval(0.935); ctx.clip(); const bx = lerp(-2.4, 2.4, prog(u, 0.2, 0.85, ease.inOutQuad)) * r; const b = ctx.createLinearGradient(bx - 90, 0, bx + 90, 60); b.addColorStop(0, "rgba(255,255,255,0)"); b.addColorStop(0.5, "rgba(255,255,255,.38)"); b.addColorStop(1, "rgba(255,255,255,0)"); ctx.fillStyle = b; ctx.fillRect(-r, -r, 2 * r, 2 * r); ctx.restore();
  ctx.restore();
}
// etiqueta presa a um ponto da imagem 3D
function etiqueta(ctx, s, px, py, dx, dy, lt, t0, sai, { cor = LIMA, tinta = MARINHO, tam = 62 } = {}) {
  const k = springStep(lt - t0, 2.8, 0.5) * (1 - prog(lt, sai, sai + 0.2, ease.inCubic)); if (k <= 0.001) return;
  ctx.save(); ctx.strokeStyle = cor; ctx.lineWidth = 6; ctx.lineCap = "round"; ctx.shadowColor = "rgba(3,10,22,.5)"; ctx.shadowBlur = 18;
  ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + dx * k, py + dy * k); ctx.stroke();
  ctx.translate(px + dx * k, py + dy * k); ctx.scale(k, k); ctx.font = fonte(tam); ctx.letterSpacing = "-0.01em"; const w = ctx.measureText(s).width;
  ctx.fillStyle = cor; ctx.beginPath(); ctx.roundRect(-w / 2 - 30, -tam * 0.74, w + 60, tam * 1.48, 22); ctx.fill(); ctx.shadowColor = "transparent";
  ctx.fillStyle = tinta; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(s, 0, 3); ctx.restore();
}
function escurece(ctx, W, y0, y1, a) { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, `rgba(6,20,38,${a})`); g.addColorStop(1, "rgba(6,20,38,0)"); ctx.fillStyle = g; ctx.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0)); }

// ---------- o que cada plano escreve ----------
const PLANOS = {
  pilha(ctx, c, lt) {
    const a = c.ano, t0 = a.t, t1 = a.ate, k = prog(lt, t0 + 0.2, t1, ease.inOutCubic), fora = c.chaves.at(-1).t + 0.25;
    const g0 = c.chaves[1].t - 0.75; sobe(ctx, "A pilha", 540, 372, 170, lt, g0, { sai: t0 - 0.3 }); sobe(ctx, "perfeita", 540, 566, 220, lt, g0 + 0.14, { sai: t0 - 0.28, cor: LIMA });
    if (lt < t0) return;
    const ano = Math.round(lerp(1611, 1998, k));
    sobe(ctx, k < 0.02 || lt > t1 ? String(ano) : "", 540, 415, 330, lt, lt > t1 ? t1 - 9 : t0, { sai: fora });
    if (k >= 0.02 && lt <= t1) { const v = Math.abs(Math.sin(k * Math.PI)); for (let i = 3; i >= 0; i--) { ctx.save(); ctx.globalAlpha = i ? 0.16 * v : 1; texto(ctx, String(ano - i), 540, 415 + i * 26 * v, 330, { sombra: i ? 0 : 0.55 }); ctx.restore(); } }
    sobe(ctx, k < 0.5 ? "Kepler aposta" : "sai a prova", 540, 612, 78, lt, k < 0.5 ? t0 + 0.12 : quandoK(lt, t0 + 0.2, t1), { cor: LIMA, sai: fora });
  },
  solta(ctx, c, lt) { selo(ctx, { x: 540, y: 690, r: 300, giro: -0.1, cor: MARINHO, cima: "JOGADAS NA CAIXA", baixo: "DO ESPAÇO", meio: "64%", tam: 210, lt, t0: c.numero.t, sai: c.fim - c.inicio - 0.5 }); },
  vao(ctx, c, lt) {
    selo(ctx, { x: 540, y: 690, r: 320, giro: 0.08, cor: VERDE, cima: "NA PILHA DA FEIRA", baixo: "DO ESPAÇO", meio: "74%", tam: 225, lt, t0: c.numero.t });
    selo(ctx, { x: 800, y: 1120, r: 135, giro: -0.2, cor: MARINHO, meio: "64%", tam: 112, lt, t0: c.numero.t + 0.4 });
  },
  infinito(ctx, c, lt) {
    selo(ctx, { x: 755, y: 430, r: 180, giro: 0.12, cor: VERDE, meio: "1611", tam: 130, lt, t0: c.kepler.t, sai: c.inf.t - 0.35 });
    const k = springStep(lt - c.inf.t, 1.9, 0.5); if (k <= 0) return;
    escurece(ctx, 1080, 0, 1100, 0.62 * clamp(k));
    ctx.save(); ctx.translate(540, 560); ctx.scale(k * (1 + 0.03 * (lt - c.inf.t)), k); ctx.strokeStyle = CREME; ctx.lineWidth = 64; ctx.lineCap = "round"; ctx.shadowColor = "rgba(4,14,28,.6)"; ctx.shadowBlur = 50;
    // o traço do ∞ se desenha e continua correndo
    const N = 160, p = prog(lt, c.inf.t, c.inf.t + 0.75, ease.inOutCubic); ctx.beginPath();
    for (let i = 0; i <= N * p; i++) { const a = -Math.PI / 2 + (i / N) * Math.PI * 2, d = 1 + Math.sin(a) ** 2, X = (330 * Math.cos(a)) / d, Y = (330 * Math.sin(a) * Math.cos(a) * 1.25) / d; if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); }
    ctx.stroke(); ctx.restore();
  },
  casos(ctx, c, lt) {
    const s = c.casos.t - 0.35;
    escurece(ctx, 1080, 0, 900, 0.6 * prog(lt, c.hales.t, c.hales.t + 0.3));
    sobe(ctx, "1998", 540, 400, 190, lt, 0.25, { sai: s, cor: LIMA }); sobe(ctx, "Thomas Hales", 540, 570, 140, lt, c.hales.t, { sai: s });
    sobe(ctx, "cerca de", 540, 340, 78, lt, s + 0.25, { cor: LIMA }); sobe(ctx, "5 mil casos", 540, 480, 180, lt, s + 0.32);
  },
  limites(ctx, c, lt, q) {
    const P = (nome) => { const l = pistas.limites[nome], i = clamp(Math.round(q) - 1, 0, l.length / 2 - 1) * 2; return [l[i], l[i + 1]]; };
    const s = c.mil.t - 0.35, m = c.max.t - 0.2;
    escurece(ctx, 1080, 0, 620, 0.55);
    sobe(ctx, "programação", 540, 320, 140, lt, c.pl.t, { sai: m }); sobe(ctx, "linear", 540, 462, 140, lt, c.pl.ate, { sai: m + 0.05, cor: LIMA });
    const b = P("bola"); etiqueta(ctx, "máximo", b[0], b[1] - 20, 0, -170, lt, c.max.t, s, { tam: 84 });
    const l = P("placa"); etiqueta(ctx, "limite", clamp(l[0], 150, 900), clamp(l[1], 620, 1120), l[0] > 540 ? -70 : 90, 120, lt, c.limite.t, s, { cor: CREME });
    sobe(ctx, "quase", 540, 320, 84, lt, c.mil.t, { cor: LIMA }); sobe(ctx, "100 mil contas", 540, 450, 150, lt, c.mil.t + 0.06);
  },
  certeza(ctx, c, lt, q) {
    const s = c.ano.t - 0.2;
    selo(ctx, { x: 540, y: 420, r: 215, giro: -0.1, cor: MARINHO, meio: "99%", tam: 170, lt, t0: c.numero.t, sai: s });
    const l = pistas.certeza.vaga, i = clamp(Math.round(q) - 1, 0, l.length / 2 - 1) * 2;
    etiqueta(ctx, "falta 1", l[i], l[i + 1] - 44, 0, -190, lt, c.falta.t, s - 0.05);
    sobe(ctx, "2014", 540, 400, 250, lt, c.ano.t, { sai: c.passo.t - 0.25 });
    selo(ctx, { x: 540, y: 560, r: 300, giro: -0.09, cor: VERDE, cima: "PROVA CONFERIDA", baixo: "PASSO A PASSO", meio: "2014", tam: 180, lt, t0: c.passo.t + 0.12 });
  },
  fim(ctx, c, lt) {
    const s = c.puxa.t - 0.1;
    sobe(ctx, "Deu", 540, 350, 150, lt, c.deu.t, { sai: s }); sobe(ctx, "feirante!", 540, 500, 210, lt, c.deu.ate, { sai: s, cor: LIMA });
    const f = c.assina.t;
    sobe(ctx, "PO para Todos", 540, 420, 130, lt, f); sobe(ctx, "Pesquisa Operacional", 540, 545, 62, lt, f + 0.15, { cor: LIMA, peso: 700 });
  },
};
const quandoK = (lt, a, b) => a + (b - a) * 0.5;   // metade da contagem dos anos (inOutCubic é simétrica)

function legendaKepler(ctx, b, t) {
  if (!b) return;
  const k = springStep(t - b.t0, 4.2, 0.55); ctx.save(); ctx.font = fonte(64); ctx.letterSpacing = "-0.01em"; const w = ctx.measureText(b.texto).width, e = Math.min(1, 800 / w);
  ctx.translate(500, 1418 + 16 * (1 - k)); ctx.scale(e * lerp(0.94, 1, k), e * lerp(0.94, 1, k)); ctx.shadowColor = "rgba(3,10,22,.45)"; ctx.shadowBlur = 26; ctx.shadowOffsetY = 8;
  ctx.fillStyle = "rgba(14,40,65,.94)"; ctx.beginPath(); ctx.roundRect(-w / 2 - 36, -54, w + 72, 108, 30); ctx.fill(); ctx.shadowColor = "transparent";
  ctx.fillStyle = CREME; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(b.texto, 0, 4); ctx.restore();
}

export async function desenhar(ctx, { cena, i, lt, t, W, H, kit, legenda, comp }) {
  const { f, M } = quadroDe(cena), q = clamp(f(lt), 1, M.quadros), n = Math.round(q);
  let img = await carregar(cena.trecho, n);
  for (let d = 1; !img && d < 4; d++) img = (await carregar(cena.trecho, Math.max(1, n - d))) ?? (await carregar(cena.trecho, n + d));
  ctx.fillStyle = MARINHO; ctx.fillRect(0, 0, W, H);
  // batida de câmera curta quando algo cai
  let tx = 0, ty = 0; for (const s of cena.impactos ?? []) { const p = pulse(lt, s.t, 0.07); ty += 14 * p * Math.sin((lt - s.t) * 62); tx += 6 * p * Math.sin((lt - s.t) * 47); }
  // emenda entre planos sem laranja na lente: o fim avança, o começo do próximo chega freando
  const dur = cena.fim - cena.inicio, SOCO = ["limites", "certeza", "fim"], prox = comp.cenas[i + 1]?.trecho;
  const sai = SOCO.includes(prox) ? prog(lt, dur - 0.2, dur, ease.inCubic) : 0, ent = SOCO.includes(cena.trecho) ? 1 - prog(lt, 0, 0.34, ease.outCubic) : 0;
  const zoom = 1 + 0.5 * sai + 0.32 * ent, borra = 9 * sai + 7 * ent;
  if (img) { ctx.save(); ctx.translate(W / 2, H * 0.46); ctx.scale(zoom, zoom); ctx.translate(-W / 2, -H * 0.46); ctx.filter = `saturate(1.16) contrast(1.06) brightness(1.08)${borra > 0.3 ? ` blur(${borra.toFixed(1)}px)` : ""}`; ctx.imageSmoothingQuality = "high"; ctx.drawImage(img, tx - 10, ty - 18, W + 20, H + 36); ctx.restore(); }
  // lente: vinheta e grão de filme
  const v = ctx.createRadialGradient(W / 2, H * 0.46, H * 0.3, W / 2, H * 0.5, H * 0.68); v.addColorStop(0, "rgba(4,14,28,0)"); v.addColorStop(1, "rgba(4,14,28,.42)"); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.globalCompositeOperation = "overlay"; ctx.globalAlpha = 0.03; const gx = ((n >> 1) * 73) % 256, gy = ((n >> 1) * 131) % 256; for (let x = -gx; x < W; x += 256) for (let y = -gy; y < H; y += 256) ctx.drawImage(kit.grao, x, y); ctx.restore();
  PLANOS[cena.trecho](ctx, cena, lt, q);
  // a marca como selinho de fruta
  ctx.save(); ctx.translate(124, 214); ctx.rotate(-0.1); ctx.fillStyle = CREME; ctx.shadowColor = "rgba(3,10,22,.5)"; ctx.shadowBlur = 16; ctx.beginPath(); ctx.arc(0, 0, 62, 0, Math.PI * 2); ctx.fill(); ctx.shadowColor = "transparent";
  ctx.beginPath(); ctx.arc(0, 0, 56, 0, Math.PI * 2); ctx.clip(); ctx.fillStyle = "#2B2B2B"; ctx.fillRect(-60, -60, 120, 120); marca(ctx, kit, { x: -50, y: -50, tam: 100, opacidade: 1 }); ctx.restore();
  legendaKepler(ctx, legenda, t);
}
