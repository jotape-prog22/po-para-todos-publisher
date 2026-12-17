// Historinha (reel.json com "tipo": "historia"): valida os planos, junta a voz gerada por scripts/voz.mjs
// e monta a composição. Formato do JSON e vocabulário: design-system/motion/historia/GUIA.md.

import { existsSync, readFileSync, mkdtempSync, rmSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { montarHistoria, ErroHistoria, simplificar } from "../motion/historia/tempo.mjs";
import { ELENCO } from "../motion/historia/elenco.mjs";
import { POSES, HUMORES } from "../motion/historia/personagem.mjs";
import { CENARIOS } from "../motion/historia/cenarios/index.mjs";
import { OBJETOS } from "../motion/historia/objetos/index.mjs";
import { fotografar } from "./motion/renderizar.mjs";
import { MOVIMENTO } from "./motion/mixagem.mjs";

export { ErroHistoria };
export const FALA_MAX = 190;   // caracteres: fala longa cansa e a voz perde energia

const lista = (o) => Object.keys(o).join(", ");

// Cenário, pessoas e objetos de um plano (ou de um quadro de Tirinha/Colinha): só o que existe no vocabulário.
export function validarMundo(p, n) {
  const erros = [];
  if (p.fundo != null && !CENARIOS[p.fundo]) erros.push(`${n}: fundo "${p.fundo}" não existe (${lista(CENARIOS)})`);
  for (const m of p.elenco ?? []) {
    if (!ELENCO[m.quem]) { erros.push(`${n}: "${m.quem}" não está no elenco (${lista(ELENCO)})`); continue; }
    for (const a of [m, ...(m.acoes ?? [])]) {
      if (a.pose && !POSES[a.pose]) erros.push(`${n}: pose "${a.pose}" não existe (${lista(POSES)})`);
      if (a.humor && !HUMORES[a.humor]) erros.push(`${n}: humor "${a.humor}" não existe (${lista(HUMORES)})`);
    }
  }
  for (const o of p.objetos ?? []) if (!OBJETOS[o.tipo]) erros.push(`${n}: objeto "${o.tipo}" não existe (${lista(OBJETOS)})`);
  return erros;
}

export function validarHistoria(dados) {
  const erros = [];
  if (!dados.titulo?.trim()) erros.push('historia: falta "titulo"');
  if (!Array.isArray(dados.planos) || !dados.planos.length) return [...erros, 'historia: precisa de uma lista "planos"'];
  dados.planos.forEach((p, i) => {
    const n = `plano ${i + 1}`;
    erros.push(...validarMundo({ ...p, fundo: p.fundo ?? "(vazio)" }, n));
    for (const f of p.falas ?? []) {
      if (f.quem !== "narrador" && !ELENCO[f.quem]) erros.push(`${n}: "${f.quem}" não está no elenco (narrador, ${lista(ELENCO)})`);
      if (!f.texto?.trim()) erros.push(`${n}: fala sem "texto"`);
      else if (f.texto.length > FALA_MAX) erros.push(`${n}: fala com ${f.texto.length} caracteres — máximo ${FALA_MAX}; divida em duas`);
    }
  });
  if (dados.planos[0] && !dados.planos[0].falas?.length) erros.push("plano 1: alguém tem de falar já no primeiro quadro");
  return erros;
}

// ---------- reel livre: narração (ou só texto) + o visual próprio da pasta, em cena.mjs ----------

export function validarLivre(dados, pasta = null) {
  const erros = [];
  if (!dados.titulo?.trim()) erros.push('livre: falta "titulo"');
  if (pasta && !existsSync(join(pasta, "cena.mjs"))) erros.push("livre: falta cena.mjs na pasta (o desenho do vídeo)");
  if (!Array.isArray(dados.planos) || !dados.planos.length) return [...erros, 'livre: precisa de uma lista "planos"'];
  dados.planos.forEach((p, i) => {
    const n = `plano ${i + 1}`;
    if (!p.falas?.length && !(p.minimo > 0)) erros.push(`${n}: sem "falas", precisa de "minimo" (a duração, em segundos)`);
    for (const f of p.falas ?? []) {
      if (f.quem !== "narrador") erros.push(`${n}: no reel livre só o narrador fala ("${f.quem}")`);
      if (!f.texto?.trim()) erros.push(`${n}: fala sem "texto"`);
      else if (f.texto.length > FALA_MAX) erros.push(`${n}: fala com ${f.texto.length} caracteres — máximo ${FALA_MAX}; divida em duas`);
    }
  });
  return erros;
}

// A mesma linha do tempo da Historinha (a fala manda), com o desenho de /instagram/<pasta>/cena.mjs.
export function composicaoLivre(dados, pasta, raiz, opcoes = {}) {
  return { ...composicaoDaHistoria(dados, pasta, opcoes), formato: "livre", modulo: `/${relative(raiz, join(pasta, "cena.mjs")).split(sep).join("/")}` };
}

// ---------- story mudo com o elenco (Desafio da turma) ----------

export const DURACAO_MUDA = { min: 12, max: 16 };   // segundos
export const ZONA_STORY = { cima: 250, baixo: 1670 };   // o app desenha por cima do resto

export function validarHistoriaMuda(s, rotulo) {
  if (!Array.isArray(s.planos) || !s.planos.length) return [`${rotulo}: precisa de uma lista "planos"`];
  const erros = s.planos.flatMap((p, i) => {
    const n = `${rotulo}, plano ${i + 1}`, e = validarMundo({ ...p, fundo: p.fundo ?? "(vazio)" }, n);
    if (p.falas?.length) e.push(`${n}: story não tem voz — troque "falas" por letreiros ou pelo objeto "caixa-texto"`);
    if (!(p.minimo > 0)) e.push(`${n}: plano mudo precisa de "minimo" (a duração, em segundos)`);
    for (const x of [...(p.letreiros ?? []), ...(p.objetos ?? []).filter((o) => o.tipo === "caixa-texto")]) if (x.y != null && (x.y < ZONA_STORY.cima + 60 || x.y > ZONA_STORY.baixo - 40)) e.push(`${n}: "${[].concat(x.texto).join(" ")}" está em y = ${x.y}, fora da zona segura do story (${ZONA_STORY.cima + 60} a ${ZONA_STORY.baixo - 40})`);
    return e;
  });
  const total = s.planos.reduce((t, p) => t + Number(p.minimo || 0), 0);
  if (!erros.length && (total < DURACAO_MUDA.min || total > DURACAO_MUDA.max)) erros.push(`${rotulo}: ${total} s; um story do elenco tem de ${DURACAO_MUDA.min} a ${DURACAO_MUDA.max} s`);
  return erros;
}

// A composição muda: sem voz, sem legenda e sem Trilha (ADR-0012); só Efeitos, e mais baixos que no reel.
export function composicaoMuda(planos, { usuario = "" } = {}) {
  return { ...montarHistoria({ planos }, [], { usuario, ganhoEfeito: MOVIMENTO.efeitos.ganho_story }), marca: { y: 262 } };
}

// Tempos aproximados (15 letras por segundo) para montar o visual antes de gerar a voz.
export function vozesEstimadas(dados) {
  return dados.planos.flatMap((p) => p.falas ?? []).map((f) => {
    const palavras = f.texto.split(/\s+/).filter(simplificar); let t = 0;
    const ws = palavras.map((w) => { const d = w.length / 15 + 0.05; const x = { texto: w, t0: t, t1: t + d }; t += d + (/[.,!?…:]$/.test(w) ? 0.18 : 0); return x; });
    return { duracao: t, palavras: ws, boca: Array.from({ length: Math.ceil(t * 30) }, (_, i) => 0.35 + 0.35 * Math.sin(i * 1.1)), arquivo: null };
  });
}

export function lerVozes(dados, pasta) {
  const arq = join(pasta, "voz", "voz.json");
  if (!existsSync(arq)) throw new ErroHistoria(`falta a voz — rode: node scripts/voz.mjs ${pasta}`);
  const { falas } = JSON.parse(readFileSync(arq, "utf8"));
  const roteiro = dados.planos.flatMap((p) => p.falas ?? []);
  const velha = roteiro.findIndex((f, i) => falas[i]?.texto !== f.texto || falas[i]?.quem !== f.quem);
  if (velha >= 0 || falas.length !== roteiro.length) throw new ErroHistoria(`o roteiro mudou depois da voz${velha >= 0 ? ` (fala "${roteiro[velha].texto}")` : ""} — rode de novo: node scripts/voz.mjs ${pasta}`);
  return falas.map((f) => ({ ...f, arquivo: join(pasta, "voz", f.arquivo) }));
}

export function composicaoDaHistoria(dados, pasta, { usuario = "", estimar = false } = {}) {
  const semFala = !dados.planos.some((p) => p.falas?.length);
  const vozes = semFala ? [] : estimar && !existsSync(join(pasta, "voz", "voz.json")) ? vozesEstimadas(dados) : lerVozes(dados, pasta);
  return montarHistoria(dados, vozes, { usuario, ganhoEfeito: MOVIMENTO.voz.ganho_efeitos });
}

// Um quadro por segundo numa imagem só, para conferir sem gravar o vídeo.
export async function folhaDeContato(comp, saida, { colunas = 8, passo = 1 } = {}) {
  const { default: ffmpeg } = await import("ffmpeg-static");
  const tmp = mkdtempSync(join(tmpdir(), "folha-"));
  try {
    const ts = []; for (let t = 0.5; t < comp.duracao; t += passo) ts.push(Number(t.toFixed(2)));
    const qs = await fotografar(comp, ts, join(tmp, "q"));
    const linhas = Math.ceil(qs.length / colunas);
    const r = spawnSync(ffmpeg, ["-y", "-loglevel", "error", ...qs.flatMap((q) => ["-i", q]), "-filter_complex",
      `${qs.map((_, i) => `[${i}:v]scale=270:-1[s${i}]`).join(";")};${qs.map((_, i) => `[s${i}]`).join("")}xstack=inputs=${qs.length}:layout=${qs.map((_, i) => `${(i % colunas) * 276}_${Math.floor(i / colunas) * 486}`).join("|")}:fill=white`, "-frames:v", "1", saida], { encoding: "utf8" });
    if (r.status) throw new ErroHistoria(`não consegui montar a folha (${linhas} linhas): ${r.stderr}`);
    return saida;
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}
