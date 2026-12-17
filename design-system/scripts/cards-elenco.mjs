// Tirinha e Colinha: cards do feed desenhados com o elenco das Historinhas (cards.json com "tipo":
// "tirinha" ou "colinha"). Valida o JSON, monta a composição de cada card e fotografa na página do motor.
// Quem desenha é design-system/motion/historia/cartao.mjs; formato e exemplos em instagram/GUIA-ELENCO.md.

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { resolverArvore } from "../motion/historia/tempo.mjs";
import { CLASSES } from "../motion/composicao.mjs";
import { P } from "../motion/historia/paleta.mjs";
import { CARTAO } from "../motion/historia/cartao.mjs";
import { validarMundo, composicaoMuda } from "./historia.mjs";
import { abrirPlayer } from "./motion/renderizar.mjs";

export const TIPOS_DO_ELENCO = ["tirinha", "colinha"];
export const ehDoElenco = (tipo) => TIPOS_DO_ELENCO.includes(tipo);
export const DURACAO_AVISO = 8;
const { tipos } = JSON.parse(readFileSync(new URL("../instagram/formatos.json", import.meta.url), "utf8"));

// Limites em caracteres: o que cabe com a letra legível no celular (400 px de largura).
export const LIMITES_ELENCO = { titulo: 44, linhaTitulo: 22, balao: 90, narracao: 44, conceito: 230, passo: 110, tituloPasso: 40, item: 34, textoItem: 110, pergunta: 40 };
const L = LIMITES_ELENCO;

const CENA = ["fundo", "opcoes", "camera", "elenco", "objetos", "instante", "bocas"];
const CAMPOS = {
  quadro: [...CENA, "baloes", "narracao", "letreiros", "altura"],
  quadros: ["titulo", "cor_titulo", "tam", "quadros"],
  conceito: ["titulo", "tam", "texto", "cor", "letra", "elenco", "objetos", "instante"],
  capa: [...CENA, "baloes", "titulo", "cor_titulo", "tam", "selo"],
  passo: ["numero", "titulo", "texto", "cor", "elenco", "objetos", "balao", "instante"],
  resumo: ["titulo", "conceito", "cor", "cor_titulo", "itens", "tabela", "nota", "nota_larg", "pergunta", "pergunta_y", "pergunta_larg", "vao", "recuo", "larg", "elenco", "objetos", "instante"],
};
// Cada tipo: o primeiro card, os do meio e o último, com o nome que a mensagem usa.
const SEQUENCIA = {
  tirinha: { primeiro: ["quadros", "de quadros (com o título)"], meio: "quadros", ultimo: ["conceito", "o conceito"] },
  colinha: { primeiro: ["capa", "a capa"], meio: "passo", ultimo: ["resumo", "o resumo"] },
};

const tamanho = (s) => [].concat(s ?? "").join(" ").length;

function validarCena(c, n, campos, erros) {
  for (const k of Object.keys(c)) if (k !== "tipo" && !campos.includes(k)) erros.push(`${n}: campo "${k}" não existe (${campos.join(", ")})`);
  erros.push(...validarMundo(c, n));
  for (const [campo, valor] of [["cor", c.cor], ["cor_titulo", c.cor_titulo]]) if (valor != null && !P[valor]) erros.push(`${n}: ${campo === "cor" ? "" : "cor_titulo: "}cor "${valor}" não está em paleta.mjs`);
  for (const b of c.baloes ?? []) {
    if (!b.texto?.trim()) erros.push(`${n}: balão sem "texto"`);
    else if (b.texto.length > L.balao) erros.push(`${n}: balão com ${b.texto.length} caracteres — máximo ${L.balao}; divida em dois`);
    if (!(c.elenco ?? []).some((m) => m.quem === b.quem)) erros.push(`${n}: o balão é de "${b.quem}", que não está no quadro`);
    if (typeof b.x !== "number" || typeof b.y !== "number") erros.push(`${n}: balão precisa de "x" e "y" (o meio dele, em pixels do card)`);
  }
  if (c.narracao && c.narracao.length > L.narracao) erros.push(`${n}: narração com ${c.narracao.length} caracteres — máximo ${L.narracao}`);
}

function exigirTexto(c, campo, n, max, erros) {
  const t = tamanho(c[campo]);
  if (!t || ![].concat(c[campo]).join("").trim()) erros.push(`${n}: falta "${campo}"`);
  else if (t > max) erros.push(`${n}: "${campo}" tem ${t} caracteres — máximo ${max}`);
}

export function validarElenco(dados) {
  const erros = [], { min, max } = tipos[dados.tipo], seq = SEQUENCIA[dados.tipo], cards = Array.isArray(dados.cards) ? dados.cards : [];
  if (cards.length < min || cards.length > max) erros.push(`post do tipo ${dados.tipo} tem de ${min} a ${max} cards; há ${cards.length}`);
  if (dados.cor != null && !P[dados.cor]) erros.push(`cor "${dados.cor}" não está em paleta.mjs`);
  cards.forEach((c, i) => {
    const esperado = i === 0 ? seq.primeiro[0] : i === cards.length - 1 ? seq.ultimo[0] : seq.meio, n = `card ${i + 1}`;
    if (c.tipo !== esperado) {
      erros.push(i === 0 ? `${dados.tipo}: o primeiro card é ${seq.primeiro[1]}` : i === cards.length - 1 ? `${dados.tipo}: o último card é ${seq.ultimo[1]}` : `${n}: no meio da ${dados.tipo} só entram cards "${seq.meio}"`);
      if (!CAMPOS[c.tipo] || c.tipo === "quadro") return;
    }
    if (c.tipo === "quadros") {
      for (const k of Object.keys(c)) if (k !== "tipo" && !CAMPOS.quadros.includes(k)) erros.push(`${n}: campo "${k}" não existe (${CAMPOS.quadros.join(", ")})`);
      if (i === 0 && !tamanho(c.titulo)) erros.push(`${dados.tipo}: o primeiro card precisa de "titulo"`);
      if (tamanho(c.titulo) > L.titulo) erros.push(`${n}: "titulo" tem ${tamanho(c.titulo)} caracteres — máximo ${L.titulo}`);
      if (!c.quadros?.length || c.quadros.length > 3) erros.push(`${n}: um card tem de 1 a 3 quadros`);
      (c.quadros ?? []).forEach((q, k) => { const nq = `${n}, quadro ${k + 1}`; if (!q.fundo) erros.push(`${nq}: falta "fundo"`); validarCena(q, nq, CAMPOS.quadro, erros); });
      return;
    }
    validarCena(c, n, CAMPOS[c.tipo], erros);
    if (c.tipo === "conceito") { exigirTexto(c, "titulo", `${n} (conceito)`, L.titulo, erros); exigirTexto(c, "texto", `${n} (conceito)`, L.conceito, erros); }
    if (c.tipo === "capa") { exigirTexto(c, "titulo", `${n} (capa)`, L.titulo, erros); if (!c.fundo) erros.push(`${n} (capa): falta "fundo"`); }
    if (c.tipo === "passo") { exigirTexto(c, "titulo", `${n} (passo)`, L.tituloPasso, erros); exigirTexto(c, "texto", `${n} (passo)`, L.passo, erros); if (!c.elenco?.length) erros.push(`${n} (passo): quem explica? falta "elenco"`); }
    if (c.tipo === "resumo") {
      exigirTexto(c, "titulo", `${n} (resumo)`, L.titulo, erros);
      if (tamanho(c.conceito) > L.titulo) erros.push(`${n}: "conceito" tem ${tamanho(c.conceito)} caracteres — máximo ${L.titulo}`);
      if (!c.itens?.length && !c.tabela) erros.push(`${n}: o resumo precisa de "itens" (um por passo) ou de "tabela"`);
      (c.itens ?? []).forEach((it, k) => { exigirTexto(it, "titulo", `${n}, item ${k + 1}`, L.item, erros); if (tamanho(it.texto) > L.textoItem) erros.push(`${n}, item ${k + 1}: "texto" tem ${tamanho(it.texto)} caracteres — máximo ${L.textoItem}`); });
      if (tamanho(c.pergunta) > L.pergunta) erros.push(`${n}: "pergunta" tem ${tamanho(c.pergunta)} caracteres — máximo ${L.pergunta}`);
    }
  });
  return erros;
}

export function composicoesDosCards(dados, { usuario = "" } = {}) {
  return dados.cards.map((card, i) => ({ formato: "cartao", classes: CLASSES.reel, usuario, duracao: 0, cenas: [], i, total: dados.cards.length, cor: dados.cor ?? null, card: resolverArvore(card, [], `card ${i + 1}`) }));
}

// Abre a página do motor uma vez e fotografa cada card (o alto do canvas, 1080×1350).
export async function fotografarCards(comps, arquivos) {
  const { page, fechar } = await abrirPlayer(comps[0]);
  try {
    for (const [i, comp] of comps.entries()) {
      await page.evaluate((c) => window.__carregar(c), comp);
      writeFileSync(arquivos[i], await page.screenshot({ type: "png", clip: { x: 0, y: 0, width: CARTAO.largura, height: CARTAO.altura } }));
    }
    return arquivos;
  } finally { await fechar(); }
}

export async function gerarCardsDoElenco(dados, pasta, { usuario = "", so = null, fotografar = fotografarCards } = {}) {
  const todos = composicoesDosCards(dados, { usuario }).filter((c) => !so || c.i === so - 1);
  return fotografar(todos, todos.map((c) => join(pasta, `card-${String(c.i + 1).padStart(2, "0")}.png`)));
}

// Story de aviso do post: a cena da capa na tela cheia, com o título, e "VEJA NO FEED". "aviso" no cards.json
// ajusta a câmera e troca a cena, se a da capa não servir na vertical: { camera, elenco, objetos, letreiro_y }.
export function composicaoDoAvisoElenco(dados, { usuario = "" } = {}) {
  const capa = dados.cards[0], cena = capa.quadros?.[0] ?? capa, a = dados.aviso ?? {}, linhas = [].concat(capa.titulo);
  const cam = { x: 540, y: 960, z: 1, ...a.camera };
  const { fundo, opcoes, elenco = [], objetos = [] } = { ...cena, ...a };
  const plano = {
    fundo, opcoes, objetos: [...objetos, { tipo: "caixa-texto", camada: "tela", em: 1.1, texto: "VEJA NO FEED", y: a.faixa_y ?? 1560, tam: 70, cor: "amarelo", letra: "marinho", fonte: "titulo" },
      { tipo: "caixa-texto", camada: "tela", em: 0.1, texto: dados.tipo === "tirinha" ? "TIRINHA NOVA" : "COLINHA NOVA", y: 330, x: 560, tam: 48, cor: "vermelho", letra: "branco" }],
    elenco: elenco.map((m, i) => ({ ...m, acoes: [...(m.acoes ?? []), { em: 1.1 + i * 0.12, pulo: 46 }, { em: 5 + i * 0.12, pulo: 40 }] })),
    camera: [{ em: 0, ...cam }, { em: DURACAO_AVISO, ...cam, z: cam.z * 1.06, curva: "linear" }],
    letreiros: [{ em: 0.25, texto: linhas, y: a.letreiro_y ?? 380 + linhas.length * 66, cor: "amarelo", tam: 132 }],
    sons: [{ em: 0.25, som: "impacto" }, { em: 1.1, som: "pop" }], minimo: DURACAO_AVISO,
  };
  return composicaoMuda([plano], { usuario });
}
