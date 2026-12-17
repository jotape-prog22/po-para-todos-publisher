# Reel livre

Um vídeo vertical de 20 a 45 s com **visual próprio**: narrador (ou só texto) e um `cena.mjs` na pasta que desenha tudo. É o caminho para o que não cabe nas Cenas (`GUIA.md`) nem nas Historinhas (`historia/GUIA.md`): simulação, mapa, 3D, colagem, tipografia em movimento. Voz, Trilha, Efeitos, legenda, Checagem e agenda são os mesmos dos outros reels.

## Arquivos da pasta `instagram/<data>-<slug>/`
- `reel.json`: `tipo: "livre"`, `titulo`, `trilha`, `capa_em`, `planos`, `legenda`, `youtube`.
- `cena.mjs`: o desenho (roda no Chrome). Pode importar `../../design-system/motion/util.mjs` e `.../livre/ajuda.mjs`.
- `checagem.json`; e o que o desenho usa (dados `.json`, imagens `.jpg/.png/.webp`, fonte `.woff2` de licença aberta, script `.py` do Blender).

## `reel.json` → `planos`
Cada plano dura o que duram as falas. Plano sem fala leva `minimo` (segundos).
```json
{ "corte": "seco",
  "falas": [{ "quem": "narrador", "texto": "O avião já está atrasado.", "pausa": 0.2 }],
  "sons": [{ "som": "impacto", "em": "f1:atrasado" }],
  "qualquerCampo": { "em": "f1:avião+0.2", "ate": "f1.fim" } }
```
`em`/`ate`/`marcos` aceitam segundos, `"f1"`, `"f1.fim"`, `"f1:palavra+0.2"` e chegam ao `cena.mjs` já em segundos dentro do plano (`em` vira `t`). Prenda a animação às palavras: quando a voz real entra, os tempos mudam sozinhos. Sem `"corte": "seco"`, a troca de plano leva um `whoosh`.

## `cena.mjs`
```js
export async function preparar({ comp, kit, base, imagem }) {}   // opcional: carregar dados (fetch(base + "dados.json")), imagens, fontes
export function desenhar(ctx, { comp, cena, i, lt, t, W, H, kit, legenda }) {}   // pode ser async
```
`cena` é o plano atual já resolvido; `lt` é o tempo dentro dele; `t`, o do vídeo. **Função pura de `t`**: nada de `Math.random()`, `Date` ou estado entre quadros (use `mulberry32(semente)`; simulação pesada se calcula uma vez em `preparar` e se consulta por tempo).

## Conferir
1. `node design-system/scripts/gerar-reel.mjs instagram/<pasta> --folha` → `folha.png` (um quadro por segundo).
2. `… --rascunho` → `rascunho.mp4`, sem voz, com tempos estimados.
3. `node scripts/voz.mjs instagram/<pasta>` e `gerar-reel.mjs` sem opção → `reel.mp4`.
