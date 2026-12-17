// O mapa da entrega do Seu Zé: a padaria e três casas, com a distância em quarteirões. { modo: "mapa" | "voltas" | "conta", x, y, escala }
// mapa: { distancias: { em }, rota: { em, ordem: ["bia", "cida", "leo"], seg: 1.4 } } o Zé anda a volta e o placar soma
// voltas: { marcos: [um por volta] } as três voltas possíveis, lado a lado · conta: { marcos: [um por linha] } casas × voltas possíveis
import { P } from "../paleta.mjs";
import { caixa, elipse, poli, texto, traco, surge, entra, FONTE } from "../desenho.mjs";
import { prog, ease, lerp, clamp } from "../../util.mjs";
import { desenharFigurante } from "./fila.mjs";
const T = FONTE.titulo;
export const LUGAR = { padaria: [-350, 230], bia: [-210, -210], cida: [290, -230], leo: [370, 220] };
export const QUARTEIROES = { "padaria-bia": 2, "padaria-cida": 5, "padaria-leo": 4, "bia-cida": 4, "bia-leo": 5, "cida-leo": 2 };
const LIGACOES = Object.keys(QUARTEIROES).map((k) => k.split("-"));
export const dist = (a, b) => QUARTEIROES[`${a}-${b}`] ?? QUARTEIROES[`${b}-${a}`];
export const volta = (ordem) => ["padaria", ...ordem, "padaria"];
export const tamanhoDaVolta = (ordem) => volta(ordem).slice(1).reduce((s, b, i) => s + dist(volta(ordem)[i], b), 0);
export const VOLTAS = [["bia", "cida", "leo"], ["bia", "leo", "cida"], ["cida", "bia", "leo"]];
export const voltasPossiveis = (n) => Array.from({ length: n }, (_, i) => i + 1).reduce((a, b) => a * b, 1) / 2;
const COR = { bia: "amarelo", leo: "verde", cida: "rosa" }, NOME = { bia: "Bia", leo: "Léo", cida: "Cida" };

function casa(ctx, q, x, y, e) {   // base em (x, y)
  ctx.save(); ctx.translate(x, y); ctx.scale(e, e); elipse(ctx, 0, 2, 120, 16, P.sombra);
  if (q === "padaria") { caixa(ctx, -104, -150, 208, 150, 10, P.parede); caixa(ctx, -84, -78, 96, 78, 8, P.janela); for (const [a, b] of [[-60, -26], [-24, -26], [-42, -48]]) { elipse(ctx, a, b, 19, 11, P.massa); } caixa(ctx, 30, -90, 54, 90, 8, P.madeiraEscura); const w = 232 / 6; for (let i = 0; i < 6; i++) caixa(ctx, -116 + i * w, -134, w, 44, [0, 0, 16, 16], i % 2 ? P.branco : P.vermelho); caixa(ctx, -112, -196, 224, 58, 14, P.marinho); texto(ctx, "PADARIA", 0, -165, { tam: 38, cor: P.amarelo, fonte: T, max: 200 }); }
  else { caixa(ctx, -84, -116, 168, 116, 8, P.creme); poli(ctx, [[-108, -108], [0, -200], [108, -108]], P[COR[q]]); caixa(ctx, 14, -78, 48, 78, 8, P.madeiraEscura); caixa(ctx, -62, -80, 54, 46, 8, P.ceuClaro); traco(ctx, [[-35, -80], [-35, -34]], 5, P.branco); }
  ctx.restore();
}
const ponto = (a, b, k) => [lerp(LUGAR[a][0], LUGAR[b][0], k), lerp(LUGAR[a][1], LUGAR[b][1], k)];
function rua(ctx, a, b, larg = 44) { traco(ctx, [LUGAR[a], LUGAR[b]], larg + 10, P.calcada); traco(ctx, [LUGAR[a], LUGAR[b]], larg, P.asfalto); ctx.save(); ctx.setLineDash([22, 26]); traco(ctx, [LUGAR[a], LUGAR[b]], 5, P.faixa); ctx.restore(); }
const chip = (ctx, s, [x, y], k, cor = "branco") => surge(ctx, x, y, k, () => { elipse(ctx, 0, 0, 47, 47, P.marinho); elipse(ctx, 0, 0, 40, 40, P[cor]); texto(ctx, String(s), 0, 3, { tam: 56, cor: P.marinho, fonte: T }); });
const arvore = (ctx, x, y, e) => { caixa(ctx, x - 7 * e, y - 30 * e, 14 * e, 34 * e, 4, P.madeira); for (const [a, b, r] of [[-20, -44, 26], [20, -44, 26], [0, -68, 30]]) elipse(ctx, x + a * e, y + b * e, r * e, r * e, P.morro); };
// As diagonais se cruzam no meio: o número fica mais perto de uma das pontas.
const ONDE = { "padaria-cida": 0.36, "bia-leo": 0.3 };

const MODOS = {
  mapa(ctx, o, lt, t) {
    caixa(ctx, -490, -440, 980, 800, 60, P.verdeSuave); for (const [x, y, e] of [[-420, -60, 1], [-60, -330, 0.9], [40, 290, 1], [440, -20, 1], [100, -300, 0.8], [-420, -330, 0.9], [150, 20, 0.8], [-150, 110, 0.8]]) arvore(ctx, x, y, e);
    for (const [a, b] of LIGACOES) rua(ctx, a, b);
    const r = o.rota, seg = r?.seg ?? 1.5, v = r ? volta(r.ordem) : [], n = r ? clamp((lt - r.t) / seg, 0, v.length - 1) : 0; let soma = 0;
    for (let i = 0; i < Math.ceil(n); i++) { const k = ease.inOutQuad(clamp(n - i)); traco(ctx, [LUGAR[v[i]], ponto(v[i], v[i + 1], k)], 30, P.amarelo); if (k > 0.98) soma += dist(v[i], v[i + 1]); }
    const kd = o.distancias?.t ?? -1; LIGACOES.forEach(([a, b], i) => { const usada = r && v.some((x, j) => j < Math.ceil(n) && ((x === a && v[j + 1] === b) || (x === b && v[j + 1] === a))); chip(ctx, dist(a, b), ponto(a, b, ONDE[`${a}-${b}`] ?? 0.5), entra(lt, kd + i * 0.22), usada ? "amarelo" : "branco"); });
    for (const q of ["bia", "cida", "leo", "padaria"]) { const [x, y] = LUGAR[q]; casa(ctx, q, x, y + 30, 0.92); }
    for (const q of ["bia", "cida", "leo"]) { const [x, y] = LUGAR[q], i = r ? r.ordem.indexOf(q) : -1, chegou = r && n >= i + 1; desenharFigurante(ctx, q, { x: x + (x < 0 ? -96 : 96), y: y + 42, escala: 0.3, olha: x < 0 ? 0.5 : -0.5, pose: chegou ? "comemora" : "acenar", humor: chegou ? "rindo" : "feliz" }, lt, t); }
    if (r) { const i = Math.min(v.length - 2, Math.floor(n)), k = ease.inOutQuad(clamp(n - i)), [x, y] = ponto(v[i], v[i + 1], k), dir = Math.sign(LUGAR[v[i + 1]][0] - LUGAR[v[i]][0]) || 1, anda = k > 0.02 && k < 0.98, perto = (i === 0 ? 1 - k : i === v.length - 2 ? k : 0) ** 4; desenharFigurante(ctx, "ze", { x: x + 76 * perto, y: y + 34 + 78 * perto, escala: 0.38, olha: dir * 0.7, anda: anda ? dir : 0, humor: "feliz", pose: "segurar" }, lt, t);
      surge(ctx, 0, 440, entra(lt, r.t - 0.3), () => { const fim = n >= v.length - 1; caixa(ctx, -340, -66, 680, 132, 44, fim ? P.amarelo : P.marinho); texto(ctx, `${soma} quarteirões`, 0, 4, { tam: 74, cor: fim ? P.marinho : P.amarelo, fonte: T, max: 620 }); }); }
    else if (o.ze !== false) desenharFigurante(ctx, "ze", { x: LUGAR.padaria[0] + 76, y: LUGAR.padaria[1] + 112, escala: 0.35, olha: 0.5, pose: "segurar", humor: "duvida" }, lt, t);
  },
  voltas(ctx, o, lt) {
    VOLTAS.forEach((v, i) => surge(ctx, (i - 1) * 326, 0, entra(lt, o.marcos[i]), () => {
      const n = tamanhoDaVolta(v), bom = i === 0; caixa(ctx, -150, -132, 308, 296, 34, P.sombra); caixa(ctx, -154, -140, 308, 296, 34, bom ? P.amarelo : P.branco);
      ctx.save(); ctx.translate(-4, -48); ctx.scale(0.27, 0.27); for (const [a, b] of LIGACOES) traco(ctx, [LUGAR[a], LUGAR[b]], 12, bom ? P.recheio : P.metal); const c = volta(v); for (let j = 0; j < c.length - 1; j++) traco(ctx, [LUGAR[c[j]], LUGAR[c[j + 1]]], 34, bom ? P.verde : P.vermelho); for (const [q, p] of Object.entries(LUGAR)) elipse(ctx, p[0], p[1], 54, 54, q === "padaria" ? P.vermelho : P.marinho); ctx.restore();
      texto(ctx, String(n), 0, 96, { tam: 92, cor: bom ? P.marinho : P.vermelho, fonte: T });
    }));
  },
  conta(ctx, o, lt) {
    [3, 5, 10].forEach((n, i) => surge(ctx, 0, i * 196, entra(lt, o.marcos[i]), () => {
      const muitas = n === 10, v = Math.round(voltasPossiveis(n) * (muitas ? prog(lt, o.marcos[i] + 0.2, o.marcos[i] + 1.8, ease.outCubic) : 1)); caixa(ctx, -452, -74, 920, 168, 36, P.sombra); caixa(ctx, -460, -84, 920, 168, 36, muitas ? P.amarelo : P.branco);
      caixa(ctx, -440, -64, 250, 128, 28, P.azulEscuro); texto(ctx, String(n), -380, 4, { tam: 76, cor: P.amarelo, fonte: T, max: 104 }); texto(ctx, "casas", -260, 8, { tam: 38, cor: P.branco });
      texto(ctx, v.toLocaleString("pt-BR"), 130, -14, { tam: muitas ? 104 : 92, cor: muitas ? P.vermelho : P.marinho, fonte: T, max: 600 }); texto(ctx, "voltas possíveis", 130, 54, { tam: 38, cor: muitas ? P.marinho : P.asfalto });
    }));
  },
};
export function desenhar(ctx, o, lt, t) { ctx.save(); ctx.translate(o.x ?? 540, o.y ?? 960); ctx.scale(o.escala ?? 1, o.escala ?? 1); MODOS[o.modo](ctx, o, lt, t); ctx.restore(); }
