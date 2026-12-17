#!/usr/bin/env node
// Gera a voz de uma Historinha (reel.json com "tipo": "historia"): um WAV por fala e voz/voz.json, com o
// tempo de cada palavra e a abertura da boca. Só refaz as falas que mudaram.
//
//   node scripts/voz.mjs instagram/<pasta>                  # usa o motor de design-system/audio/vozes.json
//   node scripts/voz.mjs instagram/<pasta> --motor gemini   # Charon e cia. (o padrão), com a chave do .env daqui
//   node scripts/voz.mjs instagram/<pasta> --refazer 3      # outro take só da fala 3 (ou 3,8)
//   node scripts/voz.mjs --ancoras [bia]                    # redesenha a voz local de todos (ou de uma pessoa)
//
// Vozes e estilos: design-system/audio/vozes.json. Pronúncia: "dito" na fala (o que a voz lê) ou a lista
// "pronuncia" de vozes.json. Decisão e licenças: docs/adr/0013.

import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, unlinkSync } from "node:fs";
import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const DIR_VOZ = join(homedir(), ".po-para-todos", "voz");
const PYTHON = join(DIR_VOZ, "mlx", "bin", "python");
// A chave do Gemini fica no .env DESTE repositório (ignorado pelo git). Nunca se lê o .env de outro projeto.
export function lerChave(arquivo = join(RAIZ, ".env")) {
  const linha = existsSync(arquivo) ? readFileSync(arquivo, "utf8").split(/\r?\n/).find((l) => /^\s*GEMINI_API_KEY\s*=/.test(l)) : null;
  const chave = linha?.slice(linha.indexOf("=") + 1).trim().replace(/^["']|["']$/g, "");
  if (!chave) throw new ErroVoz('falta a chave do Gemini — abra o arquivo .env na raiz do projeto, cole a chave depois de GEMINI_API_KEY= e salve (README, "Voz das Historinhas")');
  return chave;
}
export class ErroVoz extends Error {}

export const lerVozes = () => JSON.parse(readFileSync(join(RAIZ, "design-system/audio/vozes.json"), "utf8"));

// A âncora é um trecho sintético curto que fixa o timbre da pessoa (voz desenhada por descrição, nunca clonada de gente).
export const caminhoAncora = (quem) => join(RAIZ, "design-system/audio/vozes", `${quem}.wav`);

export async function gerarAncoras(so = null, { vozes = lerVozes(), sintetizar = rodarPython } = {}) {
  const nomes = Object.keys(vozes.vozes).filter((q) => !so || q === so);
  if (!nomes.length) throw new ErroVoz(`"${so}" não está em vozes.json`);
  mkdirSync(dirname(caminhoAncora("x")), { recursive: true });
  await sintetizar({ candidatos: vozes.candidatos ?? 5, provas: join(DIR_VOZ, "provas"), ancoras: nomes.map((quem) => ({ quem, ...vozes.vozes[quem].qwen, ancora: caminhoAncora(quem) })) });
  return nomes;
}

export function textoDito(fala, pronuncia = {}) {
  if (fala.dito) return fala.dito;
  return Object.entries(pronuncia).reduce((s, [de, para]) => s.replace(new RegExp(`(?<![\\p{L}])${de}(?![\\p{L}])`, "gu"), para), fala.texto);
}

// Uma fala → o pedido para a síntese. O id muda quando muda o texto, a voz ou o take pedido.
export function pedidoDaFala(fala, vozes, motor, variacao = 0) {
  const v = vozes.vozes[fala.quem]?.[motor];
  if (!v) throw new ErroVoz(`vozes.json não tem a voz "${motor}" de "${fala.quem}"`);
  const voz = { motor, ...v, semente: (v.semente ?? 7) + variacao * 1009 };
  if (motor === "qwen") { voz.ancora = caminhoAncora(fala.quem); delete voz.descricao; }
  else if (fala.estilo) voz.estilo = `${v.estilo ?? ""} ${fala.estilo}`.trim();
  const dito = textoDito(fala, vozes.pronuncia);
  const id = `${fala.quem}-${createHash("sha256").update(JSON.stringify([dito, { ...voz, ancora: voz.ancora && existsSync(voz.ancora) ? createHash("sha256").update(readFileSync(voz.ancora)).digest("hex") : undefined }])).digest("hex").slice(0, 10)}`;
  return { id, texto: fala.texto, dito, voz };
}

function rodarPython(pedido) {
  return new Promise((ok, falha) => {
    const p = spawn(PYTHON, [join(RAIZ, "scripts/voz.py")], { stdio: ["pipe", "pipe", "inherit"], env: { ...process.env, HF_HUB_DISABLE_PROGRESS_BARS: "1" } });
    let s = "";
    p.stdout.on("data", (d) => { s += d; });
    p.on("error", falha);
    p.on("close", (c) => (c === 0 ? ok(JSON.parse(s.trim().split("\n").at(-1))) : falha(new ErroVoz(`a síntese parou (código ${c})`))));
    p.stdin.end(JSON.stringify(pedido));
  });
}

export async function gerarVoz(pasta, { motor = null, refazer = null, vozes = lerVozes(), sintetizar = rodarPython, log = console.log } = {}) {
  const dados = JSON.parse(readFileSync(join(pasta, "reel.json"), "utf8"));
  if (!["historia", "livre"].includes(dados.tipo)) throw new ErroVoz('só reel.json com "tipo": "historia" ou "livre" tem narração');
  const m = motor ?? dados.motor_voz ?? vozes.motor, dir = join(pasta, "voz"), indice = join(dir, "voz.json");
  mkdirSync(dir, { recursive: true });
  const antigas = existsSync(indice) ? JSON.parse(readFileSync(indice, "utf8")).falas : [];
  const falas = dados.planos.flatMap((p) => p.falas ?? []);
  const pedidos = falas.map((f, i) => {
    const antes = antigas[i]?.texto === f.texto ? antigas[i].variacao ?? 0 : 0;
    const variacao = [].concat(refazer ?? []).includes(i + 1) ? antes + 1 : antes;
    return { ...pedidoDaFala(f, vozes, m, variacao), quem: f.quem, variacao };
  });
  const prontas = new Map(antigas.filter((a) => existsSync(join(dir, a.arquivo))).map((a) => [a.id, a]));
  // falas que saíram numa rodada interrompida (cota do dia, internet): um JSON por fala, ao lado do WAV
  for (const p of pedidos) {
    const avulsa = join(dir, `${p.id}.json`);
    if (!prontas.has(p.id) && existsSync(avulsa) && existsSync(join(dir, `${p.id}.wav`))) prontas.set(p.id, JSON.parse(readFileSync(avulsa, "utf8")));
  }
  const faltam = [...new Map(pedidos.filter((p) => !prontas.has(p.id)).map((p) => [p.id, p])).values()];
  let novas = {};
  if (faltam.length) {
    log(`gerando ${faltam.length} de ${falas.length} falas (${m})…`);
    const chave_gemini = m === "gemini" ? lerChave() : undefined;
    novas = await sintetizar({ saida: dir, takes: vozes.takes ?? 3, falas: faltam.map(({ id, texto, dito, voz }) => ({ id, texto, dito, voz })), chave_gemini });
  }
  const saida = pedidos.map((p) => { const x = novas[p.id] ?? prontas.get(p.id); return { id: p.id, quem: p.quem, texto: p.texto, variacao: p.variacao, arquivo: `${p.id}.wav`, duracao: x.duracao, acerto: x.acerto, ouvido: x.ouvido, palavras: x.palavras, boca: x.boca }; });
  writeFileSync(indice, JSON.stringify({ motor: m, falas: saida }) + "\n");
  const usados = new Set(saida.map((s) => s.arquivo));
  for (const a of readdirSync(dir)) if ((a.endsWith(".wav") && !usados.has(a)) || (a.endsWith(".json") && a !== "voz.json")) unlinkSync(join(dir, a));
  saida.forEach((s, i) => log(`${s.acerto < 0.93 ? "⚠" : "✔"} ${i + 1} ${s.quem} ${s.duracao.toFixed(1)} s ${Math.round(s.acerto * 100)}% «${s.ouvido}»`));
  return saida;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const a = process.argv.slice(2), val = (n) => (a.includes(n) ? a[a.indexOf(n) + 1] : null), pasta = a.find((x, i) => !x.startsWith("--") && !a[i - 1]?.startsWith("--"));
  try {
    if (a.includes("--ancoras")) { console.log(`vozes prontas: ${(await gerarAncoras(a[a.indexOf("--ancoras") + 1] ?? null)).join(", ")}`); process.exit(0); }
    if (!pasta) throw new ErroVoz("uso: node scripts/voz.mjs instagram/<pasta> [--motor qwen|voxcpm|gemini] [--refazer N]");
    if (!existsSync(PYTHON)) throw new ErroVoz(`não achei ${PYTHON} — instale a voz local (README, "Voz das Historinhas")`);
    await gerarVoz(resolve(pasta), { motor: val("--motor"), refazer: val("--refazer")?.split(",").map(Number) ?? null });
  } catch (e) { if (e instanceof ErroVoz || e.code === "ENOENT") { console.error(`erro: ${e.message}`); process.exit(1); } throw e; }
}
