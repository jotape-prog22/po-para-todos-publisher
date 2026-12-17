# Historinhas — guia do formato

`instagram/<pasta>/reel.json` com `"tipo": "historia"`: `titulo`, `trilha` (id da biblioteca), `planos`, `legenda` (como nos reels), `youtube` (`titulo`, `descricao`, `tags`) e, se quiser, `capa_em` (s).

**A fala manda no tempo.** Cada plano dura as suas falas mais uma folga; nada tem duração escrita à mão (um plano mudo usa `minimo`).

## Plano

    {
      "fundo": "ponto", "opcoes": { "tarde": true }, "corte": "seco",
      "camera": [{ "em": 0, "x": 540, "y": 960, "z": 1 }, { "em": "f1:azar", "z": 1.2 }],
      "elenco": [{ "quem": "bia", "x": 400, "pose": "celular", "humor": "irritado", "olha": 0.4,
                   "acoes": [{ "em": "f2", "pose": "cintura", "humor": "duvida", "pulo": 60 }] }],
      "objetos": [{ "tipo": "placa", "camada": "fundo", "x": 440, "y": 800, "marcos": [0, "f1:dez"] }],
      "letreiros": [{ "em": 0, "ate": "f2", "texto": "DE NOVO?", "y": 440, "cor": "amarelo", "tam": 150 }],
      "sons": [{ "em": "f1:azar", "som": "pop" }],
      "falas": [{ "quem": "bia", "texto": "De novo?", "pausa": 0.3, "dito": "como a voz deve ler" }]
    }

- **Tempo** (`em`, `ate`, itens de `marcos`): segundos do plano, `"f1"`, `"f1.fim"`, `"f1:palavra"`, `"f1:palavra+0.2"`. A palavra tem de estar na fala.
- **Elenco** (`elenco.mjs`): `bia` (estudante), `ze` (padeiro), `cida` (avó), `leo` (neto); `narrador` só fala. `x`, `y` (chão, padrão 1560), `escala` (1,2), `olha` (−1 esquerda a 1 direita). A boca segue o volume da voz sozinha.
- **Poses** e **humores**: listas em `personagem.mjs` (`POSES`, `HUMORES`). Itens de mão: `celular`, `faca`, `colher`, `sonho`, `bandeja`.
- **Cenários**: `ponto`, `padaria`, `cozinha`, `cor` (fundo de diagrama; `opcoes.cor` da `paleta.mjs`). **Objetos**: cada arquivo de `objetos/` diz os seus campos na primeira linha. Camadas: `fundo` (atrás das pessoas), `frente`, `tela` (não anda com a câmera).
- **Sons**: `tick`, `pop`, `digitar`, `impacto`, `sino`, `whoosh`, `caneta`. O corte entre planos já tem um whoosh.
- **Zona segura**: letreiro em y 330–640; a legenda automática fica em y ≈ 1452; nada importante abaixo de 1380 nem acima de 180.

## Regras que funcionam

- Alguém fala no primeiro quadro. Corte, ação ou objeto novo a cada 2–3 s.
- Quem ouve também reage. Diagrama ocupa a largura toda.
- Um letreiro curto por ideia; números dentro do desenho.
- Código novo: função pura do tempo, cor só de `paleta.mjs`.
