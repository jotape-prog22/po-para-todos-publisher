// O boneco das Historinhas: um esqueleto desenhado em Canvas2D, função pura do tempo.
// Origem no chão, entre os pés; y para cima é negativo; com escala 1 mede ~760 px.
// A pose vem de `estadoDe(membro, lt)`: interpola as ações do plano (posição, mãos, humor, olhar).

import { clamp, lerp, TAU, hash, noise1, ease, prog } from "../util.mjs";
import { P } from "./paleta.mjs";

// Mãos em relação ao centro do corpo, para quem olha para a direita. [x, y] da mão esquerda e da direita.
export const POSES = {
  parado: { e: [-128, -232], d: [128, -232] },
  cintura: { e: [-84, -262], d: [84, -262], cotovelo: 1.5 },
  celular: { e: [-120, -240], d: [66, -392], item: "celular" },
  apontar: { e: [-122, -236], d: [246, -468] },
  "apontar-cima": { e: [-122, -236], d: [168, -700] },
  duvida: { e: [-206, -398], d: [206, -398] },
  comemora: { e: [-176, -716], d: [176, -716] },
  "mao-na-cabeca": { e: [-124, -236], d: [112, -622] },
  bracos: { e: [58, -352], d: [-58, -368] },
  segurar: { e: [-62, -330], d: [62, -330] },
  bandeja: { e: [-62, -372], d: [214, -420] },
  cortar: { e: [-40, -300], d: [78, -320], oscila: [0, 34, 5.2] },
  mexer: { e: [-118, -240], d: [142, -352], oscila: [22, 10, 1.7] },
  ombros: { e: [-178, -452], d: [178, -452] },
  acenar: { e: [-122, -236], d: [196, -640], oscila: [30, 0, 2.4] },
  barriga: { e: [-40, -286], d: [44, -292] },
};

// sobE/sobD: altura das sobrancelhas (negativo sobe); ang: inclinação (positivo = brava);
// curva: boca (1 sorri, −1 desce); olho: abertura; ab: boca aberta em repouso.
export const HUMORES = {
  neutro: { sobE: 0, sobD: 0, ang: 0, curva: 0.35, olho: 1, ab: 0 },
  feliz: { sobE: -8, sobD: -8, ang: -0.06, curva: 1, olho: 0.92, ab: 0 },
  rindo: { sobE: -10, sobD: -10, ang: -0.1, curva: 1, olho: 0.12, ab: 0.55 },
  irritado: { sobE: 10, sobD: 10, ang: 0.42, curva: -0.7, olho: 0.82, ab: 0 },
  surpreso: { sobE: -26, sobD: -26, ang: -0.08, curva: 0.05, olho: 1.22, ab: 0.5 },
  duvida: { sobE: -22, sobD: 6, ang: 0.08, curva: -0.15, olho: 0.95, ab: 0 },
  triste: { sobE: -4, sobD: -4, ang: -0.42, curva: -0.8, olho: 0.85, ab: 0 },
  esperto: { sobE: 2, sobD: -18, ang: 0.1, curva: 0.75, olho: 0.62, ab: 0 },
  cansado: { sobE: 2, sobD: 2, ang: -0.2, curva: -0.35, olho: 0.5, ab: 0 },
};

const NUM = ["x", "y", "escala", "olha", "giro"];

// Estado no instante lt: parte do começo do plano e aplica cada ação ({ t, dur, pose, humor, olha, x… }).
export function estadoDe(m, lt) {
  const base = { x: m.x ?? 540, y: m.y ?? 1560, escala: m.escala ?? 1.2, olha: m.olha ?? 0.5, giro: m.giro ?? 0 };
  const pose0 = POSES[m.pose ?? "parado"], humor0 = HUMORES[m.humor ?? "neutro"];
  let s = { ...base, e: [...pose0.e], d: [...pose0.d], cotovelo: pose0.cotovelo ?? 1, oscila: pose0.oscila ?? null, item: m.item ?? pose0.item ?? null, humor: { ...humor0 }, andando: 0, pulo: 0 };
  for (const a of m.acoes ?? []) {
    if (lt < a.t) break;
    const dur = a.dur ?? 0.3;
    const k = prog(lt, a.t, a.t + dur, a.x != null ? ease.inOutQuad : ease.outCubic);
    const mola = prog(lt, a.t, a.t + dur, (v) => ease.outBack(v, 1.5));
    const n = { ...s, e: [...s.e], d: [...s.d], humor: { ...s.humor } };
    for (const c of NUM) if (a[c] != null) n[c] = lerp(s[c], a[c], c === "x" ? k : mola);
    if (a.x != null && k < 1) n.andando = Math.sign(a.x - s.x) * Math.min(1, Math.sin(Math.PI * k) * 2.4);
    if (a.pose) {
      const p = POSES[a.pose];
      for (const lado of ["e", "d"]) n[lado] = [lerp(s[lado][0], p[lado][0], mola), lerp(s[lado][1], p[lado][1], mola)];
      n.cotovelo = lerp(s.cotovelo, p.cotovelo ?? 1, clamp(k)); n.oscila = p.oscila ?? null;
      n.item = k > 0.5 ? (a.item ?? p.item ?? null) : s.item;
    } else if (a.item !== undefined) n.item = a.item;
    if (a.humor) for (const c in n.humor) n.humor[c] = lerp(s.humor[c], HUMORES[a.humor][c], clamp(k));
    if (a.pulo) n.pulo = Math.abs(Math.sin(Math.PI * prog(lt, a.t, a.t + 0.42))) * a.pulo;
    s = n;
  }
  return s;
}

function traco(ctx, pts, larg, cor) {
  ctx.strokeStyle = cor; ctx.lineWidth = larg; ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.beginPath(); ctx.moveTo(...pts[0]);
  for (const p of pts.slice(1)) ctx.lineTo(...p);
  ctx.stroke();
}
const elipse = (ctx, x, y, rx, ry, cor, giro = 0) => { ctx.fillStyle = cor; ctx.beginPath(); ctx.ellipse(x, y, Math.abs(rx), Math.abs(ry), giro, 0, TAU); ctx.fill(); };
const caixa = (ctx, x, y, w, h, r, cor) => { ctx.fillStyle = cor; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); };

// Cotovelo por cinemática inversa de dois ossos; `lado` diz para que lado ele dobra.
function cotovelo(o, m, a, b, lado) {
  const dx = m[0] - o[0], dy = m[1] - o[1];
  const d = clamp(Math.hypot(dx, dy), Math.abs(a - b) + 1, a + b - 1);
  const base = Math.atan2(dy, dx), ang = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1));
  const t = base + ang * lado;
  return [o[0] + a * Math.cos(t), o[1] + a * Math.sin(t)];
}
function alcancar(o, m, max) {
  const dx = m[0] - o[0], dy = m[1] - o[1], d = Math.hypot(dx, dy);
  return d <= max ? m : [o[0] + (dx / d) * max, o[1] + (dy / d) * max];
}

function braco(ctx, v, ombro, mao, lado, cot, larg) {
  const A = 124, B = 118;
  const m = alcancar(ombro, mao, A + B - 4);
  const c = cotovelo(ombro, m, A, B, lado * (cot >= 0 ? 1 : -1));
  const manga = v.roupa.estilo === "vestido" ? 0.55 : v.roupa.estilo === "avental" ? 1 : 0.62;
  traco(ctx, [ombro, c, m], larg, v.pele);
  const fim = [lerp(ombro[0], c[0], manga), lerp(ombro[1], c[1], manga)];
  traco(ctx, [ombro, fim], larg + 13, v.roupa.cor);
  if (v.roupa.estilo === "avental") traco(ctx, [c, [lerp(c[0], m[0], 0.3), lerp(c[1], m[1], 0.3)]], larg + 10, v.roupa.cor);
  return m;
}
function mao(ctx, v, m, r = 27) { elipse(ctx, m[0], m[1], r, r, v.pele); }

function pernas(ctx, v, s, lt, quadril) {
  const passo = s.andando ? Math.sin(lt * 15) * s.andando : 0;
  const saia = v.roupa.estilo === "vestido";
  for (const lado of [-1, 1]) {
    const fase = passo * lado;
    const pe = [lado * 44 * v.largura + fase * 72, -16 - Math.max(0, fase * 34)];
    const joelho = [lerp(lado * 40 * v.largura, pe[0], 0.5) + Math.abs(fase) * 14, quadril * 0.52];
    traco(ctx, [[lado * 38 * v.largura, quadril], joelho, pe], saia ? 36 : 56, v.calca);
    ctx.fillStyle = v.sapato;
    ctx.beginPath(); ctx.roundRect(pe[0] - 34 + s.olha * 14, pe[1] - 14, 70, 32, [18, 18, 8, 8]); ctx.fill();
  }
}

function tronco(ctx, v, quadril, ombroY) {
  const w = 88 * v.largura, q = 80 * v.largura, saia = v.roupa.estilo === "vestido";
  const forma = () => {
    ctx.beginPath();
    ctx.moveTo(-w + 34, ombroY - 22);
    ctx.quadraticCurveTo(-w - 6, ombroY - 18, -w - 4, ombroY + 40);
    if (saia) {
      ctx.quadraticCurveTo(-q + 6, quadril - 90, -q - 46, quadril + 96);
      ctx.quadraticCurveTo(0, quadril + 124, q + 46, quadril + 96);
      ctx.quadraticCurveTo(q - 6, quadril - 90, w + 4, ombroY + 40);
    } else {
      ctx.quadraticCurveTo(-q - 14 * v.largura, quadril - 60, -q, quadril + 14);
      ctx.quadraticCurveTo(0, quadril + 34, q, quadril + 14);
      ctx.quadraticCurveTo(q + 14 * v.largura, quadril - 60, w + 4, ombroY + 40);
    }
    ctx.quadraticCurveTo(w + 6, ombroY - 18, w - 34, ombroY - 22);
    ctx.closePath();
  };
  ctx.fillStyle = v.roupa.cor; forma(); ctx.fill();
  ctx.save(); forma(); ctx.clip();
  ctx.fillStyle = v.roupa.sombra; ctx.globalAlpha *= 0.75;
  ctx.beginPath(); ctx.ellipse(-w - 8, (quadril + ombroY) / 2 + 30, 62, 260, 0.12, 0, TAU); ctx.fill();
  ctx.restore();
  ctx.save(); forma(); ctx.clip();
  if (v.roupa.estilo === "camiseta") {
    ctx.strokeStyle = v.roupa.detalhe; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(0, ombroY - 30, 46, 0, Math.PI); ctx.stroke();
    // três nós ligados: o motivo da marca no peito
    const nos = [[-30, ombroY + 122], [32, ombroY + 98], [14, ombroY + 158]];
    ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(...nos[0]); ctx.lineTo(...nos[1]); ctx.lineTo(...nos[2]); ctx.closePath(); ctx.stroke();
    for (const n of nos) elipse(ctx, n[0], n[1], 12, 12, v.roupa.detalhe);
  } else if (v.roupa.estilo === "avental") {
    ctx.fillStyle = v.roupa.detalhe;
    ctx.beginPath(); ctx.roundRect(-58 * v.largura, ombroY + 48, 116 * v.largura, 320, 26); ctx.fill();
    ctx.beginPath(); ctx.roundRect(-90 * v.largura, ombroY + 148, 180 * v.largura, 300, 30); ctx.fill();
    ctx.strokeStyle = v.roupa.detalhe; ctx.lineWidth = 14;
    for (const l of [-1, 1]) { ctx.beginPath(); ctx.moveTo(l * 48 * v.largura, ombroY + 60); ctx.lineTo(l * 36 * v.largura, ombroY - 30); ctx.stroke(); }
    ctx.strokeStyle = "#DCE5EC"; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(-40 * v.largura, ombroY + 176, 80 * v.largura, 54, 14); ctx.stroke();
  } else {
    for (let i = 0; i < 26; i++) {
      const x = (hash(i, 3) - 0.5) * 300, y = ombroY + 10 + hash(i, 9) * 340;
      for (let k = 0; k < 5; k++) elipse(ctx, x + Math.cos((k * TAU) / 5) * 8, y + Math.sin((k * TAU) / 5) * 8, 6, 6, v.roupa.detalhe);
      elipse(ctx, x, y, 5, 5, P.amarelo);
    }
    ctx.strokeStyle = v.roupa.detalhe; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(0, ombroY - 34, 48, 0, Math.PI); ctx.stroke();
  }
  ctx.restore();
}

function cabeloAtras(ctx, v, t) {
  const c = v.cabelo, b = Math.sin(t * 2.1) * 2;
  if (c.estilo === "cacheado") for (const [x, y, r] of [[-96, -28, 60], [96, -28, 60], [-112, 34, 52], [112, 34, 52], [-70, -86, 64], [70, -86, 64], [0, -112, 70], [-94, 84, 40], [94, 84, 40]]) elipse(ctx, x + b, y, r, r, c.cor);
  if (c.estilo === "coque") { elipse(ctx, b, -138, 54, 50, c.cor); elipse(ctx, b - 12, -150, 24, 16, c.luz); elipse(ctx, 0, -18, 112, 106, c.cor); }
  if (c.estilo === "bone") elipse(ctx, 0, 0, 107, 98, c.cor);
  if (c.estilo === "chapeu-padeiro") { elipse(ctx, -94, 6, 24, 40, c.cor); elipse(ctx, 94, 6, 24, 40, c.cor); }
}

function cabeloFrente(ctx, v, dx) {
  const c = v.cabelo;
  if (c.estilo === "cacheado") {
    for (const [x, y, r] of [[-70, -78, 36], [-34, -98, 38], [8, -102, 38], [48, -92, 36], [78, -66, 32]]) elipse(ctx, x + dx * 0.4, y, r, r, c.cor);
    for (const [x, y] of [[-44, -112], [6, -120], [54, -104]]) elipse(ctx, x + dx * 0.4, y, 13, 8, c.luz, -0.4);
  }
  if (c.estilo === "coque") {
    ctx.fillStyle = c.cor; ctx.beginPath();
    ctx.moveTo(-104, 6); ctx.quadraticCurveTo(-112, -112, 0, -114); ctx.quadraticCurveTo(112, -112, 104, 6);
    ctx.quadraticCurveTo(84, -54, 22 + dx, -70); ctx.quadraticCurveTo(-64, -62, -104, 6); ctx.fill();
    ctx.strokeStyle = c.luz; ctx.lineWidth = 6; ctx.lineCap = "round";
    for (const k of [-50, -10, 34]) { ctx.beginPath(); ctx.moveTo(k + dx * 0.5, -76); ctx.quadraticCurveTo(k * 0.7, -98, k * 0.4, -108); ctx.stroke(); }
  }
  if (c.estilo === "bone") {
    for (const [x, y] of [[-88, -26], [88, -26]]) elipse(ctx, x, y, 18, 30, c.cor);
    ctx.fillStyle = c.bone; ctx.beginPath(); ctx.moveTo(-108, -34); ctx.quadraticCurveTo(-104, -134, 0, -136); ctx.quadraticCurveTo(104, -134, 108, -34); ctx.quadraticCurveTo(0, -66, -108, -34); ctx.fill();
    elipse(ctx, 0, -136, 12, 9, c.aba);
    ctx.fillStyle = c.aba; ctx.beginPath(); ctx.ellipse(dx * 2.1, -44, 96, 20, 0, 0, TAU); ctx.fill();
  }
  if (c.estilo === "chapeu-padeiro") {
    for (const [x, y, r] of [[-62, -148, 48], [0, -168, 58], [62, -148, 48]]) elipse(ctx, x, y, r, r, "#FFFFFF");
    caixa(ctx, -92, -136, 184, 74, 18, "#FFFFFF");
    caixa(ctx, -94, -90, 188, 30, 12, "#E3EAF0");
  }
}

// Piscada: ~a cada 3 s, com fase própria de cada pessoa (1 = olho aberto).
const sementeDe = (v) => v.nome.length * 7 + v.nome.charCodeAt(0);
function piscada(semente, t) {
  const ciclo = 2.6 + hash(semente, 4) * 1.6, f = (t + hash(semente, 1) * 5) % ciclo;
  return f < 0.14 ? Math.abs(f / 0.07 - 1) : 1;
}
export const olhosFechados = (v, t) => piscada(sementeDe(v), t) < 1;

function rosto(ctx, v, s, fala, t, semente) {
  const dx = s.olha * 26, h = s.humor;
  const ab = clamp(h.olho * piscada(semente, t), 0.05, 1.3);
  elipse(ctx, dx - 62, 38, 21, 13, v.bochecha); elipse(ctx, dx + 62, 38, 21, 13, v.bochecha);
  for (const l of [-1, 1]) {
    const x = dx + l * 37 * (1 - Math.abs(s.olha) * (l === Math.sign(s.olha) ? 0.16 : 0)), y = -2;
    if (ab < 0.2) { ctx.strokeStyle = P.tinta; ctx.lineWidth = 7; ctx.lineCap = "round"; ctx.beginPath(); ctx.arc(x, y + 8, 17, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke(); continue; }
    ctx.save(); ctx.beginPath(); ctx.ellipse(x, y, 22, 25 * ab, 0, 0, TAU); ctx.fillStyle = "#FFFFFF"; ctx.fill(); ctx.clip();
    const px = x + s.olha * 8, py = y + 2;
    elipse(ctx, px, py, 13, 15, P.tinta); elipse(ctx, px + 5, py - 6, 4.5, 4.5, "#FFFFFF");
    ctx.restore();
    const sob = l < 0 ? h.sobE : h.sobD;
    ctx.save(); ctx.translate(x, y - 40 + sob); ctx.rotate(l * -h.ang);
    ctx.strokeStyle = v.cabelo.estilo === "coque" ? "#A9A3AD" : v.cabelo.cor; ctx.lineWidth = 10; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-20, 3); ctx.quadraticCurveTo(0, -8, 20, 3); ctx.stroke(); ctx.restore();
  }
  ctx.strokeStyle = v.peleSombra; ctx.lineWidth = 8; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(dx * 1.35 - 8, 24); ctx.quadraticCurveTo(dx * 1.35 + 8 + s.olha * 8, 34, dx * 1.35 + 10, 18); ctx.stroke();
  // boca: aberta pela voz (envelope do áudio) ou pelo humor
  const a = clamp(Math.max(fala * 1.05, h.ab)), mx = dx * 1.15, my = 60, larg = lerp(34, 27, a) + Math.max(0, h.curva) * 8, c = h.curva * 15;
  if (a < 0.1) { ctx.strokeStyle = P.boca; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(mx - larg, my - c * 0.5); ctx.quadraticCurveTo(mx, my + c * 1.3, mx + larg, my - c * 0.5); ctx.stroke(); }
  else {
    const alt = 12 + a * 40;
    const b = () => { ctx.beginPath(); ctx.moveTo(mx - larg, my - c * 0.4 - 4); ctx.quadraticCurveTo(mx, my - 8 + c * 0.35, mx + larg, my - c * 0.4 - 4); ctx.quadraticCurveTo(mx + larg * 0.8, my + alt, mx, my + alt); ctx.quadraticCurveTo(mx - larg * 0.8, my + alt, mx - larg, my - c * 0.4 - 4); ctx.closePath(); };
    ctx.fillStyle = P.boca; b(); ctx.fill(); ctx.save(); b(); ctx.clip();
    elipse(ctx, mx, my + alt + 3, larg * 0.75, alt * 0.5, P.lingua);
    caixa(ctx, mx - larg, my - 20, larg * 2, 21 + c * 0.2, 4, P.dente); ctx.restore();
  }
  if (v.bigode) {
    ctx.fillStyle = v.bigode; ctx.beginPath(); ctx.moveTo(mx, 38);
    ctx.bezierCurveTo(mx + 26, 26, mx + 56, 40, mx + 66, 58); ctx.bezierCurveTo(mx + 40, 62, mx + 16, 58, mx, 50);
    ctx.bezierCurveTo(mx - 16, 58, mx - 40, 62, mx - 66, 58); ctx.bezierCurveTo(mx - 56, 40, mx - 26, 26, mx, 38); ctx.fill();
  }
  if (v.oculos) {
    ctx.strokeStyle = v.oculos; ctx.lineWidth = 7;
    for (const l of [-1, 1]) { ctx.beginPath(); ctx.roundRect(dx + l * 37 - 33, -32, 66, 60, 26); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(dx - 5, -6); ctx.lineTo(dx + 5, -6); ctx.stroke();
  }
}

function itemNaMao(ctx, item, m, lt) {
  ctx.save(); ctx.translate(m[0], m[1]);
  if (item === "celular") { ctx.rotate(-0.15); caixa(ctx, -26, -62, 52, 88, 12, P.tinta); caixa(ctx, -20, -54, 40, 70, 6, P.ceuClaro); }
  if (item === "faca") { caixa(ctx, -8, -8, 16, 50, 8, P.madeiraEscura); ctx.fillStyle = P.metal; ctx.beginPath(); ctx.moveTo(-12, 40); ctx.lineTo(16, 40); ctx.lineTo(14, 128); ctx.quadraticCurveTo(-10, 110, -12, 40); ctx.fill(); }
  if (item === "colher") { traco(ctx, [[0, -46], [0, 76]], 13, P.madeira); elipse(ctx, 0, 88, 19, 26, P.madeira); }
  if (item === "sonho") desenharSonho(ctx, 0, -34, 0.9);
  if (item === "bandeja") { caixa(ctx, -150, -40, 300, 18, 9, P.metalEscuro); for (const x of [-96, -32, 32, 96]) desenharSonho(ctx, x, -70, 0.72); }
  ctx.restore();
}

// Um sonho de padaria (o doce): usado na mão, na vitrine e nos quadros explicativos.
export function desenharSonho(ctx, x, y, e = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(e, e);
  // bola frita: mais escura embaixo, anel claro no meio, açúcar por cima e creme escapando do corte
  elipse(ctx, 0, 4, 50, 38, P.massaEscura); elipse(ctx, 0, 0, 50, 34, P.massa);
  ctx.save(); ctx.beginPath(); ctx.ellipse(0, 2, 50, 37, 0, 0, TAU); ctx.clip();
  elipse(ctx, 0, 8, 58, 7, "#F6CB86"); elipse(ctx, 0, -26, 46, 20, "#FFFDF6"); elipse(ctx, -24, -14, 15, 9, "#FFFDF6"); elipse(ctx, 20, -12, 18, 9, "#FFFDF6"); ctx.restore();
  elipse(ctx, 6, -22, 25, 12, P.recheio); elipse(ctx, 22, -12, 11, 15, P.recheio); elipse(ctx, 0, -27, 11, 5, "#FFF3C4");
  ctx.restore();
}

// Desenha a pessoa. fala: 0..1, quanto a boca abre agora (envelope da voz).
export function desenharPersonagem(ctx, v, m, lt, t, fala = 0) {
  const s = estadoDe(m, lt), semente = sementeDe(v);
  const respira = Math.sin(t * 2.4 + semente) * 3, quadril = -212 * v.altura, ombroY = quadril - 236 * v.altura + respira;
  const andaY = s.andando ? -Math.abs(Math.sin(lt * 15)) * 14 : 0;
  ctx.save(); ctx.translate(s.x, s.y); ctx.scale(s.escala, s.escala);
  elipse(ctx, 0, 4, 128 * v.largura, 20, P.sombra);
  ctx.translate(0, andaY - s.pulo);
  if (v.mochila) { caixa(ctx, -s.olha * 34 - 84, ombroY - 4, 168, 216, 50, v.mochila); }
  pernas(ctx, v, s, lt, quadril);
  ctx.save(); ctx.rotate(s.andando * 0.05 + noise1(t * 0.5, semente) * 0.012);
  tronco(ctx, v, quadril, ombroY);
  if (v.mochila) for (const l of [-1, 1]) traco(ctx, [[l * 56, ombroY - 12], [l * 62, ombroY + 108]], 17, v.mochila);
  // pescoço e cabeça
  const cabY = ombroY - 128 - fala * 5;
  traco(ctx, [[0, ombroY - 6], [0, ombroY - 46]], 54, v.peleSombra);
  const desenharBracos = () => {
    const osc = s.oscila ? [Math.sin(lt * TAU * s.oscila[2] / 2) * s.oscila[0], Math.sin(lt * TAU * s.oscila[2]) * s.oscila[1]] : [0, 0];
    const bal = s.andando ? Math.sin(lt * 15) * 46 * s.andando : 0, gesto = fala * 7;
    const esp = s.olha < -0.05 ? -1 : 1;   // quem olha para a esquerda faz o gesto com o outro braço
    const maos = { e: [s.e[0] - bal, s.e[1] * v.altura + respira], d: [s.d[0] + osc[0] + bal, s.d[1] * v.altura + osc[1] + respira - gesto] };
    const pe = esp > 0 ? maos.e : [-maos.d[0], maos.d[1]], pd = esp > 0 ? maos.d : [-maos.e[0], maos.e[1]];
    const oe = [-76 * v.largura, ombroY + 14], od = [76 * v.largura, ombroY + 14];
    // o cotovelo cai para baixo quando a mão está aberta para o lado, e para fora quando ela sobe
    const vira = (m, l) => m[1] < ombroY - 60 || (m[0] * l > 76 * v.largura + 60 && m[1] < ombroY + 110);
    const me = braco(ctx, v, oe, pe, vira(pe, -1) ? -1 : 1, 1, 42), md = braco(ctx, v, od, pd, vira(pd, 1) ? 1 : -1, 1, 42);
    if (s.item) itemNaMao(ctx, s.item, esp > 0 ? md : me, lt);
    mao(ctx, v, me); mao(ctx, v, md);
  };
  const bracosNaFrente = Math.min(s.e[1], s.d[1]) < ombroY - 90;
  if (!bracosNaFrente) desenharBracos();
  ctx.save(); ctx.translate(0, cabY); ctx.rotate(s.giro + Math.sin(t * 1.3 + semente) * 0.015 + fala * 0.02 * Math.sin(t * 7));
  cabeloAtras(ctx, v, t);
  const orelha = v.cabelo.estilo === "cacheado" ? 0 : 1;
  if (orelha) for (const l of [-1, 1]) elipse(ctx, l * 100, 10, 17, 24, v.peleSombra);
  const cab = () => { ctx.beginPath(); ctx.moveTo(-100, -18); ctx.bezierCurveTo(-100, -124, 100, -124, 100, -18); ctx.bezierCurveTo(100, 70, 62, 104, 0, 104); ctx.bezierCurveTo(-62, 104, -100, 70, -100, -18); ctx.closePath(); };
  ctx.fillStyle = v.pele; cab(); ctx.fill();
  ctx.save(); cab(); ctx.clip(); ctx.globalAlpha *= 0.55; elipse(ctx, -s.olha * 108 - (s.olha ? 0 : 108), 24, 34, 130, v.peleSombra); ctx.restore();
  rosto(ctx, v, s, fala, t, semente);
  cabeloFrente(ctx, v, s.olha * 26);
  if (v.brinco) for (const l of [-1, 1]) elipse(ctx, l * 101, 44, 9, 9, v.brinco);
  ctx.restore();
  if (bracosNaFrente) desenharBracos();
  ctx.restore();
  ctx.restore();
}
