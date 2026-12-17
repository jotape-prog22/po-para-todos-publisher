// As metas do Léo: { modo: "lista" | "pilha" | "conta", x, y, escala }. As horas ficam aqui: lista, pilha e conta usam as mesmas.
import { P } from "../paleta.mjs";
import { caixa, elipse, texto, traco, FONTE } from "../desenho.mjs";
export const METAS = [["dormir", 8, "azulEscuro"], ["estudar", 8, "verde"], ["academia", 2, "laranja"], ["ler", 2, "roxo"], ["curso", 2, "rosa"], ["cozinhar", 2, "massaEscura"], ["amigos", 3, "vermelho"], ["série", 2, "azul"]];
export const HORAS = METAS.reduce((s, m) => s + m[1], 0), DIA = 24;
const M = {
  lista(ctx) {
    const alt = 84, w = 520, h = 110 + alt * METAS.length + 26;
    caixa(ctx, -w / 2 + 10, 14, w, h, 26, P.sombra); caixa(ctx, -w / 2, 0, w, h, 26, P.branco); caixa(ctx, -w / 2, 0, w, 102, [26, 26, 0, 0], P.vermelho); texto(ctx, "TODO DIA", 0, 54, { tam: 66, cor: P.branco, fonte: FONTE.titulo });
    for (let i = 0; i < 8; i++) { elipse(ctx, -w / 2 + 48 + i * 61, 14, 9, 9, P.marinho); traco(ctx, [[-w / 2 + 48 + i * 61, -26], [-w / 2 + 48 + i * 61, 12]], 9, P.metalEscuro); }
    METAS.forEach(([n, v, cor], i) => { const y = 110 + alt * (i + 0.5); if (i) traco(ctx, [[-w / 2 + 24, y - alt / 2], [w / 2 - 24, y - alt / 2]], 3, P.ceuClaro); caixa(ctx, -w / 2 + 28, y - 22, 44, 44, 10, P[cor]); texto(ctx, n, -w / 2 + 92, y + 2, { tam: 54, cor: P.tinta, alinha: "left" }); texto(ctx, `${v} h`, w / 2 - 34, y + 2, { tam: 54, cor: P.tinta, fonte: FONTE.titulo, alinha: "right" }); });
  },
  pilha(ctx, o) {   // o dia é uma caixa de 24 horas; o que passa dela fica para fora
    const u = o.u ?? 25, w = 330, topo = -DIA * u; let y = 0; const xs = (v) => (v > DIA ? Math.sin(v) * 14 : 0);
    caixa(ctx, -w / 2 - 26, topo, w + 52, DIA * u + 26, [0, 0, 26, 26], P.ceuClaro);
    let soma = 0; for (const [n, v, cor] of METAS) { soma += v; const fora = soma > DIA; ctx.save(); ctx.translate(xs(soma), 0); ctx.rotate(fora ? (soma % 2 ? -0.05 : 0.05) : 0); caixa(ctx, -w / 2, y - v * u + 3, w, v * u - 5, 12, P[cor]); texto(ctx, `${n} ${v}`, 0, y - (v * u) / 2 + 3, { tam: Math.min(50, v * u * 0.84), cor: P.branco }); ctx.restore(); y -= v * u; }
    ctx.strokeStyle = P.marinho; ctx.lineWidth = 14; ctx.lineJoin = "round"; ctx.beginPath(); ctx.moveTo(-w / 2 - 26, topo); ctx.lineTo(-w / 2 - 26, 26); ctx.lineTo(w / 2 + 26, 26); ctx.lineTo(w / 2 + 26, topo); ctx.stroke();
    ctx.setLineDash([20, 14]); traco(ctx, [[-w / 2 - 60, topo], [w / 2 + 60, topo]], 10, P.vermelho); ctx.setLineDash([]);
    caixa(ctx, w / 2 + 24, topo - 152, 170, 92, 22, P.vermelho); texto(ctx, "24 h", w / 2 + 109, topo - 103, { tam: 62, cor: P.branco, fonte: FONTE.titulo });
  },
  conta(ctx) {
    caixa(ctx, -440, -92, 340, 184, 40, P.vermelho); texto(ctx, `${HORAS} h`, -270, 6, { tam: 118, cor: P.branco, fonte: FONTE.titulo }); texto(ctx, "de metas", -270, 130, { tam: 46, cor: P.branco });
    texto(ctx, ">", 0, 6, { tam: 170, cor: P.amarelo, fonte: FONTE.titulo }); caixa(ctx, 100, -92, 340, 184, 40, P.azul); texto(ctx, `${DIA} h`, 270, 6, { tam: 118, cor: P.branco, fonte: FONTE.titulo }); texto(ctx, "de dia", 270, 130, { tam: 46, cor: P.branco });
  },
};
export function desenhar(ctx, o, lt, t) { ctx.save(); ctx.translate(o.x ?? 540, o.y ?? 700); ctx.rotate(((o.giro ?? 0) * Math.PI) / 180); ctx.scale(o.escala ?? 1, o.escala ?? 1); M[o.modo](ctx, o, lt, t); ctx.restore(); }
