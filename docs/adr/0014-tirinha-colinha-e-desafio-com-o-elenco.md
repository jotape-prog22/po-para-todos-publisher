# Tirinha, Colinha e Desafio da turma: o elenco sai do vídeo e vai para o feed

Em 15/12/2026 a pessoa responsável pelo canal aprovou as três primeiras Historinhas e pediu outros formatos para deixar agendados. Os 43 posts e reels medidos até ali (28/09 a 20/11) somaram só 4 envios e 6 salvamentos, quase todos nos dois posts sobre o visual e o site novos. Tinham curtidas, mas eram texto em card: pouco motivo para guardar ou mandar a alguém.

Decisão: três formatos com o mesmo elenco, cada um com uma ação em vista.
- **Tirinha** (`cards.json`, `"tipo": "tirinha"`): humor, para mandar a alguém.
- **Colinha** (`cards.json`, `"tipo": "colinha"`): passo a passo com resumo no último card, para salvar.
- **Desafio da turma** (`stories.json`, stories com `"tipo": "historia"`): quiz respondido com os personagens, sem voz e sem sticker, então sai pela API.

São desenhados pelo mesmo Canvas das Historinhas (`design-system/motion/historia/`): cenário, pose ou objeto novo serve aos quatro formatos. Os três passam pela Checagem (ADR-0009). `artigo`, `aviso`, `curiosidade` e `citacao` continuam existindo, com os layouts de antes.

Consequência: a régua do canal passa a ser salvamento e envio, não curtida. Se, depois de um mês no ar, nem Tirinha nem Colinha renderem salvamentos ou envios, o formato deve ser revisto.
