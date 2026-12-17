// Ajudas para o cena.mjs de um reel livre. O visual é da pasta; aqui só o que todo vídeo precisa:
// a marca pequena, a legenda sincronizada e o carregamento de fonte própria. Tudo é função pura de t.
import { prog, ease } from "../util.mjs";

export const SEGURO = { cima: 250, baixo: 1480, esquerda: 64, direita: 940 };   // fora disso, os botões do Shorts e do Reels cobrem

export async function carregarFonte(familia, url, opcoes = {}) {
  const f = new FontFace(familia, `url(${url})`, opcoes);
  document.fonts.add(await f.load());
}

export function marca(ctx, kit, { x = 64, y = 190, tam = 84, opacidade = 0.9 } = {}) {
  if (!kit.imagens.logo) return;
  ctx.save(); ctx.globalAlpha = opacidade; ctx.drawImage(kit.imagens.logo, x, y, tam, tam); ctx.restore();
}

// legenda: o bloco que desenhar() recebe (até 3 palavras). estilo(ctx, texto, largura, k) troca o desenho inteiro.
export function legenda(ctx, bloco, t, { x = 540, y = 1452, tam = 58, fonte = "Poppins, sans-serif", peso = 800, cor = "#FFFFFF", fundo = "rgba(14,40,65,.86)", raio = 0, estilo = null } = {}) {
  if (!bloco) return;
  ctx.save();
  ctx.font = `${peso} ${tam}px ${fonte}`;
  const w = ctx.measureText(bloco.texto).width, k = prog(t, bloco.t0, bloco.t0 + 0.1, ease.outCubic);
  ctx.translate(x, y); ctx.textAlign = "center"; ctx.textBaseline = "middle";
  if (estilo) estilo(ctx, bloco.texto, w, k);
  else {
    if (fundo) { ctx.fillStyle = fundo; ctx.beginPath(); ctx.roundRect(-w / 2 - 30, -tam * 0.82, w + 60, tam * 1.64, raio); ctx.fill(); }
    ctx.fillStyle = cor; ctx.fillText(bloco.texto, 0, 3);
  }
  ctx.restore();
}
