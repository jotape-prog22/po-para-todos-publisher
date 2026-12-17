// Texto corrido das Historinhas: quebra de linha e parágrafo com *destaque*. Usado nos cards e nas caixas de texto.
import { P } from "./paleta.mjs";
import { FONTE } from "./desenho.mjs";

export const semMarca = (s) => s.replaceAll("*", "");

export function quebrarLinhas(ctx, s, max) {
  return String(s).split("\n").flatMap((trecho) => {
    const linhas = []; let atual = "";
    for (const palavra of trecho.split(/\s+/).filter(Boolean)) {
      const tenta = atual ? `${atual} ${palavra}` : palavra;
      if (atual && ctx.measureText(semMarca(tenta)).width > max) { linhas.push(atual); atual = palavra; } else atual = tenta;
    }
    if (atual) linhas.push(atual);
    return linhas;
  });
}

// A mesma quebra, com as linhas do mesmo tamanho: aperta a largura enquanto o número de linhas não muda (sem palavra sozinha no fim).
export function quebrarEquilibrado(ctx, s, max) {
  const n = quebrarLinhas(ctx, s, max).length; let a = max * 0.45, b = max;
  if (n < 2) return quebrarLinhas(ctx, s, max);
  for (let i = 0; i < 9; i++) { const m = (a + b) / 2; if (quebrarLinhas(ctx, s, m).length > n) a = m; else b = m; }
  return quebrarLinhas(ctx, s, b);
}

// Parágrafo com *destaque* em outra cor. y é o meio da primeira linha; devolve a altura ocupada.
export function paragrafo(ctx, s, x, y, { equilibra = false, tam = 48, linha = tam * 1.28, max = 900, cor = P.tinta, destaque = P.verde, peso = 600, fonte = FONTE.forte, alinha = "left" } = {}) {
  ctx.font = `${peso} ${tam}px ${fonte}`;
  const linhas = (equilibra ? quebrarEquilibrado : quebrarLinhas)(ctx, s, max); let forte = false;
  linhas.forEach((l, i) => {
    ctx.font = `${peso} ${tam}px ${fonte}`;
    let px = alinha === "center" ? x - ctx.measureText(semMarca(l)).width / 2 : x;
    for (const pedaco of l.split(/(\*)/)) {
      if (pedaco === "*") { forte = !forte; continue; }
      if (!pedaco) continue;
      ctx.fillStyle = forte ? destaque : cor; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillText(pedaco, px, y + i * linha);
      px += ctx.measureText(pedaco).width;
    }
  });
  return linhas.length * linha;
}
