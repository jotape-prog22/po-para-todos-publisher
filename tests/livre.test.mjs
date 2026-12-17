import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { validarLivre, composicaoLivre } from "../design-system/scripts/historia.mjs";
import { validarReel, gerarReel } from "../design-system/scripts/gerar-reel.mjs";

const legenda = { gancho: "G", corpo: "C", hashtags_tema: ["#A", "#B", "#C"] };
const fala = (texto, quem = "narrador") => ({ quem, texto });
const dados = (planos) => ({ tipo: "livre", titulo: "T", planos, legenda });

test("reel livre: só o narrador fala, e plano sem fala precisa de minimo", () => {
  assert.deepEqual(validarLivre(dados([{ falas: [fala("Olha isso.")] }, { minimo: 2 }])), []);
  assert.match(validarLivre(dados([{ falas: [fala("Oi", "bia")] }]))[0], /só o narrador/);
  assert.match(validarLivre(dados([{}]))[0], /"minimo"/);
  assert.match(validarLivre(dados([{ falas: [fala("x".repeat(191))] }]))[0], /máximo 190/);
});

test("reel livre: sem cena.mjs na pasta, o erro diz o que falta", () => {
  const pasta = mkdtempSync(join(tmpdir(), "livre-"));
  assert.ok(validarReel(dados([{ minimo: 20 }]), { pasta }).some((e) => e.includes("cena.mjs")));
});

test("reel livre: marcos viram segundos e o módulo aponta para a pasta, com ou sem fala", () => {
  const raiz = mkdtempSync(join(tmpdir(), "livre-")), pasta = join(raiz, "instagram", "x");
  const comp = composicaoLivre(dados([{ falas: [fala("O avião já está atrasado.")], luz: { em: "f1:atrasado" } }]), pasta, raiz, { estimar: true });
  assert.equal(comp.formato, "livre");
  assert.equal(comp.modulo, "/instagram/x/cena.mjs");
  assert.ok(comp.cenas[0].luz.t > 0.5);
  assert.equal(composicaoLivre(dados([{ minimo: 16 }]), pasta, raiz).duracao, 16);
});

test("--rascunho grava rascunho.mp4 sem pedir a voz; o vídeo final pede", async () => {
  const pasta = mkdtempSync(join(tmpdir(), "livre-"));
  writeFileSync(join(pasta, "cena.mjs"), "export function desenhar() {}");
  writeFileSync(join(pasta, "reel.json"), JSON.stringify(dados([{ falas: [fala("Olha isso.")], minimo: 16 }])));
  const gravados = [], injecoes = { renderizar: async (c, s) => gravados.push(s.mp4), mixar: async (c) => { assert.equal(c.voz.length, 0); return null; } };
  await gerarReel(pasta, { rascunho: true, ...injecoes });
  assert.ok(gravados[0].endsWith("rascunho.mp4"));
  await assert.rejects(gerarReel(pasta, injecoes), /falta a voz/);
});
