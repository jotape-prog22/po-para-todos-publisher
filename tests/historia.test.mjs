import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { montarHistoria, resolverTempo, blocosDaLegenda, RITMO } from "../design-system/motion/historia/tempo.mjs";
import { estadoDe, POSES, HUMORES } from "../design-system/motion/historia/personagem.mjs";
import { validarHistoria, vozesEstimadas, lerVozes, ErroHistoria } from "../design-system/scripts/historia.mjs";
import { argsMixagem } from "../design-system/scripts/motion/mixagem.mjs";
import { CENARIOS } from "../design-system/motion/historia/cenarios/index.mjs";
import { OBJETOS } from "../design-system/motion/historia/objetos/index.mjs";

const voz = (texto, duracao = 2) => { const ws = texto.split(" "); return { arquivo: `${ws[0]}.wav`, duracao, boca: [0.5], palavras: ws.map((w, i) => ({ texto: w, t0: (i * duracao) / ws.length, t1: ((i + 1) * duracao) / ws.length })) }; };
const dados = () => ({ titulo: "T", planos: [
  { fundo: "cor", falas: [{ quem: "bia", texto: "De novo? Esse ônibus!" }], letreiros: [{ em: "f1:ônibus", texto: "X", ate: "f1.fim" }], sons: [{ em: "f1:novo+0.1", som: "pop" }] },
  { fundo: "ponto", elenco: [{ quem: "bia", acoes: [{ em: "f2", pose: "duvida" }] }], falas: [{ quem: "narrador", texto: "Calma, Bia." }, { quem: "bia", texto: "Tá bom.", pausa: 0.5 }] },
] });
const vozes = () => [voz("De novo? Esse ônibus!"), voz("Calma, Bia.", 1), voz("Tá bom.", 1)];

test("a fala manda na duração: cada plano dura as suas falas, o respiro, a pausa e a cauda", () => {
  const c = montarHistoria(dados(), vozes());
  assert.equal(c.cenas[0].fim, RITMO.entrada0 + 2 + RITMO.cauda);
  assert.equal(Number((c.cenas[1].fim - c.cenas[1].inicio).toFixed(3)), Number((RITMO.entrada + 1 + RITMO.respiro + 0.5 + 1 + RITMO.cauda_final).toFixed(3)));
  assert.equal(c.duracao, c.cenas[1].fim);
  assert.deepEqual(c.voz.map((v) => v.arquivo), ["De.wav", "Calma,.wav", "Tá.wav"]);
});

test("tempos ancorados na fala viram segundos do plano; palavra sem acento e pontuação casa", () => {
  const c = montarHistoria(dados(), vozes());
  assert.equal(c.cenas[0].letreiros[0].t, 1.6);
  assert.equal(c.cenas[0].letreiros[0].ate, 2.1);
  assert.equal(c.efeitos.find((e) => e.efeito === "pop").t, 0.7);
  assert.equal(c.cenas[1].elenco[0].acoes[0].t, c.cenas[1].falas[1].t0);
  assert.throws(() => resolverTempo("f1:trem", c.cenas[0].falas, "plano 1"), /palavra "trem" não está na fala 1/);
  assert.throws(() => resolverTempo("f9", c.cenas[0].falas, "plano 1"), /cita a fala 9/);
  assert.throws(() => resolverTempo("depois", [], "plano 1"), ErroHistoria);
});

test("legenda: blocos curtos, quebra na pontuação e não mistura quem fala", () => {
  const b = blocosDaLegenda([{ quem: "bia", palavras: voz("De novo? Esse ônibus me odeia muito!").palavras }, { quem: "narrador", palavras: voz("Calma.").palavras }]);
  assert.equal(b[0].texto, "De novo?");
  assert.ok(b.every((x) => x.texto.split(" ").length <= 3));
  assert.equal(b.at(-1).quem, "narrador");
});

test("validarHistoria: aponta fundo, pessoa, pose, humor, objeto e fala longa que não existem/cabem", () => {
  assert.deepEqual(validarHistoria(dados()), []);
  const d = dados();
  d.planos[0].fundo = "lua"; d.planos[1].elenco = [{ quem: "bia", pose: "voar", humor: "azul" }, { quem: "eva" }]; d.planos[1].objetos = [{ tipo: "ovni" }]; d.planos[1].falas[0].texto = "a".repeat(200);
  const e = validarHistoria(d).join("\n");
  for (const x of ['fundo "lua"', 'pose "voar"', 'humor "azul"', '"eva"', 'objeto "ovni"', "200 caracteres"]) assert.ok(e.includes(x), x);
  assert.ok(validarHistoria({ titulo: "T", planos: [{ fundo: "cor" }] }).some((x) => x.includes("primeiro quadro")));
});

test("lerVozes: sem voz ou com roteiro mudado, manda rodar scripts/voz.mjs", () => {
  const pasta = mkdtempSync(join(tmpdir(), "hist-")), d = dados();
  assert.throws(() => lerVozes(d, pasta), /falta a voz/);
  mkdirSync(join(pasta, "voz"));
  const falas = d.planos.flatMap((p) => p.falas).map((f, i) => ({ ...f, ...vozesEstimadas(d)[i], arquivo: `${i}.wav` }));
  writeFileSync(join(pasta, "voz/voz.json"), JSON.stringify({ falas }));
  assert.equal(lerVozes(d, pasta)[0].arquivo, join(pasta, "voz", "0.wav"));
  d.planos[0].falas[0].texto = "Outra coisa!";
  assert.throws(() => lerVozes(d, pasta), /o roteiro mudou/);
});

test("estadoDe: ação muda pose e humor e chega ao alvo; antes dela nada muda", () => {
  const m = { quem: "bia", x: 100, pose: "parado", humor: "neutro", acoes: [{ t: 1, pose: "comemora", humor: "feliz", x: 300, dur: 0.5 }] };
  assert.deepEqual(estadoDe(m, 0.9).d, POSES.parado.d);
  const s = estadoDe(m, 2);
  assert.equal(s.x, 300); assert.equal(s.d[1], POSES.comemora.d[1]); assert.equal(s.humor.curva, HUMORES.feliz.curva);
  assert.ok(estadoDe(m, 1.25).andando > 0);
});

test("todo cenário e todo objeto sabe se desenhar", () => {
  for (const [n, c] of Object.entries(CENARIOS)) assert.equal(typeof c.desenhar, "function", n);
  for (const [n, o] of Object.entries(OBJETOS)) assert.equal(typeof o.desenhar, "function", n);
});

test("mixagem com voz: falas no instante certo e a Trilha abaixa enquanto alguém fala", () => {
  const a = argsMixagem({ duracao: 10, trilha: { arquivo: "t.mp3", ganho: 0.3 }, voz: [{ arquivo: "a.wav", t: 0.1 }, { arquivo: "b.wav", t: 3 }], saida: "s.wav", normalizar: true });
  const f = a[a.indexOf("-filter_complex") + 1];
  assert.ok(f.includes("adelay=100|100") && f.includes("adelay=3000|3000"));
  assert.ok(f.includes("sidechaincompress=")); assert.ok(f.includes("[0:a][tb][voz]amix=inputs=3")); assert.ok(f.includes("loudnorm=I=-14"));
});

test("voz.mjs: só refaz a fala que mudou; pronúncia e take pedido mudam o id; legenda avisa que a voz é sintética", async () => {
  const { gerarVoz, textoDito } = await import("../scripts/voz.mjs");
  const { gerarLegenda } = await import("../scripts/legenda.mjs");
  assert.equal(textoDito({ texto: "Dijkstra e Dijkstras" }, { Dijkstra: "Dêicstra" }), "Dêicstra e Dijkstras");
  assert.equal(textoDito({ texto: "X", dito: "xis" }), "xis");
  const pasta = mkdtempSync(join(tmpdir(), "voz-")), d = { ...dados(), tipo: "historia", legenda: { gancho: "G", corpo: "C", hashtags_tema: ["#A", "#B", "#C"] } };
  const gravar = () => writeFileSync(join(pasta, "reel.json"), JSON.stringify(d));
  const pedidos = [], vozes = { motor: "gemini", vozes: Object.fromEntries(["narrador", "bia"].map((q) => [q, { voxcpm: { estilo: q } }])) };
  const sintetizar = async (p) => { pedidos.push(p.falas.map((f) => f.texto)); p.falas.forEach((f) => writeFileSync(join(p.saida, `${f.id}.wav`), "")); return Object.fromEntries(p.falas.map((f) => [f.id, { duracao: 1, palavras: [], boca: [], acerto: 1, ouvido: f.texto }])); };
  const op = { motor: "voxcpm", vozes, sintetizar, log: () => {} };
  gravar(); await gerarVoz(pasta, op); await gerarVoz(pasta, op);
  assert.equal(pedidos.length, 1);
  d.planos[1].falas[0].texto = "Calma, gente."; gravar(); await gerarVoz(pasta, op);
  assert.deepEqual(pedidos[1], ["Calma, gente."]);
  await gerarVoz(pasta, { ...op, refazer: 3 });
  assert.deepEqual(pedidos[2], ["Tá bom."]);
  assert.match(gerarLegenda(pasta, { reel: true }), /vozes geradas por computador/);
});

test("lerChave: lê GEMINI_API_KEY do .env; vazia ou ausente explica o que fazer", async () => {
  const { lerChave } = await import("../scripts/voz.mjs");
  const arq = join(mkdtempSync(join(tmpdir(), "env-")), ".env");
  assert.throws(() => lerChave(arq), /falta a chave do Gemini/);
  writeFileSync(arq, "# GEMINI_API_KEY=x\nGEMINI_API_KEY=\n"); assert.throws(() => lerChave(arq), /falta a chave/);
  writeFileSync(arq, 'GEMINI_API_KEY = "abc"\n'); assert.equal(lerChave(arq), "abc");
});

test("voz.mjs: aproveita as falas guardadas por uma síntese que parou no meio", async () => {
  const { gerarVoz } = await import("../scripts/voz.mjs");
  const pasta = mkdtempSync(join(tmpdir(), "voz-")), d = { ...dados(), tipo: "historia" };
  writeFileSync(join(pasta, "reel.json"), JSON.stringify(d));
  const vozes = { motor: "voxcpm", vozes: Object.fromEntries(["narrador", "bia"].map((q) => [q, { voxcpm: { estilo: q } }])) };
  const um = (f) => ({ duracao: 1, palavras: [], boca: [], acerto: 1, ouvido: f.texto }), pedidos = [];
  const sintetizar = async (p) => {
    pedidos.push(p.falas.length);
    const faz = pedidos.length === 1 ? p.falas.slice(0, 1) : p.falas;
    for (const f of faz) { writeFileSync(join(p.saida, `${f.id}.wav`), ""); writeFileSync(join(p.saida, `${f.id}.json`), JSON.stringify(um(f))); }
    if (pedidos.length === 1) throw new Error("cota");
    return Object.fromEntries(faz.map((f) => [f.id, um(f)]));
  };
  const op = { vozes, sintetizar, log: () => {} };
  await assert.rejects(gerarVoz(pasta, op), /cota/);
  const falas = await gerarVoz(pasta, op);
  assert.equal(pedidos[1], pedidos[0] - 1);
  assert.equal(falas.length, d.planos.flatMap((p) => p.falas ?? []).length);
});
