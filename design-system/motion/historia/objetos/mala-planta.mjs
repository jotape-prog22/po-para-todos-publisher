// A mala aberta, vista de cima, com 10 espaços, e os quatro cartões do que a Bia quer levar. Conta os espaços e soma a nota.
// { estado: ["violao"…] (já dentro no começo), itens: { violao: [{ em, faz: "entra" | "sai" | "recusa" }], … }, marcos: [entra, nota aparece], destaque: { em, item }, metade: { em }, brilho: { em } }
import { P } from "../paleta.mjs";
import { elipse, caixa, traco, texto, surge, entra, FONTE } from "../desenho.mjs";
import { prog, ease, lerp, pulse } from "../../util.mjs";
import { C, COISAS, espacos, pecaDe } from "./bagagem.mjs";
import { xis } from "./trocas.mjs";

const ORDEM = ["violao", "casaco", "tenis", "toalha"], GX = 540 - 2.5 * C, GY = 946, VOO = 0.5;
const cartao = (i) => [540 + (i - 1.5) * 246, 630];
const vaga = (q) => { const c = COISAS[q]; return [GX + (c.vaga[0] + c.w / 2) * C, GY + (c.vaga[1] + c.h / 2) * C]; };

export function malaVazia(ctx) {
  caixa(ctx, 486, GY - 116, 118, 80, 28, P.marinho); caixa(ctx, 506, GY - 96, 78, 60, 14, P.azulEscuro);
  for (const x of [150, 850]) caixa(ctx, x, GY + 2 * C + 40, 80, 30, 12, P.marinho);
  caixa(ctx, GX - 46, GY - 46, 5 * C + 92, 2 * C + 92, 62, P.vermelho); caixa(ctx, GX - 30, GY - 30, 5 * C + 60, 2 * C + 60, 48, P.tomate); caixa(ctx, GX - 12, GY - 12, 5 * C + 24, 2 * C + 24, 34, P.creme);
  for (let i = 0; i < 10; i++) { const x = GX + (i % 5) * C, y = GY + Math.floor(i / 5) * C; ctx.save(); ctx.strokeStyle = P.madeiraClara; ctx.lineWidth = 5; ctx.setLineDash([16, 13]); ctx.beginPath(); ctx.roundRect(x + 11, y + 11, C - 22, C - 22, 22); ctx.stroke(); ctx.restore(); }
}

export function desenhar(ctx, o, lt, t) {
  const [a, n0 = 0] = o.marcos, dentro = {}, peso = {};
  for (const q of ORDEM) {   // 0 = no cartão, 1 = na mala
    let k = (o.estado ?? []).includes(q) ? 1 : 0, erro = 0, rec = 0;
    for (const e of o.itens?.[q] ?? []) { const p = prog(lt, e.t, e.t + VOO, ease.inOutCubic); if (e.faz === "entra") k = Math.max(k, p); if (e.faz === "sai") k = Math.min(k, 1 - p); if (e.faz === "recusa") { rec = Math.max(rec, prog(lt, e.t, e.t + 0.36, ease.outCubic) - prog(lt, e.t + 0.66, e.t + 1, ease.inOutCubic)); erro = entra(lt, e.t + 0.36, 0.3); } }
    dentro[q] = k; peso[q] = { erro, rec };
  }
  const usados = ORDEM.reduce((s, q) => s + (dentro[q] > 0.9 ? espacos(q) : 0), 0), nota = ORDEM.reduce((s, q) => s + (dentro[q] > 0.9 ? COISAS[q].nota : 0), 0), cheia = usados === 10;
  const ultima = Math.max(-9, ...ORDEM.flatMap((q) => (o.itens?.[q] ?? []).filter((e) => e.faz !== "recusa" && lt > e.t + VOO).map((e) => e.t + VOO))), bate = pulse(lt, ultima, 0.1);
  const brilho = o.brilho ? entra(lt, o.brilho.t, 0.35) : 0;
  surge(ctx, 540, 1120, entra(lt, a), () => { ctx.translate(-540, -1120 + bate * 9); if (brilho > 0) { ctx.save(); ctx.globalAlpha *= 0.75 + 0.25 * Math.sin(t * 7); caixa(ctx, GX - 64, GY - 64, 5 * C + 128, 2 * C + 128, 78, P.amarelo); ctx.restore(); } malaVazia(ctx); });
  // cartões: nome, nota e quantos espaços ocupa
  ORDEM.forEach((q, i) => {
    const [x, y] = cartao(i), c = COISAS[q], longe = Math.max(dentro[q], peso[q].rec);
    const foco = o.destaque?.item === q && dentro[q] < 0.02 ? entra(lt, o.destaque.t, 0.3) : 0;
    surge(ctx, x, y, entra(lt, a + 0.1 + i * 0.1) * (1 + foco * (0.05 + 0.03 * Math.sin(t * 9))), () => {
      if (foco > 0) caixa(ctx, -130, -162, 260, 324, 46, P.amarelo);
      caixa(ctx, -116, -140, 232, 296, 36, P.sombra); caixa(ctx, -116, -148, 232, 296, 36, dentro[q] > 0.5 ? P.azul : peso[q].erro > 0 ? P.metal : P.branco);
      caixa(ctx, -104, 78, 208, 58, 29, dentro[q] > 0.5 ? P.azulEscuro : P.marinho); texto(ctx, `nota ${c.nota}`, 0, 109, { tam: 39, cor: P.amarelo });
      const n = espacos(q), l = 25; for (let k = 0; k < n; k++) caixa(ctx, (k - n / 2) * (l + 7) + 3.5, 42, l, l, 7, P[c.cor]);
      if (longe < 0.02) { ctx.save(); ctx.translate(0, -56); const e = Math.min(200 / (c.w * C), 150 / (c.h * C)); ctx.scale(e, e); pecaDe(ctx, q); ctx.restore(); }
    });
    if (peso[q].erro > 0) xis(ctx, x + 84, y - 130, 40, peso[q].erro);
  });
  // as coisas, voando entre o cartão e a vaga
  for (const q of ORDEM) {
    const { rec, erro } = peso[q], k = rec > 0 ? rec : dentro[q]; if (k < 0.02) continue;
    const c = COISAS[q], i = ORDEM.indexOf(q), [cx, cy] = cartao(i), alvo = rec > 0 ? (q === "casaco" ? [700, 1080] : [820, 1170]) : vaga(q);
    const e0 = Math.min(200 / (c.w * C), 150 / (c.h * C)), treme = rec > 0.9 ? Math.sin(lt * 70) * 10 : 0;
    ctx.save(); ctx.translate(lerp(cx, alvo[0], k) + treme, lerp(cy - 56, alvo[1], k) - Math.sin(Math.PI * k) * 60 + (dentro[q] >= 1 ? bate * 9 : 0)); const e = lerp(e0, 1, k); ctx.scale(e, e); pecaDe(ctx, q, rec > 0.9 ? 1 : 0); ctx.restore();
  }
  if (o.metade) { const m = prog(lt, o.metade.t, o.metade.t + 0.3, ease.outCubic); if (m > 0) { ctx.save(); ctx.setLineDash([26, 20]); ctx.lineCap = "round"; traco(ctx, [[540, GY - 40], [540, lerp(GY - 40, GY + 2 * C + 40, m)]], 12, P.marinho); ctx.restore(); surge(ctx, 540, GY + 2 * C + 56, entra(lt, o.metade.t + 0.15), () => { caixa(ctx, -112, -32, 224, 64, 32, P.marinho); texto(ctx, "metade", 0, 2, { tam: 42, cor: P.branco }); }); } }
  // placar
  const pilula = (x, larg, s, cor, tinta, k, p = 0) => surge(ctx, x, 848, k, () => { const b = 1 + p * 0.16; ctx.scale(b, b); caixa(ctx, -larg / 2 - 7, -47, larg + 14, 94, 47, P.marinho); caixa(ctx, -larg / 2, -40, larg, 80, 40, cor); texto(ctx, s, 0, 3, { tam: 46, cor: tinta, fonte: FONTE.titulo, max: larg - 44 }); });
  pilula(262, 420, `${usados} de 10 espaços`, cheia ? P.verde : P.branco, cheia ? P.branco : P.marinho, entra(lt, a + 0.3), bate);
  pilula(806, 320, `nota ${nota}`, P.amarelo, P.marinho, entra(lt, n0), bate);
}
