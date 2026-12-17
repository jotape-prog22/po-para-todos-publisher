// Linha do tempo de uma Historinha: a FALA manda. Cada plano dura o que duram as suas falas (mais a folga),
// e todo "em"/"ate" do JSON vira segundos dentro do plano. Só roda no Node.
//   "em": 0.8          → 0,8 s do começo do plano
//   "em": "f2"         → começo da 2ª fala do plano        "f2.fim" → fim dela
//   "em": "f2:buraco"  → quando a palavra "buraco" é dita   "f2:buraco+0.2" → 0,2 s depois (ou -0.2)

import { r3 } from "../util.mjs";
import { CLASSES } from "../composicao.mjs";

export class ErroHistoria extends Error {}
export const RITMO = { entrada0: 0.1, entrada: 0.12, respiro: 0.14, cauda: 0.28, cauda_final: 0.9, minimo: 1.2 };

export const simplificar = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");

export function resolverTempo(v, falas, onde) {
  if (typeof v === "number") return v;
  const m = /^f(\d+)(?:(\.fim)|:([^+\-]+))?([+-]\d+(?:\.\d+)?)?$/.exec(String(v));
  if (!m) throw new ErroHistoria(`${onde}: tempo "${v}" não entendi — use segundos, "f1", "f1.fim" ou "f1:palavra+0.2"`);
  const f = falas[Number(m[1]) - 1];
  if (!f) throw new ErroHistoria(`${onde}: "${v}" cita a fala ${m[1]}, mas o plano tem ${falas.length}`);
  let t = m[2] ? f.t1 : f.t0;
  if (m[3]) {
    const p = f.palavras.find((x) => simplificar(x.texto) === simplificar(m[3]));
    if (!p) throw new ErroHistoria(`${onde}: a palavra "${m[3]}" não está na fala ${m[1]} ("${f.texto}")`);
    t = p.t0;
  }
  return r3(Math.max(0, t + Number(m[4] ?? 0)));
}

// Troca, em toda a árvore, em/ate → t/ate (segundos) e "marcos" → lista de segundos.
export function resolverArvore(o, falas, onde) {
  if (Array.isArray(o)) return o.map((x) => resolverArvore(x, falas, onde));
  if (!o || typeof o !== "object") return o;
  const s = {};
  for (const [k, v] of Object.entries(o)) {
    if (k === "em") s.t = resolverTempo(v, falas, onde);
    else if (k === "ate") s.ate = resolverTempo(v, falas, onde);
    else if (k === "marcos") s.marcos = v.map((x) => resolverTempo(x, falas, onde));
    else if (k === "falas") continue;
    else s[k] = resolverArvore(v, falas, onde);
  }
  return s;
}

// vozes: lista na ordem das falas do roteiro → { duracao, palavras: [{ texto, t0, t1 }], boca: [0..1 a 30/s], arquivo }
export function montarHistoria(dados, vozes, { usuario = "", ganhoEfeito = 0.5 } = {}) {
  let inicio = 0, n = 0;
  const cenas = [], voz = [], legenda = [], efeitos = [];
  dados.planos.forEach((p, i) => {
    const onde = `plano ${i + 1}`, ultimo = i === dados.planos.length - 1;
    let t = i === 0 ? RITMO.entrada0 : RITMO.entrada;
    const falas = (p.falas ?? []).map((f, j) => {
      const v = vozes[n++];
      if (!v) throw new ErroHistoria(`${onde}: a fala ${j + 1} não tem voz gerada — rode scripts/voz.mjs`);
      t += (j ? RITMO.respiro : 0) + (f.pausa ?? 0);
      const x = { quem: f.quem, texto: f.texto, t0: r3(t), t1: r3(t + v.duracao), boca: v.boca, palavras: v.palavras.map((w) => ({ texto: w.texto, t0: r3(t + w.t0), t1: r3(t + w.t1) })), arquivo: v.arquivo };
      t = x.t1;
      return x;
    });
    const duracao = r3(Math.max(p.minimo ?? RITMO.minimo, t + (p.cauda ?? (ultimo ? RITMO.cauda_final : RITMO.cauda))));
    const r = resolverArvore(p, falas, onde);
    const cena = { ...r, tipo: "historia", inicio: r3(inicio), fim: r3(inicio + duracao), falas: falas.map(({ arquivo, ...f }) => f) };
    cenas.push(cena);
    for (const f of falas) {
      voz.push({ arquivo: f.arquivo, t: r3(inicio + f.t0), duracao: r3(f.t1 - f.t0) });
      legenda.push({ quem: f.quem, palavras: f.palavras.map((w) => ({ texto: w.texto, t0: r3(inicio + w.t0), t1: r3(inicio + w.t1) })) });
    }
    if (i && p.corte !== "seco") efeitos.push({ t: r3(Math.max(0, inicio - 0.06)), efeito: "whoosh", ganho: ganhoEfeito * 0.5 });
    for (const s of r.sons ?? []) efeitos.push({ t: r3(inicio + s.t), efeito: s.som, ganho: s.ganho ?? ganhoEfeito });
    inicio = cena.fim;
  });
  return { formato: "historia", classes: CLASSES.reel, usuario, duracao: r3(inicio), loop: false, cenas, voz, legenda: blocosDaLegenda(legenda), efeitos: efeitos.sort((a, b) => a.t - b.t) };
}

// Legenda discreta: blocos curtos (até 3 palavras ou 18 letras), quebrando na pontuação.
export function blocosDaLegenda(falas, { maxPalavras = 3, maxLetras = 18 } = {}) {
  const blocos = [];
  for (const f of falas) {
    let b = [];
    const fecha = () => { if (b.length) blocos.push({ quem: f.quem, texto: b.map((w) => w.texto).join(" "), t0: b[0].t0, t1: b.at(-1).t1 }); b = []; };
    for (const w of f.palavras) {
      const letras = b.reduce((s, x) => s + x.texto.length + 1, 0) + w.texto.length;
      if (b.length && (b.length >= maxPalavras || letras > maxLetras)) fecha();
      b.push(w);
      if (/[.,!?…:;]$/.test(w.texto)) fecha();
    }
    fecha();
  }
  // cada bloco fica na tela até o próximo, se o intervalo for curto (sem piscar)
  blocos.forEach((b, i) => { const prox = blocos[i + 1]; b.t1 = r3(prox && prox.t0 - b.t1 < 0.35 ? prox.t0 : b.t1 + 0.15); });
  return blocos;
}
