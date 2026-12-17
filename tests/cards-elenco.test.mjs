// Tirinha, Colinha (cards com o elenco das Historinhas) e stories "historia" (Desafio da turma).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, existsSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ctxFalso, kitFalso, textos } from "./ajudas-motion.mjs";
import { validarElenco, composicoesDosCards, composicaoDoAvisoElenco } from "../design-system/scripts/cards-elenco.mjs";
import { gerarCards, validarCards, ErroCards } from "../design-system/scripts/gerar-cards.mjs";
import { gerarStoryAviso } from "../design-system/scripts/gerar-story-aviso.mjs";
import { composicoesDeStories, ErroStoryVideo } from "../design-system/scripts/gerar-story-video.mjs";
import { desenharCartao, quebrarLinhas, bocaDe, instanteDeOlhosAbertos } from "../design-system/motion/historia/cartao.mjs";
import { olhosFechados } from "../design-system/motion/historia/personagem.mjs";
import { ELENCO } from "../design-system/motion/historia/elenco.mjs";
import { precisaChecagem } from "../scripts/checagem.mjs";
import { P } from "../design-system/motion/historia/paleta.mjs";
import { gerarLegenda } from "../scripts/legenda.mjs";
import { VOLTAS, tamanhoDaVolta, voltasPossiveis } from "../design-system/motion/historia/objetos/mapa-entrega.mjs";
import { PLANO } from "../design-system/motion/historia/objetos/chapa.mjs";
import { ITENS, ponto } from "../design-system/motion/historia/objetos/ponto-de-pedido.mjs";
import { HORAS, DIA } from "../design-system/motion/historia/objetos/metas.mjs";
import { MERCADOS, LISTA } from "../design-system/motion/historia/objetos/compras.mjs";
import { COISAS, espacos } from "../design-system/motion/historia/objetos/bagagem.mjs";
import { CABE } from "../design-system/motion/historia/objetos/mala-conta.mjs";

const quadro = (extra = {}) => ({ fundo: "padaria", camera: { x: 540, y: 1100, z: 1 }, elenco: [{ quem: "ze", x: 790, humor: "surpreso" }, { quem: "cida", x: 220 }], baloes: [{ quem: "ze", texto: "Que fila! Vou abrir mais um caixa.", x: 700, y: 420 }], ...extra });
const tirinha = () => ({ tipo: "tirinha", cards: [
  { tipo: "quadros", titulo: ["SEU ZÉ ABRIU", "MAIS UM CAIXA"], quadros: [quadro()] },
  { tipo: "quadros", quadros: [quadro({ narracao: "Uma semana depois" })] },
  { tipo: "quadros", quadros: [quadro(), quadro({ baloes: [] })] },
  { tipo: "conceito", titulo: "GARGALO", texto: "A fila anda no ritmo da etapa mais lenta.", cor: "azulEscuro", elenco: [{ quem: "ze", x: 800, y: 900 }] },
] });
const colinha = () => ({ tipo: "colinha", cards: [
  { tipo: "capa", titulo: ["A CEIA", "SEM ATRASO"], fundo: "cozinha", elenco: [{ quem: "cida", x: 540 }] },
  { tipo: "passo", titulo: "Liste tudo", texto: "O que tem de fazer, e quanto demora.", elenco: [{ quem: "cida", x: 200 }] },
  { tipo: "passo", titulo: "Comece pela mais longa", texto: "O resto cabe na folga.", elenco: [{ quem: "cida", x: 200 }] },
  { tipo: "resumo", titulo: "A CEIA SEM ATRASO", itens: [{ titulo: "Liste", texto: "tudo e quanto demora" }, { titulo: "Comece", texto: "pela mais longa" }], pergunta: "Qual é o seu peru?" },
] });

test("tirinha e colinha válidas passam, por validarCards também", () => {
  assert.deepEqual(validarElenco(tirinha()), []);
  assert.deepEqual(validarElenco(colinha()), []);
  assert.deepEqual(validarCards(tirinha()), []);
  assert.deepEqual(validarCards(colinha()), []);
});

test("validação da tirinha: de 4 a 6 cards, título no primeiro, conceito no último, quem fala está no quadro", () => {
  const com = (f) => { const d = tirinha(); f(d); return validarElenco(d).join("\n"); };
  assert.match(com((d) => d.cards.splice(1, 1)), /4 a 6 cards; há 3/);
  assert.match(com((d) => delete d.cards[0].titulo), /primeiro card precisa de "titulo"/);
  assert.match(com((d) => d.cards.reverse()), /último card é o conceito/);
  assert.match(com((d) => { d.cards[1].quadros[0].baloes[0].quem = "leo"; }), /card 2, quadro 1: o balão é de "leo", que não está no quadro/);
  assert.match(com((d) => { d.cards[1].quadros[0].baloes[0].texto = "a".repeat(120); }), /balão com 120 caracteres — máximo 90/);
  assert.match(com((d) => { d.cards[1].quadros[0].fundo = "lua"; }), /fundo "lua" não existe/);
  assert.match(com((d) => { d.cards[1].quadros[0].elenco[0].pose = "voar"; }), /pose "voar" não existe/);
  assert.match(com((d) => { d.cards[1].quadros[0].objetos = [{ tipo: "ovni" }]; }), /objeto "ovni" não existe/);
  assert.match(com((d) => { d.cards[1].quadros[0].balões = []; }), /campo "balões" não existe/);
  assert.match(com((d) => { d.cards[3].cor = "#fff"; }), /cor "#fff" não está em paleta/);
  assert.match(com((d) => { d.cards[2].quadros = []; }), /de 1 a 3 quadros/);
});

test("validação da colinha: capa primeiro, resumo no fim, só passos no meio", () => {
  const com = (f) => { const d = colinha(); f(d); return validarElenco(d).join("\n"); };
  assert.match(com((d) => d.cards.pop()), /último card é o resumo/);
  assert.match(com((d) => d.cards.shift()), /primeiro card é a capa/);
  assert.match(com((d) => { d.cards[1].texto = ""; }), /card 2 \(passo\): falta "texto"/);
  assert.match(com((d) => { d.cards[3].itens = []; }), /resumo precisa de "itens"/);
});

test("quebrarLinhas respeita a largura e a quebra escrita à mão", () => {
  const ctx = ctxFalso(); ctx.font = "800 50px Poppins";   // 30 px por letra no medidor falso
  assert.deepEqual(quebrarLinhas(ctx, "um dois três", 240), ["um dois", "três"]);
  assert.deepEqual(quebrarLinhas(ctx, "um\ndois", 900), ["um", "dois"]);
});

test("o rabicho aponta para a boca: acompanha posição, altura e escala da pessoa", () => {
  const a = bocaDe({ quem: "ze", x: 500, y: 1560, escala: 1 }, 0), b = bocaDe({ quem: "ze", x: 700, y: 1560, escala: 2 }, 0);
  assert.ok(Math.abs(a.x - 500) < 60 && a.y < 1560 - 400);
  assert.ok(b.x > a.x && b.y < a.y);
});

test("ninguém sai de olho fechado no card", () => {
  const todos = Object.keys(ELENCO).map((quem) => ({ quem }));
  for (const base of [0, 3, 30]) { const t = instanteDeOlhosAbertos(todos, base); assert.ok(todos.every((m) => !olhosFechados(ELENCO[m.quem], t))); }
});

test("todo card se desenha: título, balão, narração, contador e @", () => {
  for (const d of [tirinha(), colinha()]) {
    const comps = composicoesDosCards(d, { usuario: "po" });
    assert.equal(comps.length, d.cards.length);
    comps.forEach((c, i) => {
      const ctx = ctxFalso(); desenharCartao(ctx, c, kitFalso());
      const s = textos(ctx).map((x) => x.s).join(" ");
      assert.ok(s.includes(`${i + 1}/${d.cards.length}`), `contador do card ${i + 1}`);
      assert.ok(s.includes("@po"));
      if (d.tipo === "tirinha" && i === 1) assert.ok(s.includes("Que fila!") && s.includes("UMA SEMANA DEPOIS"));
      if (d.tipo === "colinha" && i === 0) assert.ok(s.includes("SALVA ESSA") && s.includes("A CEIA"));
      if (d.tipo === "colinha" && i === 3) assert.ok(s.includes("Qual é o seu peru?"));
    });
  }
});

test("gerarCards grava um PNG por card, apaga os que sobraram e recusa o inválido", async () => {
  const pasta = mkdtempSync(join(tmpdir(), "elenco-"));
  writeFileSync(join(pasta, "cards.json"), JSON.stringify(tirinha()));
  writeFileSync(join(pasta, "card-06.png"), "lixo");
  const vistos = [];
  const saidas = await gerarCards(pasta, { fotografar: async (comps, arquivos) => { vistos.push(...comps); arquivos.forEach((a) => writeFileSync(a, "png")); return arquivos; } });
  assert.deepEqual(saidas.map((s) => s.split("/").pop()), ["card-01.png", "card-02.png", "card-03.png", "card-04.png"]);
  assert.equal(vistos[0].formato, "cartao");
  assert.ok(!existsSync(join(pasta, "card-06.png")));
  writeFileSync(join(pasta, "cards.json"), JSON.stringify({ ...tirinha(), cards: [] }));
  await assert.rejects(async () => gerarCards(pasta), ErroCards);
  writeFileSync(join(pasta, "cards.json"), JSON.stringify(tirinha()));
  await assert.rejects(async () => gerarCards(pasta, { soHtml: true }), /não tem versão em HTML/);
});

test("tirinha e colinha exigem Checagem e têm CTA próprio, sem pedir like, com o aviso dos personagens desenhados", () => {
  assert.ok(precisaChecagem("tirinha") && precisaChecagem("colinha"));
  const pasta = mkdtempSync(join(tmpdir(), "leg-"));
  writeFileSync(join(pasta, "legenda.json"), JSON.stringify({ gancho: "G", corpo: "C", autores: null, hashtags_tema: ["#A", "#B", "#C"] }));
  const texto = (d) => { writeFileSync(join(pasta, "cards.json"), JSON.stringify(d)); return gerarLegenda(pasta); };
  const t = texto(tirinha()), c = texto(colinha());
  assert.match(t, /Manda/); assert.match(c, /Salve/);
  for (const x of [t, c]) { assert.match(x, /Personagens desenhados/); assert.doesNotMatch(x, /\blike|curt[ae]/i); }
});

test("story de aviso: o elenco da capa no story, com o título e VEJA NO FEED, sem Trilha nem voz", async () => {
  for (const d of [tirinha(), colinha()]) {
    const comp = composicaoDoAvisoElenco(d, { usuario: "po" });
    assert.equal(comp.formato, "historia");
    assert.equal(comp.duracao, 8);
    assert.deepEqual(comp.voz, []);
    const json = JSON.stringify(comp.cenas[0]);
    assert.ok(json.includes("VEJA NO FEED") && json.includes(d.cards[0].titulo[0]));
    const pasta = mkdtempSync(join(tmpdir(), "aviso-"));
    writeFileSync(join(pasta, "cards.json"), JSON.stringify(d));
    const vistos = [];
    await gerarStoryAviso(pasta, { renderizar: async (c, o) => { vistos.push(c); return o.mp4; }, mixar: async () => null, biblioteca: { trilhas: [], efeitos: [] } });
    assert.equal(vistos[0].formato, "historia");
  }
});

const desafio = (planos) => ({ tipo: "stories", publicacao: "api", stories: [{ tipo: "historia", planos }] });
test("story historia: mudo, de 12 a 16 s, só Efeitos, marca abaixo da barra do app", () => {
  const [c] = composicoesDeStories(desafio([{ fundo: "cor", minimo: 7, elenco: [{ quem: "bia" }], sons: [{ em: 1, som: "pop" }] }, { fundo: "cor", minimo: 6 }]));
  assert.equal(c.formato, "historia");
  assert.equal(c.duracao, 13);
  assert.ok(c.marca.y >= 250);
  assert.deepEqual([c.voz, c.legenda], [[], []]);
  assert.ok(c.efeitos.some((e) => e.efeito === "pop"));
});

test("story historia: mensagens em português para fala, duração, zona segura e vocabulário", () => {
  const erro = (planos, re) => assert.throws(() => composicoesDeStories(desafio(planos)), (e) => e instanceof ErroStoryVideo && re.test(e.message));
  erro([{ fundo: "cor", minimo: 13, falas: [{ quem: "bia", texto: "Oi" }] }], /story 1, plano 1: story não tem voz/);
  erro([{ fundo: "cor", minimo: 5 }], /story 1: 5 s; um story do elenco tem de 12 a 16 s/);
  erro([{ fundo: "cor", minimo: 13, letreiros: [{ texto: "X", y: 180 }] }], /zona segura/);
  erro([{ fundo: "lua", minimo: 13 }], /story 1, plano 1: fundo "lua" não existe/);
  assert.equal(composicoesDeStories({ tipo: "stories", stories: [{ duracao: 8, titulo: "Oi", linhas: ["x"] }, { tipo: "historia", planos: [{ fundo: "cor", minimo: 12 }] }] }).length, 2);
});

test("os conteúdos prontos do repositório continuam válidos", async () => {
  const { readdirSync } = await import("node:fs");
  const raiz = new URL("../instagram/", import.meta.url);
  for (const p of readdirSync(raiz)) {
    const arq = new URL(`${p}/cards.json`, raiz);
    if (!existsSync(arq)) continue;
    const d = JSON.parse(readFileSync(arq, "utf8"));
    if (["tirinha", "colinha"].includes(d.tipo)) assert.deepEqual(validarCards(d), [], p);
  }
});

test("destaque que atravessa a quebra de linha do balão continua na linha de baixo", () => {
  const d = tirinha(); d.cards[1].quadros[0].baloes[0] = { quem: "ze", texto: "Isso dá *vinte e nove* horas", x: 540, y: 300, larg: 420 };
  const ctx = ctxFalso(), vermelhos = []; ctx.fillText = (t) => { if (ctx.fillStyle === P.vermelho) vermelhos.push(t.trim()); };
  desenharCartao(ctx, composicoesDosCards(d, { usuario: "po" })[1], kitFalso());
  assert.equal(vermelhos.filter(Boolean).join(" "), "vinte e nove");
});

test("resumo aceita tabela no lugar dos itens, e nota no fim", () => {
  const d = colinha(); d.cards[3] = { tipo: "resumo", titulo: "T", tabela: { colunas: ["o quê", "compre com"], larguras: [2, 1], linhas: [["café", "400 g"], ["", ""]] }, nota: "por dia × dias" };
  assert.deepEqual(validarElenco(d), []);
  const ctx = ctxFalso(); desenharCartao(ctx, composicoesDosCards(d, { usuario: "po" })[3], kitFalso());
  const s = textos(ctx).map((x) => x.s).join(" "); assert.ok(s.includes("400 g") && s.includes("por dia"));
});

test("as contas desenhadas batem com a resposta: entrega, chapa, pedido, metas, mercados e mala", () => {
  assert.deepEqual(VOLTAS.map(tamanhoDaVolta), [12, 14, 18]);
  assert.deepEqual([3, 5, 10].map(voltasPossiveis), [3, 60, 1814400]);
  assert.deepEqual(PLANO.flat().sort(), ["A1", "A2", "B1", "B2", "C1", "C2"]);
  for (const m of PLANO) assert.notEqual(m[0][0], m[1][0], "os dois lados do mesmo pão não assam juntos");
  assert.deepEqual(ITENS.map(ponto), [400, 600, 16]);
  assert.deepEqual([HORAS, DIA], [29, 24]);
  const cobre = (...ms) => LISTA.every((i) => ms.some((m) => MERCADOS[m].itens.includes(i)));
  assert.ok(cobre("azul", "verde") && !cobre("mercadao", "azul") && !cobre("mercadao", "verde"));
  const melhor = ["toalha", "casaco", "tenis"]; assert.equal(melhor.reduce((s, q) => s + espacos(q), 0), CABE); assert.equal(melhor.reduce((s, q) => s + COISAS[q].nota, 0), 17);
});

test("os conteúdos do elenco no repositório se desenham do começo ao fim", async () => {
  const { readdirSync } = await import("node:fs"); const { desenharHistoria } = await import("../design-system/motion/historia/quadro.mjs");
  const raiz = new URL("../instagram/", import.meta.url); let n = 0;
  for (const p of readdirSync(raiz)) {
    const c = new URL(`${p}/cards.json`, raiz), s = new URL(`${p}/stories.json`, raiz);
    if (existsSync(c)) { const d = JSON.parse(readFileSync(c, "utf8")); if (["tirinha", "colinha"].includes(d.tipo)) for (const x of composicoesDosCards(d, { usuario: "po" })) { desenharCartao(ctxFalso(), x, kitFalso()); n++; } }
    if (existsSync(s)) { const d = JSON.parse(readFileSync(s, "utf8")); if (d.stories.some((x) => x.tipo === "historia")) for (const x of composicoesDeStories(d)) for (let t = 0; t < x.duracao; t += 1.3) { desenharHistoria(ctxFalso(), x, t, kitFalso()); n++; } }
  }
  assert.ok(n > 40);
});
