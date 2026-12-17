// A fila da padaria, com figurantes. Fila em U: a ponta é atendida no balcão (x = 250) e o rabo passa na frente dele, até o Léo.
// { atras: 3 (perto do balcão), frente: 5 (rabo da fila, à direita), marcos: [tempos em que alguém leva o pacote e sai],
//   desde: 1 (pula o lugar do balcão, quando ali está alguém do elenco), desistem: { em } (quem espera atrás vai embora), esvazia: { em, passo } (o rabo anda, um a um), balcao: true (desenha o Zé e o balcão atrás da fila; use opcoes.balcao: false), opcoes (do balcão), ze: {…} }
import { P } from "../paleta.mjs";
import { caixa, elipse, poli, traco } from "../desenho.mjs";
import { ELENCO } from "../elenco.mjs";
import { desenharPersonagem } from "../personagem.mjs";
import { hash, lerp, prog, ease } from "../../util.mjs";
import { frente as balcaoDaPadaria } from "../cenarios/padaria.mjs";

// Figurantes: o mesmo boneco do elenco com outras roupas, cabelos e alturas. Sem o desenho da marca no peito (só o elenco usa).
const PELES = [ELENCO.leo, ELENCO.bia, ELENCO.ze, ELENCO.cida];
const ROUPAS = [["azul", "azulEscuro"], ["laranja", "massaEscura"], ["roxo", "azulEscuro"], ["verdeSuave", "morro"], ["rosa", "tomate"], ["ceu", "azul"], ["creme", "areia"], ["tomate", "vermelho"], ["morro", "verde"]];
const CABELOS = [["cacheado", "feijao", "madeiraEscura"], ["coque", "massaEscura", "massa"], ["bone", "feijao", "madeira"], ["careca", "tinta", "tinta"], ["cacheado", "tinta", "asfalto"], ["coque", "feijao", "madeiraEscura"], ["bone", "tinta", "asfalto"]];
const BONES = [["azulEscuro", "marinho"], ["laranja", "massaEscura"], ["roxo", "marinho"], ["amarelo", "laranja"]];
export function figurante(i) {
  const pele = PELES[(i * 3 + 1) % 4], [r, rs] = ROUPAS[(i * 4 + 2) % 9], [estilo, c, l] = CABELOS[(i * 3) % 7], [b, ba] = BONES[i % 4];
  return {
    nome: "F" + i, pele: pele.pele, peleSombra: pele.peleSombra, bochecha: pele.bochecha,
    cabelo: { estilo, cor: P[c], luz: P[l], bone: P[b], aba: P[ba] }, bigode: estilo === "careca" && i % 2 ? P.feijao : null, oculos: i % 5 === 2 ? P.tinta : null, brinco: estilo === "coque" ? P.amarelo : null,
    roupa: { estilo: estilo === "coque" && i % 2 ? "vestido" : "camiseta", cor: P[r], sombra: P[rs], detalhe: estilo === "coque" && i % 2 ? P.branco : P[r] },
    calca: [P.marinho, P.asfalto, P.azulEscuro, P.madeiraEscura][i % 4], sapato: i % 2 ? P.branco : P.tinta, altura: 0.86 + hash(i, 5) * 0.14, largura: 0.84 + hash(i, 8) * 0.28,
  };
}
// Um figurante parado ou andando (anda: −1, 0 ou 1), sem precisar de "acoes".
export function desenharFigurante(ctx, i, { x, y, escala = 1, olha = 0.6, pose = "parado", humor = "neutro", anda = 0 }, lt, t) {
  const m = anda ? { x: x - anda, y, escala, olha, pose, humor, acoes: [{ t: lt - 0.5, dur: 1, x: x + anda }] } : { x, y, escala, olha, pose, humor };
  desenharPersonagem(ctx, typeof i === "string" ? ELENCO[i] : figurante(i), m, lt, t, 0);
}
export function pacote(ctx, x, y, e = 1, giro = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(e, e); ctx.rotate(giro);
  for (const [k, g] of [[-22, -0.2], [18, 0.14]]) { ctx.save(); ctx.translate(k, -60); ctx.rotate(g); caixa(ctx, -16, -62, 32, 100, 16, P.massa); for (const j of [-42, -18]) traco(ctx, [[-7, j], [7, j + 9]], 5, P.recheio); ctx.restore(); }
  poli(ctx, [[-54, -56], [-36, -68], [-18, -56], [0, -68], [18, -56], [36, -68], [54, -56], [48, 62], [-48, 62]], P.madeiraClara); poli(ctx, [[-54, -56], [-36, -68], [-28, -60], [-30, 62], [-48, 62]], P.madeira);
  elipse(ctx, 10, 8, 20, 15, P.recheio); ctx.restore();
}

const HUMOR = ["neutro", "cansado", "feliz", "duvida", "neutro", "irritado", "cansado"], POSE = ["parado", "celular", "cintura", "parado", "bracos", "parado", "cintura"];
export function desenhar(ctx, o, lt, t) {
  if (o.balcao) { desenharPersonagem(ctx, ELENCO.ze, { x: 770, y: 1535, pose: "cintura", humor: "feliz", olha: -0.6, ...o.ze }, lt, t, 0); balcaoDaPadaria(ctx, t, o.opcoes ?? {}, lt); }
  const saidas = o.marcos ?? [], dur = o.passo ?? 0.55, atras = o.atras ?? 3, e = o.escala ?? 1.08;
  const A = saidas.reduce((s, x) => s + prog(lt, x + 0.1, x + 0.1 + dur, ease.inOutQuad), 0), andando = saidas.some((x) => lt > x + 0.14 && lt < x + 0.06 + dur) ? 1 : 0;
  // quem ainda espera, de trás para a frente da fila
  for (let i = atras + saidas.length - 1; i >= Math.max(o.desde ?? 0, saidas.filter((x) => lt >= x).length); i--) {
    const s = i - A; if (s > atras + 0.6) continue;
    const foge = o.desistem ? Math.max(0, lt - o.desistem.t - (atras - 1 - i) * 0.18) * 520 : 0;
    desenharFigurante(ctx, i + (o.semente ?? 0), foge ? { x: 250 - s * 205 - foge, y: 1566, escala: e, olha: -0.7, anda: -1, humor: "irritado" } : { x: 250 - s * 205, y: 1560 + Math.min(1, s) * 6, escala: e, olha: 0.7, anda: andando, pose: s < 0.4 ? "parado" : POSE[i % 7], humor: s < 0.4 ? "feliz" : HUMOR[i % 7] }, lt, t);
  }
  // quem já foi atendido passa na frente do balcão com o pacote
  saidas.forEach((x, i) => {
    if (lt < x) return;
    const k = (lt - x) / (o.saida ?? 1.5), px = 250 + k * 1250; if (k > 1) return;
    desenharFigurante(ctx, i + (o.semente ?? 0), { x: px, y: 1640, escala: e, olha: 0.8, anda: 1, pose: "segurar", humor: "feliz" }, lt, t);
    pacote(ctx, px + 14, 1640 - 318 * e + Math.abs(Math.sin(lt * 15)) * 8, 1.05, Math.sin(lt * 15) * 0.05);
  });
  // o rabo da fila, em primeiro plano, virado para a esquerda
  const n = o.frente ?? 0;
  for (let i = 0; i < n; i++) {
    const t0 = o.esvazia ? o.esvazia.t + i * (o.esvazia.passo ?? 0.2) : 99, k = prog(lt, t0, t0 + 0.9 + i * 0.16, ease.inQuad), x0 = (o.x ?? 590) - (n - 1 - i) * 205; if (k >= 1) continue;
    desenharFigurante(ctx, i + 9 + (o.semente ?? 0), { x: lerp(x0, -420, k), y: 1765 + (i % 2) * 14, escala: 1.12, olha: -0.7, anda: k > 0 ? -1 : 0, pose: POSE[(i + 3) % 7], humor: HUMOR[(i + 4) % 7] }, lt, t);
  }
}
