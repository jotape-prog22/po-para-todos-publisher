// Refaz, no nosso modelo, a busca de Steffen (2008): parte da fila sorteada, troca duas pessoas ao acaso,
// embarca todo mundo de novo e só aceita a troca se o tempo não piorar. Grava otimizacao.json (o cena.mjs lê).
//   node instagram/2026-12-24-embarque-de-aviao/otimizar.mjs [--medir]
import { writeFileSync } from "node:fs";
import { mulberry32 } from "../../design-system/motion/util.mjs";
import { simular, malas, ordemTras, ordemAleatoria, ordemSteffen, N } from "./sim.mjs";

const m = malas(), A = simular(ordemTras(), m), B = simular(ordemAleatoria(), m), C = simular(ordemSteffen(), m);
console.log("semente do vídeo:", { tras: A, aleatoria: B, steffen: C });

if (process.argv.includes("--medir")) {
  const r = []; let ganha = 0, ordemCerta = 0;
  for (let s = 1; s <= 2000; s++) { const k = malas(s), a = simular(ordemTras(), k), b = simular(ordemAleatoria(s), k), c = simular(ordemSteffen(), k); r.push([a, b, c]); if (b < a) ganha++; if (c < b && b < a) ordemCerta++; }
  const med = (i) => { const v = r.map((x) => x[i]).sort((x, y) => x - y); return { min: v[0], mediana: v[1000], max: v[1999] }; };
  console.log("2000 sementes:", { tras: med(0), aleatoria: med(1), steffen: med(2), aleatoriaGanhaDeTras: ganha, steffenPrimeiroAleatoriaSegunda: ordemCerta });
}
const TENTATIVAS = 10000, r = mulberry32(1180);   // sorteio em que as três primeiras trocas são fáceis de ver
let o = ordemAleatoria(), melhor = B; const aceitas = [], amostra = [];
for (let n = 1; n <= TENTATIVAS; n++) {
  const i = Math.floor(r() * N); let j = Math.floor(r() * (N - 1)); if (j >= i) j++;
  [o[i], o[j]] = [o[j], o[i]];
  const t = simular(o, m), ok = t <= melhor;
  if (n <= 60 || n % 25 === 0) amostra.push([n, i, j, t, ok ? 1 : 0]);
  if (ok) { melhor = t; aceitas.push([n, i, j, t]); } else [o[i], o[j]] = [o[j], o[i]];
}
console.log("busca:", { tentativas: TENTATIVAS, aceitas: aceitas.length, de: B, para: melhor }, amostra.slice(0, 12));
writeFileSync(new URL("./otimizacao.json", import.meta.url), JSON.stringify({ tentativas: TENTATIVAS, inicio: B, fim: melhor, aceitas, amostra }));
