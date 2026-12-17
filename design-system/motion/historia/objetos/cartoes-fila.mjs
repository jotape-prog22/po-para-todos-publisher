// Lei de Little em uma linha (com o exemplo embaixo, que sai quando ela sobe) e três filas do dia a dia andando.
// { marcos: [fórmula, exemplo, sobe, 1º cartão, 2º, 3º], exemplo: ["10 min", "20 pessoas", "2 por minuto"], cartoes: [{ nome, icone: "pao|banco|pedagio" }] }
import { P } from "../paleta.mjs";
import { caixa, texto, elipse, poli, traco, surge, entra, some, FONTE } from "../desenho.mjs";
import { prog, ease, lerp } from "../../util.mjs";
import { desenharFigurante, pacote } from "./fila.mjs";
function icone(ctx, tipo) {
  if (tipo === "pao") pacote(ctx, 0, 14, 0.86);
  if (tipo === "banco") { poli(ctx, [[-62, -24], [0, -66], [62, -24]], P.azulEscuro); caixa(ctx, -64, -26, 128, 12, 3, P.azul); for (const x of [-44, -8, 28]) caixa(ctx, x, -10, 18, 48, 4, P.azul); caixa(ctx, -66, 40, 132, 16, 4, P.azulEscuro); elipse(ctx, 0, -38, 9, 9, P.amarelo); }
  if (tipo === "pedagio") { caixa(ctx, -58, -44, 52, 100, 8, P.azulEscuro); caixa(ctx, -48, -32, 32, 34, 5, P.janela); poli(ctx, [[-70, -44], [6, -44], [-4, -62], [-60, -62]], P.vermelho); ctx.save(); ctx.translate(-4, 8); ctx.rotate(-0.16); caixa(ctx, 0, -8, 76, 16, 6, P.branco); for (const x of [6, 34, 60]) caixa(ctx, x, -8, 14, 16, 2, P.vermelho); ctx.restore(); }
}
function carro(ctx, x, y, cor, t) {
  ctx.save(); ctx.translate(x, y); caixa(ctx, -58, -52, 116, 40, 14, cor); poli(ctx, [[-36, -50], [-22, -82], [22, -82], [40, -50]], cor); poli(ctx, [[-25, -52], [-16, -74], [-2, -74], [-2, -52]], P.ceuClaro); poli(ctx, [[4, -52], [4, -74], [18, -74], [28, -52]], P.ceuClaro);
  for (const k of [-32, 32]) { elipse(ctx, k, -12, 15, 15, P.tinta); elipse(ctx, k, -12, 6, 6, P.metal); } caixa(ctx, 50, -42, 8, 12, 4, P.amarelo); ctx.restore();
}
export function desenhar(ctx, o, lt, t) {
  const [f = 0, ex = 1, sobe = 2, ...cs] = o.marcos ?? [];
  // fração desenhada: resultado = em cima ÷ embaixo
  const conta = (y, k, [r, n, d], fundo, cor) => surge(ctx, 540, y, k, () => {
    caixa(ctx, -490, -92, 980, 208, 40, P.sombra); caixa(ctx, -490, -100, 980, 208, 40, fundo);
    texto(ctx, r, -350, 0, { tam: 66, cor, fonte: FONTE.titulo, max: 250 }); texto(ctx, "=", -188, 0, { tam: 80, cor, fonte: FONTE.titulo });
    texto(ctx, n, 154, -46, { tam: 60, cor, fonte: FONTE.titulo, max: 580 }); caixa(ctx, -140, -6, 590, 10, 5, cor); texto(ctx, d, 154, 50, { tam: 56, cor, fonte: FONTE.titulo, max: 580 });
  });
  conta(1050, entra(lt, ex) * some(lt, sobe), o.exemplo ?? ["10 min", "20 pessoas", "2 por minuto"], P.branco, P.marinho);
  conta(lerp(770, 620, prog(lt, sobe, sobe + 0.35, ease.inOutCubic)), entra(lt, f), ["espera", "gente na fila", "atendidos por minuto"], P.amarelo, P.marinho);
  (o.cartoes ?? []).forEach((c, i) => {
    const y = 848 + i * 204, t0 = cs[i] ?? i;
    surge(ctx, 540, y, entra(lt, t0), () => {
      caixa(ctx, -490, -84, 980, 184, 34, P.sombra); caixa(ctx, -490, -92, 980, 184, 34, P.branco); ctx.save(); ctx.beginPath(); ctx.roundRect(-490, -92, 980, 184, 34); ctx.clip();
      caixa(ctx, 250, -92, 240, 184, 0, P.ceuClaro); ctx.save(); ctx.translate(370, -26); icone(ctx, c.icone); ctx.restore(); texto(ctx, c.nome, 370, 64, { tam: 38, cor: P.marinho, fonte: FONTE.titulo, max: 210 });
      ctx.beginPath(); ctx.rect(-490, -92, 740, 184); ctx.clip();
      // a fila anda um lugar por vez, com pausa
      const pas = c.icone === "pedagio" ? 148 : 96, u = Math.max(0, lt - t0) / 0.75, av = Math.floor(u) + Math.min(1, (u % 1) * 2.2), mexe = (u % 1) * 2.2 < 1;
      for (let k = -2; k < 9; k++) { const n = k + Math.floor(av) , x = 190 - (k - (av % 1)) * pas; if (x < -600 || x > 330) continue;
        if (c.icone === "pedagio") carro(ctx, x - 20, 66, [P.laranja, P.azul, P.roxo, P.tomate, P.morro][n % 5 < 0 ? 0 : n % 5], t); else desenharFigurante(ctx, Math.max(0, n + i * 7 + 2), { x, y: 78, escala: 0.21, olha: 0.7, anda: mexe ? 1 : 0, humor: "feliz" }, lt, t); }
      ctx.restore();
    });
  });
}
