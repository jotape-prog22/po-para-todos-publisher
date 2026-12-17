# Historinhas: esquetes desenhados, com personagens e voz sintética gratuita

Revê a parte do ADR-0012 (e das specs de 20 e 21/09/2026) que descartava narração sintética. Em 15/12/2026 a pessoa responsável pelo canal pediu vídeos com voz: os 24 reels de Cenas publicados entre 30/09 e 20/11 tiveram mediana de 37 visualizações, nenhum salvamento e nenhum compartilhamento, e eram só texto em fundo cinza. No outro projeto dela, o que mais rendeu foi esquete curto com personagens e conflito.

Decisão: o formato **Historinha** (`reel.json` com `"tipo": "historia"`) conta um conceito de PO numa situação do dia a dia, com elenco fixo desenhado em Canvas2D, narrador e falas. O mesmo MP4 serve ao YouTube Shorts (casa principal) e ao Reels.

Voz, em ordem:
- **Gemini TTS** (`gemini-3.8-flash-tts`), o padrão: narrador Charon e uma voz com estilo para cada pessoa do elenco. A chave fica no `.env` deste repositório (fora do git), preenchido pela própria pessoa; nunca se lê a chave de outro projeto. Se o projeto da chave tiver faturamento, cada episódio custa centavos; no nível gratuito, o Google pode usar os textos para melhorar os produtos (os roteiros são públicos, então serve).
- **Qwen3-TTS local** (Apache-2.0), a reserva sem internet e sem custo (`--motor qwen`), com vozes desenhadas por descrição e guardadas como âncora em `design-system/audio/vozes/`. Foi a primeira escolha e mediu bem (acerto e volume), mas a pessoa a reprovou ao ouvir, em 15/12/2026, e aprovou os três primeiros episódios com o Charon. Medida não substitui ouvido.

Limites: nunca clonar a voz de uma pessoa real; a legenda avisa que as vozes são geradas por computador; o Corte continua só com o áudio original da aula. Descartados por licença não comercial: F5-TTS-pt-br, XTTS-v2, Fish S2 e OmniVoice.

Consequência: a fala manda no tempo (nada encaixa no compasso da Trilha), e toda frase falada entra na Checagem (ADR-0009).
