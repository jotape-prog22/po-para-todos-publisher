---
name: historinha
description: Faz uma Historinha do PO para Todos — vídeo vertical de 25 a 50 s com personagens desenhados, narrador e voz sintética gratuita, que explica um conceito de Pesquisa Operacional numa situação do dia a dia — para YouTube Shorts e Reels, do roteiro ao MP4, parando para a pessoa aprovar. Use quando a pessoa pedir uma historinha, um vídeo com voz, com personagens, um short ou "explica X com um exemplo do dia a dia".
---

# Historinha

Diga antes: "Vou escrever, dar voz e montar o vídeo para você ver; só publico depois do seu sim."

Leia `design-system/motion/historia/GUIA.md` (formato, elenco, poses, objetos) e use como régua `instagram/2026-12-17-onibus-paradoxo-da-inspecao/`, `2026-12-19-padaria-do-jornaleiro/` e `2026-12-21-almoco-caminho-critico/`.

## 1. Roteiro (o que decide tudo)

- **Comece pelo aborrecimento, não pelo conceito.** A 1ª fala é de um personagem, no quadro 0, reclamando de algo que todo mundo já viveu ("Esse ônibus me odeia!").
- Estrutura: reclamação → virada do narrador → demonstração visual → o nome do conceito (uma vez, no meio) → o que fazer → piada que fecha a história → "Manda pra quem…".
- Frases de 3 a 12 palavras, de gente falando. Um ou dois números falados no máximo; o resto só na tela. Leia em voz alta.
- 90 a 115 palavras ao todo. O final paga a 1ª cena (o sonho que sobrou agora faltou).
- O conceito tem de ser PO de verdade e a conta tem de fechar. Não repita tema já publicado (`ls instagram/`).

## 2. Checagem (ADR-0009)

Toda frase de fato e todo número da tela entram em `checagem.json` (`onde: "plano N"`), com fonte aberta de verdade ou conta refeita por outro caminho. Número inventado para o exemplo: diga isso em "como" e na legenda. `node scripts/checagem.mjs instagram/<pasta>`.

## 3. Montar

1. `reel.json` com `tipo: "historia"`. Cenário ou objeto que falte: crie em `design-system/motion/historia/` (um arquivo, uma linha no `index.mjs`).
2. `node design-system/scripts/gerar-reel.mjs instagram/<pasta> --folha` → abra `folha.png` e seja crítico: algo muda a cada 2–3 s? alguém cortado? quadro vazio? texto encavalado?
3. `node scripts/voz.mjs instagram/<pasta>` → toda fala com ✔ (refaça as ⚠). Palavra mal dita: `"dito"` na fala, com a grafia que soa certo ("Dêicstra").
4. Rode a folha de novo (os tempos agora são os da voz), depois `gerar-reel.mjs` e `node scripts/legenda.mjs instagram/<pasta> --reel`.

## 4. **PARADA**: aprovação

Mostre o `reel.mp4`, a legenda e o resumo da Checagem (destaque "Não confirmei"). Peça para ouvir com som: você não ouve, só mede. **Não avance sem um sim explícito.**

## 5. Publicar

- Reels: pela agenda (skill `agendar`) ou `node scripts/instagram.mjs --publicar-reel instagram/<pasta>`.
- YouTube Shorts: MCP youtube, `reel.mp4`, título e descrição de `reel.json` → `youtube`, sempre **privado** (ADR-0003); a pessoa torna público.
