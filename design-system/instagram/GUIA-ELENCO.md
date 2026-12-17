# Tirinha, Colinha e Desafio com o elenco

Três formatos com os personagens desenhados das Historinhas (Bia, Léo, Dona Cida e Seu Zé).

| Formato | Arquivo | Tamanho | Sai como |
|---|---|---|---|
| **Tirinha** | `cards.json` com `"tipo": "tirinha"` | 4 a 6 cards: quadrinhos e, no fim, o conceito | carrossel |
| **Colinha** | `cards.json` com `"tipo": "colinha"` | 4 a 7 cards: capa, passos e resumo para salvar | carrossel |
| **Desafio** | `stories.json` com stories `"tipo": "historia"` | 3 stories mudos de 12 a 16 s | stories |

## Passo a passo

1. Crie `instagram/<data>-<slug>/` e escreva `cards.json` (ou `stories.json`). Copie um exemplo pronto: `2026-12-20-tirinha-gargalo`, `2026-12-24-colinha-ceia-sem-atraso`, `2026-12-19-desafio-ponte`.
2. Gere e olhe cada imagem:
   - `node design-system/scripts/gerar-cards.mjs instagram/<pasta>` → `card-01.png`, `card-02.png`… (`--so 3` refaz só o card 3)
   - `node design-system/scripts/gerar-story-video.mjs instagram/<pasta>` → `story-01.mp4`… (`--ver` abre a prévia)
3. Escreva `checagem.json` (obrigatória nos três) e confira: `node scripts/checagem.mjs instagram/<pasta>`.
4. Tirinha e Colinha: escreva `legenda.json` e rode `node scripts/legenda.mjs instagram/<pasta>` e `node design-system/scripts/gerar-story-aviso.mjs instagram/<pasta>`.

Se algo estiver errado no JSON, a mensagem diz o card, o campo e o que é aceito.

## Tirinha

Trecho (primeiro e último card; faltam os do meio):

```json
{
  "tipo": "tirinha",
  "cor": "azul",
  "cards": [
    { "tipo": "quadros", "titulo": ["SEU ZÉ ABRIU", "MAIS UM CAIXA"], "quadros": [
      { "fundo": "padaria", "camera": { "x": 530, "y": 1110, "z": 0.84 },
        "elenco": [{ "quem": "ze", "x": 830, "y": 1535, "pose": "apontar-cima", "humor": "surpreso", "olha": -0.6 }],
        "objetos": [{ "tipo": "registradora", "camada": "frente", "x": 600, "y": 1186 }],
        "narracao": "Uma semana depois",
        "baloes": [{ "quem": "ze", "texto": "Que fila! Vou abrir *mais um* caixa.", "x": 330, "y": 420, "larg": 480 }] }
    ] },
    { "tipo": "conceito", "titulo": "GARGALO", "cor": "azulEscuro", "texto": "A fila anda no ritmo da etapa *mais lenta*.",
      "elenco": [{ "quem": "ze", "x": 270, "y": 1290 }], "objetos": [{ "tipo": "garrafa", "x": 760, "y": 790 }] }
  ]
}
```

- Cada card `quadros` tem de 1 a 3 quadrinhos; `altura` divide o espaço entre eles.
- O título (só no primeiro card) e o `conceito` (só no último) são obrigatórios. `letra` no conceito diminui o texto e dá mais lugar aos personagens.

## Colinha

```json
{
  "tipo": "colinha",
  "cards": [
    { "tipo": "capa", "titulo": ["A CEIA", "SEM ATRASO"], "fundo": "cozinha", "camera": { "x": 470, "y": 900, "z": 1.1 },
      "elenco": [{ "quem": "cida", "x": 430, "y": 1500, "pose": "comemora", "humor": "rindo" }], "selo": { "x": 890, "y": 1060 } },
    { "tipo": "passo", "titulo": "Liste tudo", "texto": "Cada tarefa, e quanto tempo ela leva.", "cor": "azulEscuro",
      "elenco": [{ "quem": "cida", "x": 180, "y": 1570, "escala": 0.96, "pose": "apontar-cima" }],
      "objetos": [{ "tipo": "ceia", "modo": "lista", "y": 250 }], "balao": { "x": 680, "y": 1080 } },
    { "tipo": "passo", "titulo": "Comece pela mais longa", "texto": "O resto se encaixa na folga.", "elenco": [{ "quem": "cida", "x": 180, "y": 1570, "escala": 0.96 }] },
    { "tipo": "resumo", "titulo": "A CEIA SEM ATRASO", "conceito": "caminho crítico",
      "itens": [{ "titulo": "Liste tudo", "texto": "e quanto tempo cada coisa leva" }], "pergunta": "Qual é o seu peru?", "pergunta_larg": 560 }
  ]
}
```

- No passo, o desenho fica entre y = 250 e y = 850; a pessoa e o balão, embaixo.
- O resumo aceita `tabela` (`colunas`, `larguras`, `linhas`; linha vazia é para a pessoa preencher) e uma `nota` de ressalva.

## Desafio (stories)

```json
{ "tipo": "stories", "publicacao": "api", "stories": [
  { "tipo": "historia", "planos": [
    { "fundo": "cor", "opcoes": { "cor": "azulEscuro" }, "minimo": 14, "camera": [{ "em": 0, "x": 540, "y": 960, "z": 1 }],
      "letreiros": [{ "em": 0, "texto": ["TRÊS PÃES", "NA CHAPA"], "y": 440, "tam": 108, "cor": "amarelo" }],
      "elenco": [{ "quem": "ze", "x": 540, "y": 1700, "acoes": [{ "em": 2, "pose": "ombros", "humor": "duvida" }] }],
      "objetos": [{ "tipo": "caixa-texto", "camada": "tela", "em": 1, "texto": "Qual é o *menor tempo*?", "y": 1570 }],
      "sons": [{ "em": 1, "som": "pop" }] }
  ] }
] }
```

- Os tempos (`em`) são segundos. Não há voz: o texto vai em `letreiros` e em `caixa-texto`.
- Todo texto fica entre y = 310 e y = 1630, fora da interface do Instagram.
- Ordem que funciona: pergunta com as regras, resposta animada, o truque com o nome do conceito.

## Regras de desenho

- O quadro do mundo tem 1080 × 1920 e os pés ficam perto de y = 1560. `balao.x` e `balao.y` são o centro do balão, em pixels do card.
- Balão não cobre rosto nem a placa que importa; `rabicho` encurta a ponta e `lado` (1 ou -1) troca o lado do rosto.
- Poses, humores, cenários e objetos: `design-system/motion/historia/GUIA.md`. Os objetos destes formatos estão em `objetos/cartoes.mjs`, com os campos no começo de cada arquivo.
- Cores só pelos nomes de `design-system/motion/historia/paleta.mjs`. Em qualquer texto, `*assim*` destaca.
- O número que aparece em vários cards mora num lugar só, no arquivo do objeto.
- O story de aviso usa a cena da capa. Se o título cobrir alguém, ajuste com `"aviso": { "camera": { "x": 470, "y": 880 } }` no `cards.json`.
