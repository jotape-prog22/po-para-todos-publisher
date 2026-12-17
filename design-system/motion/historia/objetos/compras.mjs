// A lista do Léo e os três mercados (cobertura de conjuntos). { modo: "lista" | "sacola" | "letreiro" | "conjuntos" | "soma", x, y, escala, … }
// lista: { tem: ["arroz", …] (riscados), selo: "4 de 6" } · sacola: { cor, nome, itens: [...], giro } · conjuntos: os seis itens em fila e o laço de cada mercado { sem: "mercadao" }
import { P } from "../paleta.mjs";
import { caixa, elipse, poli, texto, traco, FONTE } from "../desenho.mjs";
import { grao } from "./panela.mjs";
export const LISTA = ["arroz", "feijão", "ovo", "café", "queijo", "fruta"];
export const MERCADOS = { mercadao: { nome: "MERCADÃO", cor: "vermelho", itens: ["arroz", "ovo", "café", "queijo"] }, azul: { nome: "MERCADO AZUL", cor: "azul", itens: ["arroz", "feijão", "ovo"] }, verde: { nome: "MERCADO VERDE", cor: "verde", itens: ["café", "queijo", "fruta"] } };
const saco = (ctx, cor, dobra) => { caixa(ctx, -38, -44, 76, 92, 14, P[cor]); poli(ctx, [[-38, -32], [38, -32], [30, -56], [-30, -56]], P[dobra]); };
const ICONE = {
  arroz(ctx) { saco(ctx, "creme", "areia"); caixa(ctx, -30, -14, 60, 40, 8, P.azul); for (const [x, y] of [[-14, 0], [4, 8], [14, -4], [-4, 14]]) elipse(ctx, x, y, 8, 4, P.branco, x); },
  "feijão"(ctx) { saco(ctx, "laranja", "massaEscura"); caixa(ctx, -30, -14, 60, 44, 8, P.creme); grao(ctx, -10, 4, 0.42, 0.3); grao(ctx, 12, 14, 0.42, -0.5); },
  ovo(ctx) { for (const [x, y, c] of [[-22, 2, "creme"], [22, 2, "branco"], [0, -16, "areia"]]) { elipse(ctx, x, y, 21, 27, P[c]); elipse(ctx, x - 6, y - 9, 6, 8, P.branco); } poli(ctx, [[-52, 12], [52, 12], [42, 46], [-42, 46]], P.metalEscuro); for (const x of [-26, 0, 26]) elipse(ctx, x, 12, 13, 9, P.metal); },
  "café"(ctx) { saco(ctx, "feijao", "tinta"); caixa(ctx, -30, -12, 60, 40, 8, P.recheio); for (const [x, g] of [[-10, 0.5], [12, -0.4]]) { elipse(ctx, x, 8, 11, 15, P.madeiraEscura, g); traco(ctx, [[x - 3, -2], [x + 3, 18]], 3, P.feijao); } },
  queijo(ctx) { poli(ctx, [[-50, 6], [34, -38], [50, 6]], P.recheio); caixa(ctx, -50, 4, 100, 42, 6, P.amarelo); for (const [x, y, r] of [[-26, 24, 9], [4, 34, 7], [26, 20, 10], [18, -12, 6]]) elipse(ctx, x, y, r, r * 0.85, P.massa); },
  fruta(ctx) { elipse(ctx, -16, 10, 30, 30, P.vermelho); elipse(ctx, -24, 0, 8, 6, P.rosa); traco(ctx, [[-16, -18], [-10, -34]], 6, P.madeiraEscura); elipse(ctx, 2, -30, 15, 7, P.alface, -0.4); ctx.strokeStyle = P.amarelo; ctx.lineWidth = 22; ctx.lineCap = "round"; ctx.beginPath(); ctx.arc(10, -22, 52, 0.35, 1.35); ctx.stroke(); },
};
export function itemDe(ctx, nome, x, y, e = 1) { ctx.save(); ctx.translate(x, y); ctx.scale(e, e); ICONE[nome](ctx); ctx.restore(); }
const visto = (ctx, x, y, e = 1) => { ctx.save(); ctx.translate(x, y); ctx.scale(e, e); elipse(ctx, 0, 0, 27, 27, P.verde); traco(ctx, [[-12, 1], [-3, 11], [13, -10]], 8, P.branco); ctx.restore(); };

const MODOS = {
  lista(ctx, o) {
    const alt = 84, h = alt * 6 + 108, w = 350;
    caixa(ctx, -w / 2 + 8, 12, w, h, 12, P.sombra); caixa(ctx, -w / 2, 0, w, h, 12, P.branco); caixa(ctx, -w / 2, 0, w, 76, [12, 12, 0, 0], P.recheio); texto(ctx, "LISTA", 0, 40, { tam: 46, cor: P.marinho, fonte: FONTE.titulo });
    LISTA.forEach((n, i) => {
      const y = 76 + alt * (i + 0.5) + 10, tem = !o.tem || o.tem.includes(n); traco(ctx, [[-w / 2 + 20, y + alt / 2], [w / 2 - 20, y + alt / 2]], 3, P.ceuClaro);
      itemDe(ctx, n, -120, y, 0.66); texto(ctx, n, -66, y + 2, { tam: 46, cor: o.tem && !tem ? P.vermelho : P.tinta, alinha: "left" });
      if (o.tem) { if (tem) visto(ctx, 136, y, 0.9); else { elipse(ctx, 136, y, 25, 25, P.vermelho); for (const l of [-1, 1]) traco(ctx, [[136 - 9 * l, y - 9], [136 + 9 * l, y + 9]], 7, P.branco); } }
    });
    if (o.selo) { ctx.save(); ctx.translate(o.selo_x ?? 20, o.selo_y ?? h + 4); ctx.rotate(-0.06); caixa(ctx, -150, -50, 300, 100, 24, P.vermelho); texto(ctx, o.selo, 0, 3, { tam: 62, cor: P.branco, fonte: FONTE.titulo }); ctx.restore(); }
  },
  sacola(ctx, o) {   // pendurada pela alça em (0, 0)
    const m = MERCADOS[o.mercado ?? "mercadao"], its = o.itens ?? m.itens; ctx.rotate(((o.giro ?? 0) * Math.PI) / 180);
    for (const x of [-34, 34]) { ctx.strokeStyle = P[m.cor]; ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(x - 16, 74); ctx.quadraticCurveTo(x * 0.4, -14, x * 0.2, 0); ctx.stroke(); }
    its.forEach((n, i) => itemDe(ctx, n, (i - (its.length - 1) / 2) * (190 / Math.max(3, its.length)), 62 - (i % 2) * 14, 0.8));
    poli(ctx, [[-112, 76], [112, 76], [96, 268], [-96, 268]], P[m.cor]); ctx.save(); ctx.globalAlpha *= 0.18; poli(ctx, [[-112, 76], [-70, 76], [-66, 268], [-96, 268]], P.marinho); ctx.restore();
    caixa(ctx, -82, 120, 164, 92, 18, P.branco); const [a, b] = m.nome.split(" "); if (b) { texto(ctx, a, 0, 148, { tam: 28, cor: P.tinta, fonte: FONTE.titulo, max: 146 }); texto(ctx, b, 0, 184, { tam: 40, cor: P[m.cor], fonte: FONTE.titulo, max: 146 }); } else texto(ctx, a, 0, 168, { tam: 40, cor: P[m.cor], fonte: FONTE.titulo, max: 150 });
  },
  conjuntos(ctx, o) {   // feijão | arroz, ovo | café, queijo | fruta: cada mercado é um trecho da fila
    const ordem = ["feijão", "arroz", "ovo", "café", "queijo", "fruta"], d = 156, x = (i) => (i - 2.5) * d;
    const laco = (i, j, cor, fora, tr) => { ctx.strokeStyle = P[cor]; ctx.lineWidth = 12; if (tr) ctx.setLineDash([26, 18]); ctx.beginPath(); ctx.roundRect(x(i) - 74 - fora, -84 - fora, x(j) - x(i) + 148 + fora * 2, 168 + fora * 2, 70); ctx.stroke(); ctx.setLineDash([]); };
    caixa(ctx, x(0) - 70, -80, 2 * d + 140, 160, 64, P.ceuClaro); caixa(ctx, x(3) - 70, -80, 2 * d + 140, 160, 64, P.verdeSuave);
    laco(0, 2, "azul", 0); laco(3, 5, "verde", 0); ordem.forEach((n, i) => itemDe(ctx, n, x(i), 0, 1.08));
    laco(1, 4, "vermelho", 26, true);
    for (const [cx, cor, s] of [[x(1), "azul", "AZUL"], [x(4), "verde", "VERDE"]]) { caixa(ctx, cx - 120, 122, 240, 66, 22, P[cor]); texto(ctx, s, cx, 157, { tam: 42, cor: P.branco, fonte: FONTE.titulo }); }
    caixa(ctx, -150, -176, 300, 66, 22, P.vermelho); texto(ctx, "MERCADÃO", 0, -141, { tam: 42, cor: P.branco, fonte: FONTE.titulo });
  },
  soma(ctx) {
    for (const [cx, m] of [[-250, "azul"], [170, "verde"]]) { ctx.save(); ctx.translate(cx, 0); ctx.scale(1.15, 1.15); MODOS.sacola(ctx, { mercado: m }); ctx.restore(); }
    texto(ctx, "+", -40, 190, { tam: 130, cor: P.branco, fonte: FONTE.titulo });
    ctx.save(); ctx.translate(404, 150); ctx.rotate(0.08); elipse(ctx, 0, 0, 112, 112, P.amarelo); texto(ctx, "6 de 6", 0, 4, { tam: 58, cor: P.marinho, fonte: FONTE.titulo, max: 196 }); ctx.restore();
  },
};
export function desenhar(ctx, o, lt, t) { ctx.save(); ctx.translate(o.x ?? 540, o.y ?? 700); ctx.rotate(o.modo === "lista" ? ((o.giro ?? 0) * Math.PI) / 180 : 0); ctx.scale(o.escala ?? 1, o.escala ?? 1); MODOS[o.modo](ctx, o, lt, t); ctx.restore(); }
