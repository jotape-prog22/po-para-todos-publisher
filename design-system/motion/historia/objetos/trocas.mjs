// As trocas de presente em diagrama. "trocas-pares": testa as trocas de dois em dois, e as três falham.
// { ate, marcos: [1º teste, 2º, 3º] }
// "trocas-roda": os três em roda; cada presente anda até quem o quer. { ate, marcos: [entra, trilhas, skate, livro, gravata] }
import { P } from "../paleta.mjs";
import { elipse, caixa, traco, poli, texto, surge, entra, some } from "../desenho.mjs";
import { prog, ease, lerp, TAU } from "../../util.mjs";
import { discoDe, rostoDe, itemDe } from "./presente.mjs";

const TEM = { leo: "gravata", bia: "skate", ze: "livro" }, QUER = { leo: "skate", bia: "livro", ze: "gravata" };
export function xis(ctx, x, y, r, k) { surge(ctx, x, y, k, () => { elipse(ctx, 0, 6, r + 8, r + 8, P.sombra); elipse(ctx, 0, 0, r + 8, r + 8, P.branco); elipse(ctx, 0, 0, r, r, P.vermelho); const a = r * 0.42; traco(ctx, [[-a, -a], [a, a]], r * 0.28, P.branco); traco(ctx, [[a, -a], [-a, a]], r * 0.28, P.branco); }); }
export function certo(ctx, x, y, r, k) { surge(ctx, x, y, k, () => { elipse(ctx, 0, 0, r + 8, r + 8, P.branco); elipse(ctx, 0, 0, r, r, P.verde); traco(ctx, [[-r * 0.42, 2], [-r * 0.1, r * 0.34], [r * 0.46, -r * 0.34]], r * 0.28, P.branco); }); }

// Seta ao longo de uma curva de três pontos; u0..u1 é o pedaço desenhado.
export const naCurva = ([a, c, b], u) => [0, 1].map((i) => (1 - u) ** 2 * a[i] + 2 * u * (1 - u) * c[i] + u * u * b[i]);
export function seta(ctx, q, u0, u1, larg, cor, tracejada = 0) {
  if (u1 - u0 < 0.02) return;
  const pts = Array.from({ length: 25 }, (_, i) => naCurva(q, lerp(u0, u1, i / 24))), f = pts[24], g = pts[22], a = Math.atan2(f[1] - g[1], f[0] - g[0]), r = larg * 2;
  ctx.save(); if (tracejada) { ctx.setLineDash([larg * 0.4, larg * 2.1]); ctx.lineDashOffset = -tracejada; } traco(ctx, pts.slice(0, 24), larg, cor); ctx.restore();
  poli(ctx, [[f[0] + Math.cos(a) * r, f[1] + Math.sin(a) * r], [f[0] + Math.cos(a + 2.2) * r, f[1] + Math.sin(a + 2.2) * r], [f[0] + Math.cos(a - 2.2) * r, f[1] + Math.sin(a - 2.2) * r]], cor);
}

export const pares = {
  desenhar(ctx, o, lt, t) {
    [["leo", "bia"], ["leo", "ze"], ["bia", "ze"]].forEach(([a, b], i) => {
      const y = (o.y ?? 620) + i * 268, m = o.marcos[i], vai = prog(lt, m - 0.3, m + 0.08, ease.inOutCubic) - prog(lt, m + 0.5, m + 0.8, ease.inOutCubic), falhou = entra(lt, m + 0.12, 0.28);
      surge(ctx, 540, y, entra(lt, i * 0.1) * some(lt, o.ate), () => {
        const treme = falhou && lt < m + 0.5 ? Math.sin(lt * 70) * 7 : 0; ctx.translate(treme, 0);
        caixa(ctx, -490, -112, 980, 240, 60, P.sombra); caixa(ctx, -490, -120, 980, 240, 60, falhou ? P.azulEscuro : P.azul);
        ctx.save(); ctx.globalAlpha *= 0.35; traco(ctx, [[-180, 0], [180, 0]], 14, P.branco); ctx.restore();
        const humor = (q, ganha) => (vai > 0.6 ? (QUER[q] === ganha ? "feliz" : "irritado") : falhou ? "triste" : "duvida");
        rostoDe(ctx, a, -380, 4, 84, t, { humor: humor(a, TEM[b]), olha: 0.7 }); rostoDe(ctx, b, 380, 4, 84, t, { humor: humor(b, TEM[a]), olha: -0.7 });
        discoDe(ctx, TEM[a], lerp(-205, 205, vai), -34 * Math.sin(Math.PI * vai), 66, t); discoDe(ctx, TEM[b], lerp(205, -205, vai), 34 * Math.sin(Math.PI * vai), 66, t);
        xis(ctx, 0, 0, 62, falhou);
      });
    });
  },
};

const ONDE = { leo: [196, 650], bia: [884, 650], ze: [540, 1150] };
const VOLTA = [   // quem dá, quem recebe, caminho do presente (do dono até encostar em quem recebe)
  ["bia", "leo", [[728, 572], [540, 520], [352, 572]]], ["ze", "bia", [[700, 1062], [752, 900], [738, 748]]], ["leo", "ze", [[342, 748], [328, 900], [380, 1062]]],
];
export function desenhar(ctx, o, lt, t) {
  const [a, b, ...passos] = o.marcos, saida = some(lt, o.ate), fim = Math.max(...passos) + 0.7, festa = entra(lt, fim, 0.4);
  ctx.save(); ctx.globalAlpha *= saida;
  if (festa > 0) { ctx.save(); ctx.translate(540, 790); ctx.rotate(t * 0.35); ctx.globalAlpha *= 0.13; for (let i = 0; i < 9; i++) { ctx.rotate(TAU / 9); poli(ctx, [[0, 0], [-90, -760 * festa], [90, -760 * festa]], P.amarelo); } ctx.restore(); }
  VOLTA.forEach(([, , q], i) => {
    const nasce = prog(lt, b + i * 0.16, b + i * 0.16 + 0.35, ease.outCubic), anda = prog(lt, passos[i] - 0.1, passos[i] + 0.6, ease.inOutCubic);
    ctx.save(); ctx.globalAlpha *= 0.5; seta(ctx, q, 0.28, lerp(0.28, 0.68, nasce), 14, P.branco, 1 + t * 40); ctx.restore();
    if (anda > 0) seta(ctx, q, 0.04, lerp(0.04, 0.66, anda), 20, P.amarelo);
  });
  for (const quem of ["leo", "bia", "ze"]) {
    const [x, y] = ONDE[quem], i = VOLTA.findIndex((v) => v[1] === quem), ok = passos[i] + 0.5, feliz = lt > ok;
    const pulo = feliz && lt < ok + 0.4 ? Math.abs(Math.sin(((lt - ok) / 0.4) * Math.PI)) * 34 : 0;
    surge(ctx, x, y - pulo, entra(lt, a + i * 0.08), () => {
      rostoDe(ctx, quem, 0, 0, 132, t, { humor: feliz ? "rindo" : "duvida", olha: quem === "leo" ? 0.5 : quem === "bia" ? -0.5 : 0.05, anel: feliz ? P.amarelo : P.branco });
      ctx.translate(quem === "leo" ? -44 : quem === "bia" ? 44 : 0, 0);
      caixa(ctx, -128, 104, 256, 112, 56, P.marinho); caixa(ctx, -120, 112, 240, 96, 48, feliz ? P.verde : P.branco);
      if (feliz) { traco(ctx, [[-24, 160], [-5, 180], [30, 140]], 15, P.branco); }
      else { texto(ctx, "quer", -54, 160, { tam: 46, cor: P.marinho }); ctx.save(); ctx.translate(62, 160); const e = QUER[quem] === "skate" ? 0.31 : 0.37; ctx.scale(e, e); itemDe(ctx, QUER[quem], t); ctx.restore(); }
    });
  }
  VOLTA.forEach(([de, , q], i) => {
    const anda = prog(lt, passos[i] - 0.1, passos[i] + 0.6, ease.inOutCubic), [x, y] = naCurva(q, anda);
    const bate = 1 + 0.35 * Math.sin(Math.PI * anda); surge(ctx, x, y, entra(lt, a + 0.2 + i * 0.1), () => discoDe(ctx, TEM[de], 0, 0, 70 * bate, t, anda > 0 ? P.amarelo : P.branco));
  });
  ctx.restore();
}
