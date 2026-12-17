// As 27 capitais: um voo só, à noite, por cima do Brasil. O mapa está em mapa3d.mjs; aqui estão o roteiro visual, a câmera e as letras.
// Rotas e limites vêm de dados/ (resolver.py, limite.py, held_karp.c). Letra: Barlow Condensed (OFL, fonte/OFL.txt).
import { clamp, lerp, smoothstep, ease, prog, springStep, pulse, mulberry32, window01 } from "../../design-system/motion/util.mjs";
import { legenda as legendaPadrao, marca, carregarFonte } from "../../design-system/motion/livre/ajuda.mjs";
import { criarMapa, camera, projetar, dir, dot, slerp, fita, ponto, noArco, soma, esc, norm, cruz, RAIO_KM, FOCO } from "./mapa3d.mjs";

const F = "Barlow C, sans-serif";
const COR = { gelo: [.55, .78, 1], ouro: [1, .62, .22], brasa: [1, .20, .07], verde: [.36, 1, .12], branco: [1, 1, 1] };
const CSS = { gelo: "#A9CBF2", ouro: "#FFC56B", brasa: "#FF6A4A", verde: "#9BE85A", branco: "#FFFFFF" };
const GULOSO = "RJ MG ES SP PR SC RS MS MT GO DF TO PI MA PA AP AM RR RO AC BA SE AL PE PB RN CE".split(" ");
const FALTAM = ["BA", "SE", "AL", "PE", "PB", "RN", "CE"];
const X = 72;   // margem esquerda de todas as letras
const br = (n) => Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g, ".");
let logo, M, E = {}, C = {}, K, kmDe, OTIMA, PISO, G, novelo, condenadas, brasas, fim;

// Interpolação cúbica monótona: a câmera passa pelas chaves sem parar nem passar do ponto.
function curva(ks) {
  const n = ks.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((ks[i + 1][1] - ks[i][1]) / (ks[i + 1][0] - ks[i][0]));
  for (let i = 0; i < n; i++) { if (!i || i === n - 1 || d[i - 1] * d[i] <= 0) { m.push(0); continue; } const a = ks[i][0] - ks[i - 1][0], b = ks[i + 1][0] - ks[i][0], w1 = 2 * b + a, w2 = b + 2 * a; m.push((w1 + w2) / (w1 / d[i - 1] + w2 / d[i])); }
  return (t) => { if (t <= ks[0][0]) return ks[0][1]; if (t >= ks[n - 1][0]) return ks[n - 1][1]; let i = 0; while (t > ks[i + 1][0]) i++; const h = ks[i + 1][0] - ks[i][0], s = (t - ks[i][0]) / h, s2 = s * s, s3 = s2 * s; return (2 * s3 - 3 * s2 + 1) * ks[i][1] + (s3 - 2 * s2 + s) * h * m[i] + (3 * s2 - 2 * s3) * ks[i + 1][1] + (s3 - s2) * h * m[i + 1]; };
}

function semCaixa(img) {   // o mesmo logotipo, com o fundo cinza do arquivo virado em transparência
  if (!img) return null; const c = document.createElement("canvas"); c.width = c.height = 168; const g = c.getContext("2d"); g.drawImage(img, 0, 0, 168, 168); const d = g.getImageData(0, 0, 168, 168), f = [d.data[8 * 168 * 4 + 32], d.data[8 * 168 * 4 + 33], d.data[8 * 168 * 4 + 34]];
  for (let i = 0; i < d.data.length; i += 4) { const m = Math.max(...[0, 1, 2].map((k) => Math.abs(d.data[i + k] - f[k]))); d.data[i + 3] = clamp((m - 6) / 70) * 255; } g.putImageData(d, 0, 0); return c;
}

export async function preparar({ comp, kit, base }) {
  for (const w of [400, 600, 700]) await carregarFonte("Barlow C", `${base}fonte/BarlowCondensed-${w}.woff2`, { weight: String(w) });
  const json = (n) => fetch(`${base}dados/${n}.json`).then((r) => r.json());
  const [caps, rotas, limite] = await Promise.all([json("capitais"), json("rotas"), json("limite")]);
  for (const c of caps) C[c.uf] = { ...c, p: dir(c.lat, c.lon) };
  for (const c of comp.cenas) for (const [k, v] of Object.entries(c.ev ?? {})) E[k] = c.inicio + v.t;
  fim = comp.duracao;
  logo = semCaixa(kit.imagens.logo);
  kmDe = (a, b) => Math.acos(clamp(dot(C[a].p, C[b].p), -1, 1)) * RAIO_KM;
  M = await criarMapa(base);
  M.letreiro([["PROBLEMA DO", 170, `600 150px ${F}`, "22px"], ["CAIXEIRO-", 560, `700 450px ${F}`, "14px"], ["VIAJANTE", 950, `700 450px ${F}`, "14px"]]);
  OTIMA = rotas.otima; const r0 = OTIMA.indexOf("RJ"); OTIMA = [...OTIMA.slice(r0), ...OTIMA.slice(0, r0)]; PISO = limite.trechos_acba;

  // tempos do guloso: arranca devagar, acelera até o Acre; depois o salto e a corrida pelo litoral
  const trechos = GULOSO.map((a, i) => [a, GULOSO[(i + 1) % GULOSO.length]]), peso = trechos.map(([a, b], i) => (0.32 + kmDe(a, b) / 1500) * (1 + 2.0 * Math.exp(-i / 1.6)));
  const trecho = (i0, i1, t0, t1) => { const tot = peso.slice(i0, i1).reduce((x, y) => x + y, 0); let t = t0; for (let i = i0; i < i1; i++) { const d = peso[i] / tot * (t1 - t0); G[i] = { a: trechos[i][0], b: trechos[i][1], t0: t, t1: t + d, km: kmDe(...trechos[i]) }; t += d; } };
  G = []; trecho(0, 19, E.sempre - .05, E.acre + .12);
  const salto = E.bahia + .42; trecho(19, 20, salto, salto + .95); trecho(20, 26, salto + .95, salto + 1.75); trecho(26, 27, salto + 1.75, Math.max(E.jogados + .02, salto + 2.3));

  // o novelo: voltas sorteadas (todas são voltas de verdade pelas 27 capitais)
  const rnd = mulberry32(27), ufs = caps.map((c) => c.uf), embaralha = (v) => { v = [...v]; for (let i = v.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [v[i], v[j]] = [v[j], v[i]]; } return v; };
  const arcosDe = (v) => v.map((a, i) => { const b = v[(i + 1) % v.length]; return { A: C[a].p, B: C[b].p, w: kmDe(a, b) / 4000, h: 0, c: 0, f: rnd(), g: rnd() }; });
  novelo = Array.from({ length: 22 }, () => arcosDe(embaralha(ufs))).flat(); for (const a of novelo) { a.h = (.03 + .20 * a.w) * (.5 + a.f); a.c = (rnd() - .5) * .10 * (.3 + a.w); a.cor = a.g < .62 ? COR.gelo : a.g < .9 ? [.75, .85, 1] : COR.ouro; }
  condenadas = Array.from({ length: 21 }, () => { const v = embaralha(ufs.filter((u) => u !== "AC" && u !== "BA")); return arcosDe(["AC", "BA", ...v]); }).flat(); for (const a of condenadas) { a.h = (.03 + .19 * a.w) * (.5 + a.f); a.c = (rnd() - .5) * .09 * (.3 + a.w); }
  brasas = Array.from({ length: 5200 }, () => { const a = condenadas[Math.floor(rnd() * condenadas.length)], u = rnd(), p = noArco(a.A, a.B, u, a.h, a.c); const v = norm([rnd() - .5, rnd() - .5, rnd() - .5]); return { p, v: soma(esc(v, .10 + .20 * rnd()), esc(norm(p), .02 + .13 * rnd())), vida: .7 + 1.5 * rnd(), tam: 5 + 13 * rnd() ** 2, q: rnd() }; });

  // câmera: [t, lat, lon, dist km, inclinação, rumo, giro, cy]
  const k = [
    [0, -15.5, -51.5, 5200, 56, -34, -3, 900],
    [E.seis + .5, -13, -51, 6400, 47, -14, 0, 900],
    [E.fimF1 + .05, -12, -51, 7600, 38, -6, 0, 900],
    [E.terra + .25, -6, -38, 23500, 12, 0, -10, 1010],
    [E.p2 - .1, -6, -39, 24500, 11, 0, -11, 1010],
    [E.vinte + .25, -13, -50.5, 8300, 24, 4, 0, 930],
    [E.passar, -14, -52, 7700, 28, 8, 0, 925],
    [E.voltar + .1, -15.5, -50.5, 6900, 36, 4, 0, 920],
    [E.rio + .15, -21.6, -43.6, 1750, 52, -12, 0, 880],
    [E.sempre + .2, -21.3, -43.7, 1900, 50, -8, 0, 880],
    [E.fimP3, -22, -46, 3000, 46, 4, 0, 900],
    [E.acre - .75, -9, -55, 4600, 44, -8, 0, 900],
    [E.acre + .25, -9.6, -66.5, 1900, 54, -32, 0, 900],
    [E.faltou, -9.8, -66.3, 1900, 56, -8, 0, 900],
    [E.bahia + .22, -10.5, -60, 2500, 68, 84, 0, 860],
    [E.bahia + .95, -12.0, -49, 2700, 64, 72, 0, 860],
    [E.bahia + 1.55, -11.5, -42, 2900, 52, 34, 0, 880],
    [E.quatro + .6, -12.5, -45.5, 5400, 34, 8, 0, 910],
    [E.jogados + .2, -14, -51.5, 7900, 22, 0, 0, 935],
    [E.fimP4 + .4, -14, -52, 7500, 25, -3, 0, 935],
    [E.caixeiro - .05, -14.5, -53.5, 4700, 58, -24, -2, 860],
    [E.resolve + .2, -13.5, -52.8, 5000, 54, 8, 0, 870],
    [E.liga + .1, -11, -56, 4100, 62, 34, 2, 900],
    [E.roda + .4, -13, -53, 6900, 42, 14, 0, 975],
    [E.existe + .3, -13.5, -52.5, 7500, 33, 2, 0, 985],
    [E.fora, -13.5, -52.5, 7400, 36, -6, 0, 985],
    [E.vez - .05, -13.5, -52, 4900, 58, -30, -2, 930],
    [E.vez + .4, -14, -51.5, 5900, 52, -32, 0, 940],
    [E.melhor + .25, -17.5, -47.5, 3900, 54, -16, 0, 900],
    [E.menos + .35, -14, -52, 7500, 26, -8, 0, 940],
    [E.catorze, -14, -52, 7700, 17, 0, 0, 935],
    [E.manda, -14, -51.5, 7100, 30, 8, 0, 930],
    [E.esquece + .15, -13.4, -41, 2500, 54, 24, 0, 880],
    [E.parada + .5, -13.2, -40, 2200, 55, 30, 0, 880],
    [fim + .01, -14, -43.5, 3700, 50, 20, 0, 900],
  ];
  // a voz muda os tempos: se duas chaves ficam coladas, sai a primeira, para a câmera nunca dar um tranco
  for (let i = 1; i < k.length; i++) if (k[i][0] < k[i - 1][0] + .38) { k.splice(i === 1 ? 1 : i - 1, 1); i = Math.max(0, i - 2); }
  K = [1, 2, 3, 4, 5, 6, 7].map((c) => curva(k.map((x) => [x[0], c === 3 ? Math.log(x[3]) : x[c]])));
}

const cabeca = (t) => { if (t <= G[0].t0) return C.RJ.p; const s = G.find((g) => t < g.t1); return s ? slerp(C[s.a].p, C[s.b].p, ease.inOutQuad(clamp((t - s.t0) / (s.t1 - s.t0)))) : C.RJ.p; };
const latlon = (p) => { const q = norm(p); return [Math.asin(q[2]) * 180 / Math.PI, Math.atan2(q[1], q[0]) * 180 / Math.PI]; };
export function cam(t) {
  let [lat, lon, ld, pitch, rumo, giro, cy] = K.map((f) => f(t));
  // na corrida do guloso a câmera segue a faísca, com atraso e suavizada
  const w = smoothstep(E.sempre, E.sempre + .6, t) * (1 - smoothstep(E.acre - .25, E.acre + .3, t));
  if (w > 0) { let s = [0, 0, 0]; for (let i = -5; i <= 5; i++) s = soma(s, cabeca(t - .06 + i * .085), Math.exp(-i * i / 10)); const [a, o] = latlon(s); lat = lerp(lat, lerp(a, -12, .22), w); lon = lerp(lon, lerp(o, -52, .22), w); }
  lat += .12 * Math.sin(t * .9); lon += .14 * Math.sin(t * .7 + 1);
  return { lat, lon, dist: Math.exp(ld), pitch, rumo, giro, cy };
}

const LUA = norm(soma(soma(esc(dir(-13, -52), .62), [0, 0, 1], .38), [-Math.sin(-52 * Math.PI / 180), Math.cos(-52 * Math.PI / 180), 0], -.72));
const SOL = dir(14, 46);

function mundo(t) {
  const fitas = [], pontos = [], poe = (...a) => fitas.push(...fita(...a)), pt = (...a) => pontos.push(...ponto(...a));
  const c = cam(t), k3 = camera(c), perto = clamp(5200 / c.dist, .55, 1.9);
  const coluna = (uf, alt, cor, a, larg = 3.4) => poe(C[uf].p, C[uf].p, { h: alt, larg: larg * perto, cor, a, coluna: 1 });
  const cidade = (uf, cor, a, tam = 46) => pt(esc(C[uf].p, 1.003 + M.altura(C[uf].lat, C[uf].lon)), tam * perto, cor, a);

  // 1. o novelo de caminhos possíveis
  const nov = 1 - smoothstep(E.terra - .1, E.p2 + .25, t);
  if (nov > 0) for (const a of novelo) {
    const ciclo = 1.9 + a.f * 1.3, fase = ((t + a.g * ciclo * 3) % ciclo) / ciclo, u1 = ease.outCubic(clamp(fase * 1.7)), u0 = ease.inCubic(clamp(fase * 1.7 - .62));
    if (u1 - u0 > .01) poe(a.A, a.B, { h: a.h, u0, u1, curva: a.c, larg: 1.2 * Math.min(1.3, perto), cor: a.cor, a: .40 * nov, cauda: .85 });
  }
  if (nov > 0) for (const uf in C) cidade(uf, COR.ouro, .9 * nov, 40);

  // 2. as 27 capitais acendem, do norte ao sul
  const some2 = 1 - smoothstep(E.rio - .5, E.rio + .1, t), ordem = Object.values(C).sort((a, b) => b.lat - a.lat);
  ordem.forEach((x, i) => {
    const t0 = E.vinte - .25 + i * .03; if (t < t0) return; const s = springStep(t - t0, 2.2, .42), b = pulse(t, t0, .16);
    const emRota = t > E.sempre ? .30 : 1, base = lerp(.85, emRota, smoothstep(E.sempre - .2, E.sempre + .5, t));
    if (some2 > 0) coluna(x.uf, .085 * s, COR.ouro, 1.05 * some2 * (1 + b * 2));
    cidade(x.uf, COR.ouro, base * (1 + b * 3) * Math.min(1, s), 46 + 50 * b);
    if (b > .02) pt(esc(x.p, 1.004), (40 + 150 * (1 - b)) * perto, COR.ouro, b * 1.2, 1);
  });

  // 3 e 4. o guloso
  const gAlfa = 1 - smoothstep(E.fimP4 + .35, E.caixeiro + .1, t) * .86, gSome = 1 - smoothstep(E.liga - .5, E.liga, t);
  if (t > G[0].t0 && gAlfa * gSome > 0) {
    G.forEach((g, i) => {
      if (t < g.t0) return; const u1 = ease.inOutQuad(clamp((t - g.t0) / (g.t1 - g.t0))), erro = i === 19 || i === 26, quente = pulse(t, g.t1, .35);
      poe(C[g.a].p, C[g.b].p, { h: .018 + .085 * g.km / 3000, u1, larg: (erro ? 3.6 : 2.6) * Math.min(1.35, perto), cor: erro ? COR.brasa : COR.ouro, a: (erro ? 1.5 : 1.0 + quente * .7) * gAlfa * gSome });
      if (t >= g.t1) { const b = pulse(t, g.t1, .18); cidade(g.b, erro ? COR.brasa : COR.ouro, (1 + 2.4 * b) * gAlfa * gSome, 52 + 40 * b); if (b > .02) pt(esc(C[g.b].p, 1.004), (36 + 100 * (1 - b)) * perto, erro ? COR.brasa : COR.ouro, b, 1); }
    });
    const g = G.find((x) => t >= x.t0 && t < x.t1);
    if (g) { const u = ease.inOutQuad((t - g.t0) / (g.t1 - g.t0)), erro = g.km > 2000; pt(noArco(C[g.a].p, C[g.b].p, u, .018 + .085 * g.km / 3000), 120 * perto ** .5, erro ? [1, .5, .3] : [1, .85, .6], 2.2); }
  }
  // as 7 esquecidas chamam
  const fal = window01(t, E.faltou - .1, E.quatro + .3, .25, .4);
  if (fal > 0) FALTAM.forEach((uf, i) => { const ja = G.find((g) => g.b === uf), resta = 1 - smoothstep(ja.t1 - .1, ja.t1 + .15, t), b = .65 + .35 * Math.sin(t * 11 - i * .7); if (resta > 0) { coluna(uf, .15 * springStep(t - E.faltou + .1 - i * .03, 2, .4), COR.brasa, 1.7 * fal * resta * b, 4.2); cidade(uf, COR.brasa, 2 * fal * resta * b, 80); } });

  // 6. o trecho Acre–Bahia, o piso da relaxação e as voltas condenadas
  const explode = E.vez + .02, vivo6 = window01(t, E.liga - .15, explode + .05, .1, .06);
  if (vivo6 > 0) {
    poe(C.AC.p, C.BA.p, { h: .11, u1: ease.inOutCubic(clamp((t - E.liga) / .75)), larg: 4.4 * perto ** .5, cor: COR.brasa, a: 1.9 * vivo6 });
    for (const uf of ["AC", "BA"]) { coluna(uf, .10 * springStep(t - E.liga + .1, 2, .4), COR.brasa, 1.4 * vivo6); cidade(uf, COR.brasa, 1.8 * vivo6, 90); }
    const somePiso = 1 - smoothstep(E.fora - .2, E.quinze, t);
    PISO.forEach(([a, b], i) => { if ((a === "AC" && b === "BA") || somePiso <= 0) return; const u1 = ease.outCubic(clamp((t - E.roda - i * .022) / .5)); if (u1 > 0) poe(C[a].p, C[b].p, { h: .015 + .07 * kmDe(a, b) / 3000, u1, larg: 2.1, cor: [.8, .9, 1], a: .62 * somePiso * vivo6, tracos: Math.max(3, Math.round(kmDe(a, b) / 70)) }); });
    const n = condenadas.length * ease.inQuad(clamp((t - E.fora + .1) / (explode - .25 - E.fora)));
    for (let i = 0; i < n; i++) { const a = condenadas[i], nasce = E.fora - .1 + Math.sqrt(i / condenadas.length) * (explode - .25 - E.fora), tr = 1 + .6 * smoothstep(explode - .5, explode, t); poe(a.A, a.B, { h: a.h * tr, curva: a.c, u1: ease.outCubic(clamp((t - nasce) / .4)), larg: 1.25, cor: a.g < .7 ? COR.brasa : [1, .42, .16], a: .36 * tr }); }
  }
  if (t > explode && t < explode + 2.3) { const dt = t - explode; for (const b of brasas) { const v = 1 - dt / b.vida; if (v <= 0) continue; const d = (1 - Math.exp(-dt * 3.2)) / 3.2; pt(soma(soma(b.p, b.v, d * 2.2), norm(b.p), -.05 * dt * dt), b.tam * perto * (.5 + v * .6), b.q < .6 ? COR.brasa : [1, .55, .2], v * v * 1.5 * (.7 + .3 * Math.sin(t * 30 + b.q * 60))); } }

  // 7. a volta ótima
  const o0 = E.melhor - .1, oT = E.segundo + .15 - o0, n7 = OTIMA.length;
  if (t > o0) {
    const kmT = OTIMA.reduce((s, a, i) => s + kmDe(a, OTIMA[(i + 1) % n7]), 0), feito = ease.inOutCubic(clamp((t - o0) / oT)) * kmT; let ac = 0;
    const brilho = 1 + .9 * pulse(t, o0 + oT, .4), sai = t > E.esquece ? 1 - .55 * window01(t, E.esquece, fim + 9, .3, .1) : 1;
    OTIMA.forEach((a, i) => {
      const b = OTIMA[(i + 1) % n7], d = kmDe(a, b), u1 = clamp((feito - ac) / d), h = .014 + .05 * d / 2000; if (u1 > 0) {
        const solta = (a === "BA" || b === "BA") ? 1 - window01(t, E.esquece + .05, E.fimP8 + .2, .12, .22) : 1;
        if (solta > 0) poe(C[a].p, C[b].p, { h, u1, larg: 3.3 * Math.min(1.5, perto), cor: COR.verde, a: 1.15 * brilho * solta });
        cidade(a, [.7, 1, .5], (1.1 + .5 * pulse(t, o0 + oT, .4)) * (a === "BA" ? .4 + .6 * solta : 1), 54);
        if (u1 < 1) pt(noArco(C[a].p, C[b].p, u1, h), 150, [.75, 1, .6], 2.4);
        else { const s = ((t * 2600 + 0) % kmT) - ac; if (t > o0 + oT + .2 && s > 0 && s < d) pt(noArco(C[a].p, C[b].p, s / d, h), 90 * perto ** .5, [.8, 1, .7], 1.6 * solta * sai); }
      } ac += d;
    });
    const esq = window01(t, E.esquece + .05, E.fimP8 + .2, .12, .22);
    if (esq > 0) { const b = .6 + .4 * Math.sin(t * 12); coluna("BA", .11 * springStep(t - E.esquece, 2, .4), COR.brasa, 1.8 * esq * b, 4.5); cidade("BA", COR.brasa, 2.2 * esq * b, 110); }
    const volta = E.fimP8 + .12, pv = pulse(t, volta, .3); if (pv > .02) pt(esc(C.BA.p, 1.004), (60 + 420 * (1 - pv)) * perto ** .5, COR.verde, pv * 1.6, 1);
  }

  const espaco = window01(t, E.idade - .3, E.vinte, .6, .5);
  const let5 = clamp((t - E.caixeiro + .05) / .75), sai5 = 1 - smoothstep(E.limites - .1, E.limites + .35, t);
  return { cam: k3, fitas: new Float32Array(fitas), pontos: new Float32Array(pontos), lua: LUA, sol: SOL,
    nuvens: .42 + .5 * espaco - .25 * smoothstep(E.sempre, E.sempre + 1, t), fronteira: (.55 + .5 * smoothstep(E.vinte, E.passar, t)) * smoothstep(1200, 5200, c.dist), amanhecer: .10 + .9 * espaco,
    luz: lerp(.5, 1, smoothstep(1800, 4600, c.dist)) * (1 - .35 * window01(t, E.fora - .2, E.vez + .6, .4, .5)) * (1 - .45 * window01(t, E.caixeiro - .2, E.limites + .4, .3, .4)), letreiro: [-52.6, -11.2, 27, let5 * sai5 > 0 ? let5 * (sai5 > 0 ? 1 : 0) : 0], corLetreiro: [1.25 * sai5, 1.2 * sai5, 1.1 * sai5] };
}

// ---------- letras ----------
function texto(ctx, s, x, y, tam, { peso = 700, cor = CSS.branco, t = 9, t0 = 0, t1 = 1e9, alinha = "left", espaco = 0, sombra = 26 } = {}) {
  const sai = prog(t, t1 - .16, t1, ease.inCubic); if (t < t0 || sai >= 1) return 0;
  ctx.save(); ctx.font = `${peso} ${tam}px ${F}`; ctx.letterSpacing = `${espaco}px`; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic"; ctx.fillStyle = cor; ctx.shadowColor = "rgba(2,5,14,.95)"; ctx.shadowBlur = sombra;
  const w = ctx.measureText(s).width - espaco; let cx = alinha === "center" ? x - w / 2 : alinha === "right" ? x - w : x;
  const letras = [...s], passo = Math.min(.028, .28 / letras.length);
  ctx.globalAlpha = 1; let feito = "";
  for (const sb of [sombra, 0]) { ctx.shadowBlur = sb; feito = ""; if (t > t0 + letras.length * passo + .27) { ctx.globalAlpha = 1 - sai; ctx.fillText(s, cx, y - sai * tam * .22); continue; }
    letras.forEach((l, i) => { const p = prog(t, t0 + i * passo, t0 + i * passo + .26, ease.outQuint), px = cx + ctx.measureText(feito).width; feito += l; if (p <= 0) return; ctx.globalAlpha = p * (1 - sai) * (sb ? .8 : 1); ctx.fillText(l, px, y + (1 - p) * tam * .42 - sai * tam * .22); }); }
  ctx.restore(); return w;
}
function numero(ctx, s, x, y, tam, o = {}) {   // número que muda a cada quadro: algarismos em colunas fixas, sem tremer
  ctx.save(); ctx.font = `700 ${tam}px ${F}`; ctx.fillStyle = o.cor ?? CSS.branco; ctx.globalAlpha = o.a ?? 1; ctx.textAlign = "center"; ctx.shadowColor = "rgba(2,5,14,.95)"; ctx.shadowBlur = 26;
  const ld = ctx.measureText("0").width, lp = ctx.measureText(".").width * 1.1, ws = [...s].map((c) => (/\d/.test(c) ? ld : c === "." ? lp : ctx.measureText(c).width)), tot = ws.reduce((a, b) => a + b, 0); let cx = o.alinha === "center" ? x - tot / 2 : x - (s[0] === "1" ? ld * .1 : 0);
  const x0 = cx; for (const sb of [26, 0]) { ctx.shadowBlur = sb; cx = x0; [...s].forEach((c, i) => { ctx.fillText(c, cx + ws[i] / 2, y); cx += ws[i]; }); } ctx.restore(); return tot;
}
function rotulo(ctx, c, uf, nome, t, t0, t1, cor = CSS.branco, { dy = -150, dx = 0, tam = 58 } = {}) {
  const a = window01(t, t0, t1, .18, .16); if (a <= 0) return; const x = C[uf], p = projetar(c, esc(x.p, 1.004 + M.altura(x.lat, x.lon))); if (!p.v) return;
  const k = ease.outQuint(clamp((t - t0) / .35)); ctx.save(); ctx.globalAlpha = a; ctx.font = `700 ${tam}px ${F}`; ctx.letterSpacing = "2px"; const w = ctx.measureText(nome).width;
  const lx = clamp(p.x + dx, 70 + w / 2, 936 - w / 2), ly = p.y + dy * k; ctx.strokeStyle = cor; ctx.lineWidth = 3; ctx.shadowColor = "rgba(2,5,14,.95)"; ctx.shadowBlur = 18;
  ctx.beginPath(); ctx.moveTo(p.x, p.y + Math.sign(dy) * 16); ctx.lineTo(lx, dy > 0 ? ly - tam * .84 : ly + 14); ctx.moveTo(lx - w / 2 * k, ly + 14); ctx.lineTo(lx + w / 2 * k, ly + 14); ctx.stroke();
  ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.fillText(nome, lx, ly); ctx.restore();
}
function contornos(ctx, c, t, dist) {
  const a = smoothstep(16000, 9000, dist), g = smoothstep(E.vinte - .1, E.passar + .2, t) * .8;
  if (a <= 0) return; ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.lineJoin = "round";
  const traca = (ls, cor, larg, passo) => { ctx.strokeStyle = cor; ctx.lineWidth = larg; ctx.beginPath(); for (const l of ls) { let ant = false; for (let i = 0; i < l.length; i += (i + passo < l.length || i === l.length - 1 ? passo : l.length - 1 - i || 1)) { const p = projetar(c, l[i]); if (p.v && p.x > -300 && p.x < 1380 && p.y > -300 && p.y < 2220) { ant ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); ant = true; } else ant = false; } } ctx.stroke(); };
  traca(M.linhas.divisas, `rgba(120,170,235,${.30 * a * g})`, 1.5, 1); traca(M.linhas.brasil, `rgba(120,180,255,${.10 * a})`, 6, 1); traca(M.linhas.brasil, `rgba(165,210,255,${(.34 + .2 * g) * a})`, 2, 1);
  ctx.restore();
}
function veu(ctx, a, y1 = 620) { if (a <= 0) return; const g = ctx.createLinearGradient(0, 0, 0, y1); g.addColorStop(0, `rgba(3,7,18,${.80 * a})`); g.addColorStop(.55, `rgba(3,7,18,${.58 * a})`); g.addColorStop(1, "rgba(3,7,18,0)"); ctx.fillStyle = g; ctx.fillRect(0, 0, 1080, y1); }

export function desenhar(ctx, { t, kit, legenda }) {
  // desfoque de movimento: quanto mais a câmera anda neste quadro, mais subquadros
  const a = camera(cam(t)), b = camera(cam(t + 1 / 60)); let mov = 0;
  for (const q of [[-14, -52], [-3, -60], [-23, -46], [-8, -36]]) { const p = dir(...q), x = projetar(a, p), y = projetar(b, p); if (x.v && x.x > -200 && x.x < 1280 && x.y > -200 && x.y < 2120) mov = Math.max(mov, Math.hypot(x.x - y.x, x.y - y.y)); }
  const n = clamp(Math.ceil(mov / 2.6), 1, 16), sub = []; for (let i = 0; i < n; i++) sub.push(mundo(t + (n > 1 ? (i / n - .5) / 60 : 0)));
  const fl = pulse(t, E.vez + .02, .05);
  ctx.drawImage(M.desenhar(sub, { t, flash: fl * .7 }), 0, 0);
  const cc = cam(t), c = camera(cc);
  contornos(ctx, c, t, cc.dist);

  // 1
  const f1 = E.fimF1 + .12;
  veu(ctx, window01(t, -1, E.p2 + .1, .1, .3));
  texto(ctx, "TESTAR TODOS OS CAMINHOS", X, 318, 60, { peso: 600, cor: CSS.gelo, t, t0: -1, t1: E.p2, espaco: 3 });
  if (t < E.seis) { const r = mulberry32(Math.floor(t * 30) + 5), q = br(Math.floor((.2 + t) ** 5 * 4e6 + r() * 9e5)); numero(ctx, q, X, 452, 128); }
  texto(ctx, "6 BILHÕES DE ANOS", X, 462, 124, { t, t0: E.seis - .02, t1: E.p2 });
  texto(ctx, "a 1 bilhão de caminhos por segundo", X, 528, 46, { peso: 600, cor: CSS.gelo, t, t0: E.seis + .45, t1: E.idade - .12 });
  if (t > E.idade - .2 && t < E.p2 + .1) {   // duas barras na mesma escala: 6,4 e 4,5 bilhões de anos
    const s = 1 - prog(t, E.p2 - .1, E.p2 + .08), esq = X, larg = 840; ctx.save(); ctx.globalAlpha = s;
    const barra = (y, v, cor, t0, nome) => { const k = prog(t, t0, t0 + .5, ease.outQuint); if (k <= 0) return; ctx.fillStyle = cor; ctx.fillRect(esq, y, larg * v / 6.39 * k, 16); ctx.globalAlpha = s * k; ctx.font = `600 46px ${F}`; ctx.fillStyle = "#fff"; ctx.shadowColor = "rgba(2,5,14,.95)"; ctx.shadowBlur = 20; ctx.fillText(nome, esq, y + 66); ctx.shadowBlur = 0; };
    barra(508, 6.39, CSS.ouro, E.idade - .2, "testar tudo: 6,4 bilhões"); barra(606, 4.54, CSS.gelo, E.terra - .12, "idade da Terra: 4,5 bilhões"); ctx.restore();
  }
  // 2
  veu(ctx, window01(t, E.vinte - .2, E.rio + .2, .2, .3), 560);
  if (t > E.vinte - .25 && t < E.passar + .5) { const q = clamp(Math.floor((t - E.vinte + .25) / .03) + 1, 0, 27), s = 1 - prog(t, E.passar + .3, E.passar + .5), w = numero(ctx, String(q), X, 478, 210, { a: s, cor: CSS.ouro }); ctx.globalAlpha = 1; texto(ctx, "CAPITAIS", X + w + 28, 478, 150, { t, t0: E.vinte, t1: E.passar + .5 }); }
  texto(ctx, "PASSAR POR TODAS E VOLTAR", X, 360, 78, { t, t0: E.passar + .45, t1: E.rio + .1 });
  texto(ctx, "no menor caminho, em linha reta", X, 432, 56, { peso: 600, cor: CSS.ouro, t, t0: E.voltar - .1, t1: E.rio + .1 });
  // 3 e 4
  rotulo(ctx, c, "RJ", "RIO DE JANEIRO", t, E.rio - .05, G[0].t1 + .1, CSS.ouro, { dy: 130 });
  [["MG", "BELO HORIZONTE", -130], ["ES", "VITÓRIA", -130], ["SP", "SÃO PAULO", 120]].forEach(([uf, nome, dy]) => { const i = G.findIndex((g) => g.b === uf); rotulo(ctx, c, uf, nome, t, G[i].t1 - .22, uf === "SP" ? G[i + 1].t1 + .3 : G[i + 1].t1 - .2, CSS.ouro, { dy, tam: 54 }); });
  const gk = window01(t, E.sempre - .1, E.fimP4 + .55, .25, .25); veu(ctx, gk);
  if (gk > 0) {
    const km = G.reduce((s, g) => s + g.km * ease.inOutQuad(clamp((t - g.t0) / (g.t1 - g.t0))), 0), feitas = Math.min(27, 1 + G.filter((g) => t >= g.t1).length);
    texto(ctx, "SEMPRE A MAIS PRÓXIMA", X, 318, 60, { peso: 600, cor: CSS.ouro, t, t0: E.sempre - .05, t1: E.faltou });
    texto(ctx, "FALTARAM 7 CAPITAIS", X, 318, 66, { cor: CSS.brasa, t, t0: E.faltou + .05, t1: E.quatro });
    texto(ctx, "VOLTA COMPLETA, EM LINHA RETA", X, 318, 56, { peso: 600, cor: CSS.ouro, t, t0: E.quatro + .05, t1: E.fimP4 + .55 });
    numero(ctx, `${br(km)} km`, X, 462, 156, { a: gk });
    if (t < E.quatro) { ctx.save(); ctx.globalAlpha = gk; for (let i = 0; i < 27; i++) { const on = i < feitas; ctx.fillStyle = on ? CSS.ouro : t > E.faltou ? `rgba(255,106,74,${.6 + .4 * Math.sin(t * 11 - i * .7)})` : "rgba(169,203,242,.28)"; ctx.fillRect(X + i * 31.4, 502, 24, 14); } ctx.restore(); }
    texto(ctx, "4.118 km a mais que a melhor", X, 534, 60, { cor: CSS.brasa, t, t0: E.jogados - .02, t1: E.fimP4 + .55 });
  }
  rotulo(ctx, c, "AC", "RIO BRANCO, ACRE", t, E.acre + .05, E.bahia - .05, CSS.ouro, { dy: -170, tam: 62 });
  rotulo(ctx, c, "BA", "SALVADOR, BAHIA", t, E.bahia + .02, E.quatro + .1, CSS.brasa, { dy: 190, tam: 66 });
  // 5
  veu(ctx, window01(t, E.caixeiro - .3, E.limites, .3, .3) * .6, 520);
  texto(ctx, "PESQUISA OPERACIONAL", X, 330, 80, { cor: CSS.verde, t, t0: E.operacional - .25, t1: E.caixeiro + .25, espaco: 2 });
  texto(ctx, "passar por todos e voltar", X, 330, 76, { t, t0: E.caixeiro + .3, t1: E.limites - .05 });
  texto(ctx, "no menor caminho", X, 402, 62, { peso: 600, cor: CSS.gelo, t, t0: E.caixeiro + .5, t1: E.limites - .05 });
  // 6
  const s6 = window01(t, E.limites - .1, E.fora + .05, .2, .2); veu(ctx, Math.max(s6, window01(t, E.fora - .2, E.melhor + .1, .2, .3)), 700);
  texto(ctx, "LIMITE", X, 366, 130, { cor: CSS.branco, t, t0: E.limites - .02, t1: E.liga + .2, espaco: 8 });
  texto(ctx, "o mínimo que dá pra rodar", X, 436, 56, { peso: 600, cor: CSS.gelo, t, t0: E.limites + .2, t1: E.liga + .2 });
  const b6 = window01(t, E.liga + .25, E.fora + .02, .2, .18);
  if (b6 > 0) {
    const alvo = ease.outCubic(clamp((t - E.roda + .1) / (E.dezesseis + .35 - E.roda))), v = lerp(kmDe("AC", "BA"), 16031, alvo), esq = X, larg = 840, esc6 = larg / 17000; ctx.save(); ctx.globalAlpha = b6; ctx.fillStyle = CSS.brasa; ctx.fillRect(esq, 440, v * esc6, 18);
    const g = ease.outQuint(clamp((t - E.existe) / .5)); if (g > 0) { ctx.fillStyle = CSS.verde; ctx.fillRect(esq, 606, 14200 * esc6 * g, 18); } ctx.restore();
    texto(ctx, "COM ACRE–BAHIA, NO MÍNIMO", esq, 300, 52, { peso: 600, cor: CSS.brasa, t, t0: E.liga + .25, t1: E.fora, espaco: 1 }); numero(ctx, `${br(v)} km`, esq, 416, 124, { a: b6 });
    texto(ctx, "JÁ EXISTE UMA DE 14.200 km", esq, 586, 72, { cor: CSS.verde, t, t0: E.existe - .02, t1: E.fora });
  }
  const fora7 = Math.max(E.vez + .75, E.melhor + .05);
  const q7 = window01(t, E.quinze - .15, fora7, .2, .25);
  if (q7 > 0) { texto(ctx, "FORA, SEM TESTAR", X, 318, 62, { peso: 600, cor: CSS.brasa, t, t0: E.quinze - .1, t1: fora7, espaco: 3 }); const n2 = "15.511.210.043.330.985.984.000.000"; texto(ctx, n2, X, 410, 66, { t, t0: E.quinze, t1: fora7 }); texto(ctx, "caminhos", X, 484, 58, { peso: 600, cor: CSS.gelo, t, t0: E.quinze + .3, t1: fora7 });
    const risco = prog(t, E.vez, E.vez + .16, ease.outCubic); if (risco > 0) { ctx.save(); ctx.globalAlpha = 1 - prog(t, fora7 - .16, fora7, ease.inCubic); ctx.strokeStyle = "#FF6A4A"; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(X - 12, 394); ctx.lineTo(X - 12 + 856 * risco, 380); ctx.stroke(); ctx.restore(); } }
  // 7
  const s7 = window01(t, E.melhor, E.manda + .1, .25, .25); veu(ctx, s7);
  if (s7 > 0) {
    texto(ctx, "A MELHOR VOLTA", X, 318, 62, { peso: 600, cor: CSS.verde, t, t0: E.melhor + .35, t1: E.manda + .1, espaco: 3 });
    const k = ease.inOutCubic(clamp((t - E.melhor + .1) / (E.segundo + .25 - E.melhor))); if (t > E.melhor + .35) numero(ctx, `${br(13791 * k)} km`, X, 468, 172, { a: window01(t, E.melhor + .35, E.manda + .1, .2, .2) });
    texto(ctx, "em linha reta, achada em 0,1 segundo", X, 536, 52, { peso: 600, cor: CSS.gelo, t, t0: E.segundo, t1: E.manda + .1 });
  }
  // 8
  rotulo(ctx, c, "BA", "ESQUECEU SALVADOR?", t, E.esquece + .1, E.fimP8 + .15, CSS.brasa, { dy: 190, dx: -190, tam: 76 });
  if (t > E.fimP8) { const p = E.fimP8 + .15; veu(ctx, prog(t, p, p + .3), 620); texto(ctx, "PO PARA TODOS", X, 400, 112, { t, t0: p, espaco: 4 }); texto(ctx, "Pesquisa Operacional no dia a dia", X, 468, 50, { peso: 600, cor: CSS.verde, t, t0: p + .2 }); }

  marca(ctx, { ...kit, imagens: { logo } }, { x: 64, y: 176, tam: 76, opacidade: .85 });
  legendaPadrao(ctx, legenda, t, { y: 1440, tam: 74, estilo: (g, txt, w, k) => { g.font = `700 74px ${F}`; g.globalAlpha = k; g.translate(0, (1 - k) * 14); g.shadowColor = "rgba(2,5,14,1)"; g.shadowBlur = 26; g.lineWidth = 8; g.strokeStyle = "rgba(4,9,22,.75)"; g.lineJoin = "round"; g.strokeText(txt, 0, 0); g.fillStyle = "#fff"; g.fillText(txt, 0, 0); } });
}
