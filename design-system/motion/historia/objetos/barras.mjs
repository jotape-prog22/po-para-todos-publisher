// Gantt: cada tarefa numa raia, todas na mesma escala de tempo; a linha do almoço é empurrada pela tarefa que acaba por último.
// { y, escala: 60, tarefas: [{ nome, textura, partes: [{ min, cor, texto, mudancas: [{ em, para, dur }] }] }], cresce: { em, dur },
//   linha: "almoço", antes: 60 (linha velha, tracejada), destaque: { em, tarefa }, espera: { em } }
import { P } from "../paleta.mjs";
import { caixa, texto, traco, elipse, FONTE } from "../desenho.mjs";
import { prog, ease, lerp, clamp, hash } from "../../util.mjs";
import { grao } from "./panela.mjs";

const X0 = 100, X1 = 980;
function textura(ctx, tipo, x, y, w, h) {
  ctx.save(); ctx.globalAlpha *= 0.5; const n = Math.floor(w / 34);
  for (let i = 0; i < n; i++) {
    const px = x + 22 + i * 34, py = y + 20 + hash(i, 17) * (h - 40);
    if (tipo === "feijao") grao(ctx, px, py, 0.5, hash(i, 2) * 6, P.madeiraEscura, P.madeira);
    if (tipo === "arroz") elipse(ctx, px, py, 11, 5, P.areia, hash(i, 2) * 3);
    if (tipo === "salada") elipse(ctx, px, py, 15, 8, P.verdeSuave, hash(i, 2) * 3);
  }
  ctx.restore();
}

export function desenhar(ctx, o, lt, t) {
  const total = o.escala ?? 60, y0 = o.y ?? 650, px = (m) => X0 + ((X1 - X0) * m) / total, passo = 214, alt = 138;
  const c = o.cresce ?? { t: 0 }, relogio = total * prog(lt, c.t, c.t + (c.dur ?? 0.9), ease.inOutQuad);   // o tempo corre: as barras crescem juntas
  const d = o.destaque ? prog(lt, o.destaque.t, o.destaque.t + 0.3) : 0, alvo = o.destaque?.tarefa ?? 0, es = o.espera ? prog(lt, o.espera.t, o.espera.t + 0.5, ease.outCubic) : 0;
  const base = y0 + passo * o.tarefas.length + 8;
  const valor = (p) => (p.mudancas ?? []).reduce((v, m) => lerp(v, m.para, prog(lt, m.t, m.t + (m.dur ?? 0.7), ease.inOutCubic)), p.min);
  const duracoes = o.tarefas.map((f) => f.partes.reduce((s, p) => s + valor(p), 0)), fim = Math.min(relogio, Math.max(...duracoes)), xf = px(fim);
  // grade de 10 em 10 minutos
  for (let m = 0; m <= total; m += 10) { traco(ctx, [[px(m), y0 - 20], [px(m), base]], 3, "rgba(255,255,255,.13)"); texto(ctx, `${m}`, px(m), base + 36, { tam: 36, cor: P.ceuClaro, peso: 700 }); }
  traco(ctx, [[X0, base], [X1, base]], 8, P.branco);
  if (o.antes && fim < o.antes - 0.4) {   // o tempo que sobrou entre a linha velha e a nova
    ctx.fillStyle = P.verde; ctx.globalAlpha = 0.34; ctx.fillRect(xf, y0 - 20, px(o.antes) - xf, base - y0 + 20); ctx.globalAlpha = 1;
    ctx.setLineDash([4, 26]); traco(ctx, [[px(o.antes), y0 - 20], [px(o.antes), base]], 9, P.branco); ctx.setLineDash([]);
    const ym = y0 + 108; if (px(o.antes) - xf > 130) { traco(ctx, [[px(o.antes) - 34, ym], [xf + 44, ym]], 22, P.branco); traco(ctx, [[xf + 82, ym - 40], [xf + 42, ym], [xf + 82, ym + 40]], 22, P.branco); }
  }
  o.tarefas.forEach((f, i) => {
    const y = y0 + i * passo + 46, apaga = i === alvo ? 1 : 1 - 0.3 * d, w = duracoes[i];
    ctx.globalAlpha = apaga; texto(ctx, f.nome, X0 + 6, y - 28, { tam: 46, cor: i === alvo && d > 0 ? P.amarelo : P.branco, alinha: "left" }); ctx.globalAlpha = 1;
    if (es > 0 && w < fim - 0.5) {   // já ficou pronta e espera
      const x = px(w) + 8, we = (xf - px(w) - 16) * es; ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, Math.max(0, we), alt, 22); ctx.clip();
      ctx.fillStyle = "rgba(255,255,255,.12)"; ctx.fillRect(x, y, we, alt);
      for (let k = -4; k < we / 44 + 2; k++) traco(ctx, [[x + k * 44 + ((t * 26) % 44), y + alt + 10], [x + k * 44 + ((t * 26) % 44) + 90, y - 10]], 8, "rgba(255,255,255,.16)");
      if (px(fim) - x > 250) texto(ctx, "esperando…", x + (xf - x) / 2, y + alt / 2, { tam: 50, cor: P.branco, max: we - 70 }); ctx.restore();
    }
    const tremor = i === alvo && d > 0 ? Math.max(0, 1 - Math.abs(lt - o.destaque.t - 0.14) / 0.16) : 0;
    ctx.save(); ctx.translate(0, y + alt / 2); ctx.scale(1, 1 + tremor * 0.16); ctx.translate(0, -alt / 2);
    ctx.save(); const wTot = Math.max(0, px(Math.min(relogio, w)) - X0);
    if (i === alvo && d > 0) { ctx.globalAlpha = d; caixa(ctx, X0 - 13, -13, wTot + 26, alt + 26, 34, P.amarelo); ctx.globalAlpha = 1; }
    ctx.beginPath(); ctx.roundRect(X0, 0, wTot, alt, 24); ctx.clip();
    let m = 0;
    f.partes.forEach((p) => {
      const v = valor(p), a = px(m), b = px(m + v); m += v;
      ctx.fillStyle = P[p.cor]; ctx.fillRect(a, 0, b - a + 1, alt); if (f.textura && p.cor !== "laranja") textura(ctx, f.textura, a, 0, b - a, alt);
      ctx.fillStyle = "rgba(14,40,65,.16)"; ctx.fillRect(a, alt - 16, b - a + 1, 16);
      const s = p.texto ? p.texto.replace("#", Math.round(v)) : `${Math.round(v)}`;
      if (relogio >= m - 0.5) texto(ctx, s, (a + b) / 2, alt / 2 - 2, { tam: 76, cor: P[p.tinta ?? "branco"], fonte: FONTE.titulo, max: b - a - 26 });
    });
    ctx.restore();
    if (relogio > w + 0.5 && i !== alvo) {   // tique de "pronto"
      const k = clamp((relogio - w) / 5); ctx.save(); ctx.globalAlpha = apaga; ctx.translate(px(w) - 6, alt - 12); ctx.scale(k, k); elipse(ctx, 0, 0, 30, 30, P.branco); traco(ctx, [[-13, 1], [-4, 11], [14, -10]], 8, P.verde); ctx.restore();
    }
    ctx.restore();
  });
  // linha do almoço e a etiqueta com os minutos
  traco(ctx, [[xf, y0 - 56], [xf, base]], 13, P.amarelo);
  const larg = 452, xe = clamp(xf - larg + 30, 60, 1020 - larg);
  caixa(ctx, xe, y0 - 136, larg, 90, 26, P.amarelo); texto(ctx, o.linha ?? "almoço", xe + 26, y0 - 89, { tam: 46, cor: P.marinho, alinha: "left" });
  texto(ctx, `${Math.round(fim)} min`, xe + larg - 24, y0 - 89, { tam: 48, cor: P.marinho, fonte: FONTE.titulo, alinha: "right" });
}
