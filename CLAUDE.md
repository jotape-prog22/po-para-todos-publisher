# PO para Todos — publisher

Pipeline de produção do canal Pesquisa Operacional para Todos (UNIRIO): vídeos, do tema ao link no YouTube, e posts do Instagram, do `post.md` ao link. Quem usa este repositório pode não saber programar — escreva para essa pessoa: passos numerados, comando exato, o que esperar na tela.

## Fluxo de um vídeo
`/video` encadeia as skills em `.claude/skills/`: `roteiro` → `titulo-descricao` → `slides` → `miniatura` → `publicar`, com paradas para aprovar o roteiro e gravar. Cada skill também funciona sozinha. Vocabulário em `CONTEXT.md`; exemplo completo em `videos/folgas-complementares/`.

Scripts (Node ≥ 22, `npm install` uma vez):
- `node scripts/roteiro.mjs videos/<slug>/roteiro.md` — valida o roteiro.
- `node design-system/scripts/gerar-slides.mjs videos/<slug>` — `slides.json` → `slides.pptx`.
- `node scripts/descricao.mjs videos/<slug>` — monta a descrição em `metadados.json`.
- `node design-system/scripts/gerar-miniatura.mjs …` — ver `design-system/miniaturas/GUIA-AGENTE.md`.
- `node design-system/scripts/recortar-tela.mjs <url> --saida instagram/<pasta>/tela-x.png` — recorte de tela de um site para o campo `imagem` dos cards (capa e ideia).
- `node design-system/scripts/gerar-story.mjs videos/<slug>` — `story.png` de vídeo novo (a skill `publicar` chama).
- `node design-system/scripts/gerar-story-video.mjs instagram/<pasta>` — `stories.json` → `story-NN.mp4` (sequência de stories em vídeo; stickers e ordem em `stories.md` da pasta; `--ver`: prévia no navegador, com som).
- `node design-system/scripts/gerar-story-aviso.mjs instagram/<pasta>` — `story-aviso.mp4` de post novo (`--ver`: prévia no navegador, com som).
- `node scripts/checagem.mjs instagram/<pasta>` — valida `checagem.json` e imprime o resumo da Checagem.
- `node scripts/citacao.mjs --candidatos <videos/<slug> | instagram/<pasta>>` — trechos para um post `citacao`.
- `node scripts/corte.mjs --candidatos videos/<slug>` — trechos de vídeo público para um reel.
- `node design-system/scripts/gerar-reel.mjs instagram/<pasta>` — `reel.json` → `reel.mp4` (`--ver`: prévia no navegador, com som).
- `node scripts/voz.mjs instagram/<pasta>` — voz de uma Historinha (Gemini TTS, narrador Charon, chave `GEMINI_API_KEY` no `.env` daqui, que só a pessoa preenche; `--motor qwen` é a reserva local; `--refazer N`; `--ancoras [quem]` redesenha as vozes locais). Vozes em `design-system/audio/vozes.json`.
- `node design-system/scripts/gerar-reel.mjs instagram/<pasta> --folha` — folha de contato (1 quadro/s) de uma Historinha, mesmo antes da voz.
- `npm run chamadas` — galeria das Chamadas (a Cena de abertura dos reels) no navegador, com som; `npm run chamadas -- <nome>` filtra.
- `node scripts/audio.mjs [--medir <arquivo>]` — biblioteca de Trilhas e Efeitos sonoros (`design-system/audio/biblioteca.json`, só licença gratuita explícita, `docs/adr/0012`); `--medir` dá BPM e primeira batida de uma faixa nova.
- `node scripts/agenda.mjs …` — a agenda de publicações (`--adicionar`, `--distribuir`, `--status`, `--mover`, `--reabrir`, `--remover`, `--enfileirar`, `--enviar`, `--atualizar`, `--configurar-nuvem`); `npm run revisar` abre a revisão em bloco.
- `node scripts/publicar-agenda.mjs [--simular]` — o que o workflow `publicar-agenda.yml` roda a cada 30 min; `--simular` não toca na Meta. Quem acorda o workflow é um despertador no cron-job.org (`workflow_dispatch` às :00/:30); o cron do GitHub (:07/:37) é só reserva, porque atrasa horas (README, "Publicar na nuvem (agenda)").
- `npm run calibrar` — abre no navegador a calibração dos formatos do Instagram (posts, stories, reels lado a lado, com a interface do app por cima); "Gravar no CSS" escreve no `:root` de `design-system/instagram/*.css`. Amostras em `design-system/instagram/amostras-calibracao.json`.
- `npm test` — testes; as pastas `videos/folgas-complementares/` e `instagram/2026-09-20-kruskal-1956/` (incluindo `checagem.json`) são fixtures: não as altere sem atualizar os testes.

Upload é sempre privado (`docs/adr/0003`). `canal.json` guarda links, playlists, rodapés e o repositório.

## Fluxo de um post do Instagram
`/post instagram/<data>-<slug>` (skill `post`): `post.md` → `cards.json` + `checagem.json` + `legenda.json` → `gerar-cards.mjs`, `scripts/checagem.mjs` e `scripts/legenda.mjs` → parada para aprovar (cards, legenda, story de aviso e o resumo da Checagem) → `node scripts/instagram.mjs --publicar` e `--publicar-story … story-aviso.mp4`. Tipos: `artigo`, `aviso`, `curiosidade`, `citacao`, `tirinha`, `colinha`. Guia em `design-system/instagram/GUIA-AGENTE.md`; tokens em `~/.po-para-todos/instagram.json` (`docs/adr/0006`); mídia passa pelo branch `midia` (`docs/adr/0005`). `artigo`, `curiosidade`, `tirinha` e `colinha` não publicam sem `checagem.json` (`docs/adr/0009`).

`/stories instagram/<data>-<slug>` (skill `stories`): quiz "respondido" ou sequência didática → `stories.json` + `checagem.json` → `gerar-story-video.mjs` → parada → `--publicar-stories` (sem sticker; com sticker é manual, `docs/adr/0007`).

`/reel instagram/<data>-<slug>` (skill `reel`): corte de vídeo publicado (`scripts/corte.mjs --candidatos`, `yt-dlp`, `docs/adr/0008`) ou cenas do zero → `reel.json` → `gerar-reel.mjs` + `legenda.mjs --reel` → parada → `--publicar-reel`.

`/historinha <tema>` (skill `historinha`): **Historinha**, o formato principal de vídeo curto — elenco fixo desenhado, narrador e voz sintética (`docs/adr/0013`), para YouTube Shorts e Reels. `reel.json` com `tipo: "historia"` → Checagem → `--folha` → `voz.mjs` → `gerar-reel.mjs` + `legenda.mjs --reel` → parada. Vocabulário de planos, poses e objetos em `design-system/motion/historia/GUIA.md`.

**Reel livre** (`reel.json` com `tipo: "livre"`): narrador + visual próprio do vídeo, desenhado pelo `cena.mjs` da pasta (simulação, mapa, 3D do Blender, colagem, tipografia) — `design-system/motion/LIVRE.md`, `docs/adr/0015`. `--rascunho` grava `rascunho.mp4` antes da voz.

Reels, stories e story de aviso saem do motor de motion (`design-system/motion/`, Canvas2D no Chrome, `docs/adr/0011`): cada Cena tem um `tipo` (`texto`, `impacto`, `odometro`, `grafo`, `conta`, `grafico`, `tabela` e as Chamadas `pergunta`, `riscado`, `digitado`, `spoiler`, `mito-fato`, `desafio` — `design-system/motion/GUIA.md`) e a geometria vem do mesmo CSS da calibração. Reel de Cenas leva Trilha e Efeitos; story só Efeitos; Corte só o áudio original. Mídia na agenda ou no branch `fila` não se regera.

**Tirinha** e **Colinha** (tipos de `cards.json`) e **Desafio da turma** (`stories.json` com stories `"tipo": "historia"`) usam o elenco das Historinhas parado ou sem voz: `design-system/instagram/GUIA-ELENCO.md`, `docs/adr/0014`. Mesmos comandos (`gerar-cards.mjs`, `gerar-story-video.mjs`), com Checagem obrigatória.

`/pacote` (skill `pacote`): post + story de aviso + reel, nessa ordem, cada um com sua parada; só por pedido — `/video` nunca dispara nada do Instagram. Story de vídeo novo é sempre manual (sticker de link); story de aviso e sequências sem sticker saem pela API.

`/agendar` (skill `agendar`): junta vários conteúdos de `instagram/` numa fila, dá datas pela semana-modelo (`instagram/agenda-modelo.json`), abre a revisão em bloco, sobe a mídia aprovada para o branch `fila` e envia a agenda ao GitHub; o workflow `publicar-agenda.yml` publica sozinho (`docs/adr/0010`). Tokens na nuvem vêm de Secrets/Variables, não de `~/.po-para-todos`. Story de vídeo novo e sequência com sticker continuam manuais e nunca entram na agenda.

## Design system (`design-system/`)
- `tokens.json` é a fonte da verdade; `tokens.css` é gerado por `design-system/scripts/gerar-tokens-css.mjs` — nunca edite o .css à mão.
- `README.md`, `fundamentos-slides.md` e `fundamentos-youtube.md` foram extraídos de material real: não reescreva sem perguntar.
- Modelos vivos em `design-system/components/` (abra `index.html`) — referência visual; os slides reais saem em PPTX (`docs/adr/0001`).

## Miniaturas do YouTube
Para gerar a miniatura de um vídeo, siga `design-system/miniaturas/GUIA-AGENTE.md` — catálogo de tópicos, formatos, ícones e o gerador `design-system/scripts/gerar-miniatura.mjs`.

## Quando for mudar a pipeline (desenvolvimento)
1. Desenhar: `/grill-me`; se a mudança cria ou muda um termo de `CONTEXT.md` ou uma decisão, `/grill-with-docs` (registra ADR em `docs/adr/`). **Não use `superpowers:brainstorming` neste repositório** (`docs/adr/0004`).
2. Planejar: superpowers `writing-plans` (planos em `docs/superpowers/plans/`).
3. Executar: superpowers `executing-plans` ou `subagent-driven-development`, com TDD (`npm test`) e `verification-before-completion`.
