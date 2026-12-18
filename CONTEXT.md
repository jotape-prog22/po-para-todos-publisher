# Pipeline de vídeo — PO para Todos

Produção de um vídeo de aula do canal Pesquisa Operacional para Todos (UNIRIO), do tema ao link no YouTube. Uma pessoa decide (aprova o roteiro, grava, torna público); o Claude escreve e monta.

## Language

**Vídeo**:
Uma aula do canal, representada por uma pasta `videos/<slug>/` com todos os seus arquivos.
_Avoid_: aula (é o conteúdo, não a unidade de trabalho), projeto

**Slug**:
Identificador da pasta do vídeo: tema em minúsculas com hífens (`folgas-complementares`). Mesmo padrão dos ids de `catalogo.json`.
_Avoid_: nome da pasta, id

**Briefing**:
Formulário curto (`briefing.md`) que a pessoa preenche antes de tudo: tema, formato, duração alvo, público, playlist, vídeos relacionados.
_Avoid_: pauta, pedido

**Formato**:
Natureza do vídeo, um dos oito ids de `design-system/miniaturas/formatos.json` (tutorial, conceito, exercicio, serie, erros, comparativo, ferramenta, rapido). Decide a faixa da miniatura.
_Avoid_: tipo de vídeo, categoria

**Roteiro**:
`roteiro.md`: o que será dito e mostrado, em Gancho, Objetivos, Blocos e seções finais, cada parte com duração estimada.
_Avoid_: script, texto

**Gancho**:
Os primeiros ≤ 30 s do roteiro, abrindo com uma pergunta. É reaproveitado como primeiro parágrafo da descrição.
_Avoid_: introdução, abertura (é o nome do capítulo, não da seção)

**Bloco**:
Unidade numerada do roteiro com tipo (`conteudo` ou `exemplo`), duração, o que aparece no slide e a fala. Um bloco vira exatamente um slide e um capítulo.
_Avoid_: tópico, parte, seção

**Capítulo**:
Linha `mm:ss Título` da descrição do YouTube. Estimado pela soma das durações do roteiro; substituído pelos tempos reais antes de publicar.
_Avoid_: timestamp, marcador

**Slides**:
`slides.json` (um objeto por slide, derivado do roteiro) e `slides.pptx` (gerado). Tipos: capa, conteudo, exemplo, encerramento.
_Avoid_: deck, apresentação

**Metadados**:
`metadados.json`: títulos candidatos, título escolhido, fechamento, complemento do CTA, hashtags do tema, tags, capítulos e descrição final.
_Avoid_: SEO, informações do vídeo

**Miniatura**:
`miniatura.png`, 2560×1440, gerada por `gerar-miniatura.mjs` conforme `design-system/miniaturas/GUIA-AGENTE.md`.
_Avoid_: thumbnail, capa (é um tipo de slide)

**Publicação**:
Upload privado do vídeo com título, descrição, tags, miniatura e playlist, registrado em `publicacao.json`. Tornar público é ação manual da pessoa.
_Avoid_: postar, lançar

**Canal**:
`canal.json`: o que se repete em toda publicação — links, rodapé, hashtags fixas, playlists, categoria.
_Avoid_: configuração, settings

**Post**:
Uma publicação no Instagram, representada pela pasta `instagram/<AAAA-MM-DD>-<slug>/` (a data no nome é a de criação; quando sai é decidido pela Agenda). Tipos do primeiro corte: `artigo` (carrossel), `aviso` (card único), `curiosidade` (card "você sabia?") e `citacao` (trecho de vídeo/post).

_Avoid_: publicação (é o registro do upload), postagem

**Card**:
Uma imagem 1080×1350 de um post (`card-NN.png`), gerada de `cards.json` por `gerar-cards.mjs`. Tipos: `capa`, `ideia`, `fim`, `aviso`.
_Avoid_: slide, arte, imagem

**Legenda**:
`legenda.json` (gancho ≤ 125 caracteres, corpo, autores, hashtags do tema) e `legenda.txt` (montado por `scripts/legenda.mjs` com CTA e rodapé de `canal.json`).
_Avoid_: descrição (é a do YouTube), caption

**Story**:
Publicação de 1080×1920 do Instagram, que some em 24 h. Publicada pela API quando não leva sticker interativo; manual, pelo app, quando leva (link, quiz, enquete — a API não os desenha).
_Avoid_: stories, destaque

**Story de vídeo novo**:
`videos/<slug>/story.png`, gerado pela skill `publicar` ao final do vídeo, com o sticker de link para o vídeo que acabou de ficar público. Sempre manual — é o motivo do sticker, que a API não desenha. Um vídeo novo gera só esse story, nunca post de feed.
_Avoid_: story de lançamento

**Sequência de stories**:
Vários `story-NN.mp4` (gerados de `instagram/<pasta>/stories.json`) publicados um atrás do outro sobre um mesmo tema — um aviso de post novo, um quiz "respondido" (pergunta num story, resposta no seguinte, sem sticker). Publicada pela API quando nenhum story da sequência leva sticker interativo.
_Avoid_: stories em vídeo

**Checagem**:
Passo que confere se as afirmações de um post (fatos, números, a resposta de um quiz) se sustentam na fonte, antes da aprovação. Aparece explícita na parada de aprovação ("o que confirmei / o que não confirmei"), nunca silenciosa.
_Avoid_: fact-check, validação

**Reel**:
Vídeo curto vertical (9:16) do Instagram, publicado pela API. Nasce de um Corte de vídeo já publicado ou é escrito do zero, em Cenas, como uma Curiosidade mais longa. O de Cenas leva Trilha e Efeitos sonoros, sem narração; a Historinha e o Reel livre têm voz sintética (ADR-0013, ADR-0015).
_Avoid_: vídeo curto, short

**Historinha**:
Vídeo vertical de 25 a 50 s em que o elenco fixo (Bia, Seu Zé, Dona Cida, Léo) vive um problema do dia a dia e o narrador mostra o conceito de PO por trás. Feito de Planos, com voz sintética. Sai no YouTube Shorts e como Reel.
_Avoid_: esquete, animação, storytelling

**Reel livre**:
Reel narrado em que cada vídeo tem um visual próprio, desenhado para ele (simulação, mapa, 3D, colagem, tipografia em movimento), em vez do elenco das Historinhas ou das Cenas de texto. Feito de Planos, com voz sintética.
_Avoid_: reel de motion, reel especial

**Plano**:
Trecho contínuo de uma Historinha ou de um Reel livre: um cenário, quem está nele e as falas que mandam na sua duração.
_Avoid_: cena (a Cena é dos reels de texto e dos stories)

**Tirinha**:
Carrossel de humor (4 a 6 cards) em que o elenco das Historinhas vive uma cena em quadrinhos, com balões; o último card dá nome ao conceito. Feita para a pessoa mandar a alguém.
_Avoid_: quadrinho, meme, HQ

**Colinha**:
Carrossel de passo a passo (4 a 7 cards) que aplica um conceito de PO a uma tarefa do dia a dia; o último card resume tudo numa página. Feita para a pessoa salvar.
_Avoid_: tutorial, infográfico, dica

**Desafio da turma**:
Quiz respondido nos stories em que o problema é vivido pelo elenco das Historinhas, sem voz.
_Avoid_: enquete (essa é o sticker do app)

**Âncora de voz**:
Trecho sintético curto que fixa o timbre de uma pessoa do elenco; toda fala nova parte dele.
_Avoid_: clone, sample

**Cena**:
Trecho animado de um Reel do zero ou um story de uma Sequência de stories, com um tipo: `texto`, `grafo`, `conta`, `odometro`, `impacto`, `grafico`, `tabela` ou um dos tipos de Chamada.
_Avoid_: plate, slide, tela

**Chamada**:
A primeira Cena de um Reel do zero, a que prende quem está rolando o feed: `impacto` (em três estilos: `deslizar`, `trocar`, `sublinhar`), `pergunta`, `riscado`, `digitado`, `spoiler`, `mito-fato` ou `desafio`. Reels vizinhos na agenda não abrem com a mesma Chamada.
_Avoid_: gancho (é o da legenda), abertura, hook

**Trilha**:
Música de fundo de um Reel de Cenas, escolhida de uma biblioteca do repositório em que cada faixa tem fonte, licença gratuita explícita, clima e andamento; os cortes entre Cenas caem na batida dela. Nunca vai em Corte nem em story.
_Avoid_: música, som de fundo, BGM

**Efeito sonoro**:
Som curto preso a uma animação (o traço da caneta, o número que para, a troca de Cena), da mesma biblioteca e com a mesma exigência de licença da Trilha. Vai em Reels de Cenas e, discreto, em stories.
_Avoid_: SFX, barulhinho

**Corte**:
Trecho de um vídeo já publicado no YouTube, baixado pela pipeline para virar um Reel — o Gancho do roteiro ou um bloco `exemplo` autocontido, escolhido pela pessoa entre 2 a 3 candidatos sugeridos. Mantém o áudio original; a moldura vertical usa fundo de marca, nunca corte ou desfoque das bordas.
_Avoid_: clipe

**Citação**:
Card único do Instagram com um trecho marcante de um vídeo ou post já existente, escolhido pela pessoa entre candidatos sugeridos pela pipeline.
_Avoid_: quote, destaque de texto

**Curiosidade**:
Card avulso "você sabia?" sobre Pesquisa Operacional, escrito a partir de um pedido, sem vídeo ou post por trás — passa pela mesma Checagem de um `artigo`.
_Avoid_: fato, dica

**Pacote**:
Pedido que dispara mais de um formato numa sequência fixa (o conteúdo original, depois o story de aviso, depois o Reel). Nunca disparado sozinho pela pipeline de vídeo — sempre por pedido explícito da pessoa.
_Avoid_: combo, lote

**Mídia temporária**:
Branch `midia` do repositório no GitHub: recebe os cards em JPEG num commit órfão só enquanto a Meta os baixa e volta a ficar vazio ao final de cada publicação.
_Avoid_: CDN, hospedagem

**Agenda**:
`instagram/agenda.json`: a lista de conteúdos do Instagram que esperam a hora de sair. Um item por pasta e formato (`post`, `stories` ou `reel`), com data e hora (`quando`), aprovação e estado (`rascunho`, `agendado`, `publicado`, `falhou`, `perdido`). A data da agenda manda; o nome da pasta não é mais o calendário.
_Avoid_: calendário, cronograma

**Fila**:
Branch `fila` do repositório: guarda os arquivos aprovados dos itens `agendado` (cards, MP4, legendas, Checagem) até o workflow publicar. Cada pasta sai dela quando nenhum item da pasta está mais `agendado`, `falhou` ou `perdido`.
_Avoid_: staging, buffer

**Semana-modelo**:
`instagram/agenda-modelo.json`: que formato sai em cada dia da semana e a que horas (padrão: reels seg/qua/sex, posts ter/qui/dom, quiz de stories no sábado). `--distribuir` preenche a agenda a partir dela.
_Avoid_: grade, template

**Revisão**:
Página local (`npm run revisar`) que mostra todos os itens em rascunho, com mídia, legenda e resumo da Checagem, para a pessoa aprovar, pedir ajuste ou tirar da agenda de uma vez.
_Avoid_: lote (já é o pacote)
