// Coisas de praia: { coisas: [{ q: "guarda-sol" | "cadeira" | "isopor" | "castelo" | "toalha", x, y, escala, cor }] }
import { P } from "../paleta.mjs";
import { caixa, elipse, poli, traco, texto, FONTE } from "../desenho.mjs";
import { TAU } from "../../util.mjs";
const C = {
  "guarda-sol"(ctx, o) {
    elipse(ctx, 40, 4, 170, 18, P.sombra); traco(ctx, [[0, 0], [0, -620]], 16, P.metal); const c = P[o.cor ?? "vermelho"], n = 6;
    for (let i = 0; i < n; i++) { const a0 = Math.PI + (i * Math.PI) / n, a1 = a0 + Math.PI / n; ctx.fillStyle = i % 2 ? P.branco : c; ctx.beginPath(); ctx.moveTo(0, -700); ctx.quadraticCurveTo(Math.cos(a0) * 200, -700 + Math.sin(a0) * 10, Math.cos(a0) * 290, -520); ctx.quadraticCurveTo((Math.cos(a0) + Math.cos(a1)) * 145, -548, Math.cos(a1) * 290, -520); ctx.quadraticCurveTo(Math.cos(a1) * 200, -700 + Math.sin(a1) * 10, 0, -700); ctx.fill(); }
    elipse(ctx, 0, -704, 14, 14, c);
  },
  cadeira(ctx, o) {   // de frente: encosto listrado e braços
    const c = P[o.cor ?? "azul"]; elipse(ctx, 0, 6, 210, 20, P.sombra); for (const l of [-1, 1]) { traco(ctx, [[l * 150, 0], [l * 134, -500]], 16, P.metalEscuro); }
    ctx.save(); ctx.beginPath(); ctx.roundRect(-142, -520, 284, 400, 30); ctx.clip(); for (let i = 0; i < 7; i++) caixa(ctx, -142 + i * 41, -520, 42, 420, 0, i % 2 ? P.branco : c); ctx.restore();
    for (const l of [-1, 1]) { caixa(ctx, l * 162 - 26, -258, 52, 26, 13, P.madeira); traco(ctx, [[l * 162, -240], [l * 168, 0]], 14, P.metalEscuro); }
  },
  isopor(ctx) { elipse(ctx, 0, 4, 170, 16, P.sombra); caixa(ctx, -150, -150, 300, 154, 18, P.branco); caixa(ctx, -150, -60, 300, 64, [0, 0, 18, 18], P.ceuClaro); caixa(ctx, -162, -186, 324, 50, 16, P.ceuClaro); caixa(ctx, -162, -186, 324, 30, 16, P.branco); caixa(ctx, -50, -210, 100, 26, 12, P.azul); texto(ctx, "MATE", 0, -88, { tam: 54, cor: P.verde, fonte: FONTE.titulo }); },
  castelo(ctx) { elipse(ctx, 0, 4, 150, 14, P.sombra); for (const [x, w, h] of [[-84, 70, 110], [84, 70, 110], [0, 110, 160]]) { caixa(ctx, x - w / 2, -h, w, h, 6, P.massa); for (let k = 0; k < 3; k++) caixa(ctx, x - w / 2 + (k * w) / 3 + 3, -h - 16, w / 3 - 8, 20, 3, P.massa); } caixa(ctx, -20, -64, 40, 64, [20, 20, 0, 0], P.massaEscura); traco(ctx, [[0, -176], [0, -236]], 6, P.madeiraEscura); poli(ctx, [[0, -236], [50, -218], [0, -200]], P.vermelho); },
  toalha(ctx, o) { poli(ctx, [[-170, 0], [130, 0], [190, -90], [-90, -90]], P[o.cor ?? "rosa"]); poli(ctx, [[-110, 0], [-70, 0], [4, -90], [-34, -90]], P.branco); },
};
export function desenhar(ctx, o) { for (const c of o.coisas ?? []) { ctx.save(); ctx.translate(c.x, c.y); ctx.scale(c.escala ?? 1, c.escala ?? 1); if (c.giro) ctx.rotate((c.giro * Math.PI) / 180); C[c.q](ctx, c); ctx.restore(); } }
