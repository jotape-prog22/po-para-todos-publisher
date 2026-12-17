// Simulação do embarque (modelo nosso, inspirado em Steffen 2008 e Steffen & Hotchkiss 2011):
// 12 fileiras de 6 lugares, um corredor, uma porta na frente, 72 pessoas com lugar marcado.
// O corredor é uma fila de casas, uma por fileira. Regras:
//   - só anda quem tem a casa da frente livre (andar uma fileira leva 1,0);
//   - a mala se guarda na própria fileira e precisa de uma casa livre na frente ou atrás, que fica ocupada até ela terminar (Steffen 2008, hipótese 3);
//   - guardar leva um tempo sorteado entre 2 e 8 (média 5); cada vizinho já sentado no caminho soma 2;
//   - só então a pessoa sai do corredor e libera a casa.
// A mesma pessoa (poltrona) leva o mesmo tempo com a mala em todos os métodos: só muda a ORDEM da fila.
// Tempo interno em "passos" de 0,1. Não é segundo de relógio: o vídeo nunca mostra isso como minuto.
import { mulberry32 } from "../../design-system/motion/util.mjs";

export const FILEIRAS = 12, LUGARES = 6, N = FILEIRAS * LUGARES;
export const ANDAR = 10, VIZINHO = 20, SENTAR = 12;            // em passos
export const SEMENTE = 92;   // escolhida por ser a mais típica: os três tempos caem na mediana de 2000 sorteios
const id = (fileira, lugar) => (fileira - 1) * LUGARES + lugar;   // lugar 0..5 = A B C | D E F
export const fileiraDe = (p) => Math.floor(p / LUGARES) + 1, lugarDe = (p) => p % LUGARES;

export function malas(semente = SEMENTE) {
  const r = mulberry32(semente * 7919 + 1);
  return Array.from({ length: N }, () => Math.round(20 + 60 * r()));
}
// de trás pra frente, como no teste (fig. 1): fileira a fileira, da janela pro corredor
export function ordemTras() {
  const o = [];
  for (let f = FILEIRAS; f >= 1; f--) for (const l of [5, 0, 4, 1, 3, 2]) o.push(id(f, l));
  return o;
}
export function ordemAleatoria(semente = SEMENTE) {
  const r = mulberry32(semente * 104729 + 3), o = Array.from({ length: N }, (_, i) => i);
  for (let i = N - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
  return o;
}
// Steffen (fig. 4): janelas da direita nas fileiras pares, de trás pra frente; janelas da esquerda; ímpares; depois meio; depois corredor
export function ordemSteffen() {
  const o = [];
  for (const [d, e] of [[5, 0], [4, 1], [3, 2]]) for (const ini of [FILEIRAS, FILEIRAS - 1]) for (const l of [d, e]) for (let f = ini; f >= 1; f -= 2) o.push(id(f, l));
  return o;
}

// Devolve o total de passos e, com registrar, a história de cada pessoa:
//   mov: [[t0, t1, casaDe, casaPara]…], mala: [t0, t1], vizinhos: [pessoas que se levantam], sai: t em que deixa o corredor, senta
export function simular(ordem, mala, registrar = false) {
  const cas = new Int16Array(FILEIRAS + 3).fill(-1);       // casas 0 (porta) … 12; 13 = fundo, sempre livre
  const pos = new Int16Array(N), est = new Uint8Array(N), ate = new Int32Array(N), sentado = new Uint8Array(N);
  const hist = registrar ? Array.from({ length: N }, () => ({ mov: [], mala: null, vizinhos: [], sai: 0, senta: 0 })) : null;
  let prox = 0, dentro = [], fim = 0, faltam = N;
  for (let t = 0; faltam; t++) {
    if (t > 60000) throw new Error("a simulação travou");
    const vivos = [];
    for (const p of dentro) {                                // da pessoa mais ao fundo para a porta
      const f = fileiraDe(p), l = lugarDe(p);
      if (est[p] === 1 && t >= ate[p]) { if (cas[pos[p] - 1] === p) cas[pos[p] - 1] = -1; est[p] = 0; }
      if (est[p] === 2 && t >= ate[p]) {
        cas[pos[p]] = -1; if (cas[f - 1] === p) cas[f - 1] = -1; sentado[p] = 1; faltam--; fim = Math.max(fim, t + SENTAR);
        if (hist) { hist[p].sai = t; hist[p].senta = t + SENTAR; }
        continue;
      }
      if (est[p] === 0) {
        if (pos[p] === f) {
          const livreFrente = f === FILEIRAS || cas[f + 1] === -1, livreTras = cas[f - 1] === -1;
          if (livreFrente || livreTras) {
            const viz = (l < 3 ? [l + 1, l + 2].filter((x) => x < 3) : [l - 1, l - 2].filter((x) => x > 2)).map((x) => id(f, x)).filter((q) => sentado[q]);
            if (!livreFrente) cas[f - 1] = p;                 // usa o espaço de trás: ninguém entra nele até a mala subir
            est[p] = 2; ate[p] = t + mala[p] + VIZINHO * viz.length;
            if (hist) { hist[p].mala = [t, t + mala[p]]; hist[p].vizinhos = viz; }
          }
        } else if (cas[pos[p] + 1] === -1) {
          pos[p]++; cas[pos[p]] = p; est[p] = 1; ate[p] = t + ANDAR;
          if (hist) hist[p].mov.push([t, t + ANDAR, pos[p] - 1, pos[p]]);
        }
      }
      vivos.push(p);
    }
    dentro = vivos;
    if (prox < N && cas[0] === -1) { const p = ordem[prox++]; pos[p] = 0; cas[0] = p; est[p] = 1; ate[p] = t + ANDAR; dentro.push(p); if (hist) hist[p].mov.push([t, t + ANDAR, -1, 0]); }
  }
  return registrar ? { total: fim, hist } : fim;
}
