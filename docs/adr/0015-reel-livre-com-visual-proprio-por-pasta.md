# Reel livre: visual próprio de cada vídeo, desenhado por um cena.mjs na pasta

Em 15/12/2026 a pessoa responsável pelo canal pediu reels "sem ser desse estilão de tirinha bonitinho, com outros visuais, motion design diferenciado". Os tipos de Cena do motor (ADR-0011) e o elenco das Historinhas (ADR-0013) servem a muitos vídeos, mas cada visual novo (simulação, mapa noturno, 3D, colagem de arquivo, tipografia cinética) é usado uma vez só.

Decisão: o `reel.json` com `"tipo": "livre"` tem o roteiro, a voz, a Trilha, os Efeitos e a legenda do mesmo jeito que a Historinha, mas o desenho é feito por um `cena.mjs` na própria pasta do conteúdo, carregado pelo motor (`preparar` e `desenhar`). Fontes, imagens e quadros pré-renderizados (Blender) também ficam na pasta, com as licenças anotadas. Guia em `design-system/motion/LIVRE.md`.

Considerado e descartado: transformar cada visual em tipo de Cena do motor. Isso daria um tipo novo para cada vídeo usado uma vez, e o motor cresceria sem reaproveitar nada. Se um visual livre voltar a ser útil, aí sim ele vira Cena.

Consequências:
- Código de desenho mora dentro de `instagram/<pasta>/`, fora dos testes do motor: quem confere é a folha de contato e o olho da pessoa.
- O vídeo tem um teto de bitrate calculado pela duração para ficar abaixo de 32 MB, porque a API do GitHub que sobe a mídia para a fila e para a publicação recusou um arquivo de 44 MB (33 MB passou); a agenda recusa reel acima de 35 MB antes de subir.
