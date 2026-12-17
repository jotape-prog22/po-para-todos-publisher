// Um card de Tirinha ou Colinha (1080×1350) com o elenco das Historinhas: mesmos cenários, objetos e
// pessoas, num instante parado. O JSON é validado em design-system/scripts/cards-elenco.mjs; guia em
// design-system/instagram/GUIA-ELENCO.md. Coordenadas do texto e dos balões: pixels do card.

import { Camera } from "../camera.mjs";
import { clamp } from "../util.mjs";
import { ELENCO } from "./elenco.mjs";
import { estadoDe, olhosFechados } from "./personagem.mjs";
import { desenharMundo, desenharLetreiro, desenharObjetosDaTela } from "./quadro.mjs";
import { P } from "./paleta.mjs";
import { caixa, elipse, texto, poli, traco, FONTE } from "./desenho.mjs";
import { quebrarLinhas, quebrarEquilibrado, paragrafo, semMarca } from "./texto.mjs";
export { quebrarLinhas };

export const CARTAO = { largura: 1080, altura: 1350, margem: 36, rodape: 1298 };
const QUADRINHO = '"Baloo 2", sans-serif';   // letra dos balões
const CLARAS = ["creme", "amarelo", "areia", "branco", "ceuClaro", "ceu", "verdeSuave", "recheio", "parede", "azulejo", "calcada"];
const tintaSobre = (cor) => (CLARAS.includes(cor) ? "marinho" : "branco");

// ---------- instante ----------

// Um instante perto de `base` em que ninguém está piscando.
export function instanteDeOlhosAbertos(elenco, base = 30) {
  for (let k = 0; k < 200; k++) { const t = base + k * 0.05; if (elenco.every((m) => !olhosFechados(ELENCO[m.quem], t))) return t; }
  return base;
}

// ---------- balões ----------

// Boca da pessoa, no mundo do quadro (mesma conta do esqueleto em personagem.mjs).
export function bocaDe(m, lt = 0) {
  const s = estadoDe(m, lt), v = ELENCO[m.quem];
  return { x: s.x + s.olha * 30 * s.escala, y: s.y - (448 * v.altura + 68) * s.escala - s.pulo * s.escala, raio: 128 * s.escala };
}

export function balao(ctx, b, boca) {
  const tam = b.tam ?? 60, lh = tam * 1.04;
  ctx.font = `700 ${tam}px ${QUADRINHO}`;
  // um *destaque* que atravessa a quebra continua na linha de baixo
  let aberto = false;
  const linhas = quebrarEquilibrado(ctx, b.texto, b.larg ?? 560).map((l) => { const antes = aberto; if (l.split("*").length % 2 === 0) aberto = !aberto; return (antes ? "*" : "") + l + (aberto ? "*" : ""); });
  const w = Math.max(...linhas.map((l) => ctx.measureText(semMarca(l)).width), 90) + 84, h = linhas.length * lh + 58;
  const x = clamp(b.x, w / 2 + 30, CARTAO.largura - w / 2 - 30), y = clamp(b.y, h / 2 + 22, CARTAO.altura - 80 - h / 2);
  const r = Math.min(h / 2, 74);
  let rabicho = null;
  if (boca) {
    const dentroY = boca.y > y - h / 2 && boca.y < y + h / 2, lado = Math.sign(boca.x - x) || 1;
    // de onde o rabicho sai: da borda de baixo (ou de cima), ou do lado quando a boca está na mesma altura
    // com o balão acima da cabeça, o rabicho desce pelo lado do rosto: não risca chapéu nem cabelo
    const ld = b.lado ?? (x >= boca.x ? 1 : -1), alvo = dentroY ? { x: boca.x - lado * boca.raio, y: boca.y } : { x: boca.x + ld * boca.raio * 0.94, y: boca.y - boca.raio * 0.3 };
    const bx = dentroY ? x + lado * (w / 2 - 12) : clamp(alvo.x + ld * 34, x - w / 2 + r * 0.8 + 20, x + w / 2 - r * 0.8 - 20);
    const by = dentroY ? clamp(boca.y, y - h / 2 + r, y + h / 2 - r) : y + Math.sign(boca.y - y) * (h / 2 - 8);
    const dx = alvo.x - bx, dy = alvo.y - by, d = Math.hypot(dx, dy) || 1, alc = Math.max(34, Math.min(d - 14, b.rabicho ?? 210));
    const ponta = [bx + (dx / d) * alc, by + (dy / d) * alc], nx = -dy / d, ny = dx / d, g = 30;
    if (d > 30) rabicho = () => { ctx.beginPath(); ctx.moveTo(bx + nx * g, by + ny * g); ctx.quadraticCurveTo(bx + (dx / d) * alc * 0.5 + nx * g * 0.15, by + (dy / d) * alc * 0.5 + ny * g * 0.15, ...ponta); ctx.quadraticCurveTo(bx + (dx / d) * alc * 0.4 - nx * g * 0.7, by + (dy / d) * alc * 0.4 - ny * g * 0.7, bx - nx * g, by - ny * g); ctx.closePath(); };
  }
  const corpo = () => { ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, r); };
  ctx.lineJoin = "round"; ctx.strokeStyle = P.contorno; ctx.lineWidth = 14;
  corpo(); ctx.stroke(); if (rabicho) { rabicho(); ctx.stroke(); }
  ctx.fillStyle = P.branco; corpo(); ctx.fill(); if (rabicho) { rabicho(); ctx.fill(); }
  linhas.forEach((l, i) => paragrafo(ctx, l, x, y + (i - (linhas.length - 1) / 2) * lh + tam * 0.07, { tam, max: 2000, peso: 700, fonte: QUADRINHO, alinha: "center", destaque: P.vermelho }));
}

function narracao(ctx, s, x, y, max) {
  const tam = 46; ctx.font = `800 ${tam}px ${FONTE.forte}`;
  const linhas = quebrarLinhas(ctx, s.toUpperCase(), max - 120), w = Math.max(...linhas.map((l) => ctx.measureText(l).width)) + 60, h = linhas.length * 58 + 30;
  caixa(ctx, x, y, w, h, 14, P.contorno); caixa(ctx, x + 7, y + 7, w - 14, h - 14, 9, P.amarelo);
  linhas.forEach((l, i) => texto(ctx, l, x + 30, y + 18 + 29 + i * 58, { tam, cor: P.marinho, alinha: "left" }));
}

// ---------- quadro (uma cena com câmera parada) ----------

function quadro(ctx, q, r, { moldura = true } = {}) {
  const lt = q.instante ?? 30, t = instanteDeOlhosAbertos(q.elenco ?? [], lt), cam = { x: 540, y: 1100, z: 1, ...q.camera };
  const falam = new Set((q.baloes ?? []).map((b) => b.quem));
  ctx.save(); ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, moldura ? 30 : 0); ctx.clip(); ctx.translate(r.x, r.y);
  ctx.fillStyle = P.creme; ctx.fillRect(0, 0, r.w, r.h);
  ctx.save(); new Camera(r.w, r.h).chave(0, cam.x, cam.y, cam.z, ((cam.giro ?? 0) * Math.PI) / 180).aplicar(ctx, 0);
  desenharMundo(ctx, q, lt, t, (quem) => (falam.has(quem) && q.bocas !== false ? 0.5 : 0));
  ctx.restore(); desenharObjetosDaTela(ctx, q, lt, t); ctx.restore();
  if (moldura) { ctx.strokeStyle = P.contorno; ctx.lineWidth = 10; ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 30); ctx.stroke(); }
  const naTela = (m) => { const b = bocaDe(m, lt); return { x: r.x + r.w / 2 + (b.x - cam.x) * cam.z, y: r.y + r.h / 2 + (b.y - cam.y) * cam.z, raio: b.raio * cam.z }; };
  for (const l of q.letreiros ?? []) desenharLetreiro(ctx, { ...l, t: 0 }, 9, CARTAO.largura);
  for (const b of q.baloes ?? []) { const m = (q.elenco ?? []).find((x) => x.quem === b.quem); balao(ctx, b, m && naTela(m)); }
  if (q.narracao) narracao(ctx, q.narracao, r.x + (moldura ? 22 : 40), r.y + (moldura ? 22 : 40), r.w);
}

// ---------- marca e título ----------

function rodape(ctx, comp, kit, cor, faixa = false) {
  const y = CARTAO.rodape, tinta = P[cor];
  if (faixa) { ctx.save(); ctx.globalAlpha = 0.94; ctx.fillStyle = P.marinho; ctx.fillRect(0, 1246, 1080, 104); ctx.restore(); }
  if (kit.imagens.logo) { caixa(ctx, 40, y - 33, 66, 66, 18, P.tinta); ctx.drawImage(kit.imagens.logo, 45, y - 28, 56, 56); }
  texto(ctx, `@${comp.usuario}`, 122, y + 2, { tam: 30, cor: tinta, alinha: "left", peso: 600 });
  texto(ctx, `${comp.i + 1}/${comp.total}`, 1040, y + 2, { tam: 34, cor: tinta, alinha: "right" });
}

const letreiro = (ctx, linhas, y, { tam = 124, cor = "branco", giro = -2, x } = {}) => desenharLetreiro(ctx, { texto: linhas, y, tam, cor, giro, x, t: 0 }, 9, CARTAO.largura);
const fundoDeCor = (ctx, c, comp) => desenharMundo(ctx, { fundo: "cor", opcoes: { cor: c.cor ?? comp.cor ?? "azulEscuro" } }, 0, 3 + comp.i);

// Pessoas e objetos direto em pixels do card; `atras` roda entre os objetos do fundo e os da frente.
function cena(ctx, c, entre = () => {}, falam = []) {
  const lt = c.instante ?? 30, t = instanteDeOlhosAbertos(c.elenco ?? [], lt), objs = c.objetos ?? [];
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, CARTAO.largura, CARTAO.rodape - 50); ctx.clip();   // ninguém pisa no rodapé
  desenharMundo(ctx, { objetos: objs.filter((o) => (o.camada ?? "fundo") === "fundo"), elenco: c.elenco }, lt, t, (quem) => (falam.includes(quem) ? 0.5 : 0));
  ctx.restore();
  entre();
  desenharMundo(ctx, { objetos: objs.filter((o) => o.camada === "frente") }, lt, t);
}

// ---------- os cinco cards ----------

const CARDS = {
  // Tirinha: de 1 a 3 quadrinhos na página, com moldura; o primeiro card leva o título em cima.
  quadros(ctx, c, comp, kit) {
    const pagina = comp.cor ?? "creme", m = CARTAO.margem;
    ctx.fillStyle = P[pagina]; ctx.fillRect(0, 0, 1080, 1350);
    let y = m;
    if (c.titulo) {
      const ls = [].concat(c.titulo), tam = c.tam ?? (ls.length > 1 ? 112 : 130);
      letreiro(ctx, ls, y + 14 + (ls.length * tam) / 2, { tam, cor: c.cor_titulo ?? "amarelo", giro: -1.6 }); y += ls.length * tam + 50;
    }
    const vao = 22, total = 1250 - y - vao * (c.quadros.length - 1), soma = c.quadros.reduce((s, q) => s + (q.altura ?? 1), 0);
    for (const q of c.quadros) { const h = (total * (q.altura ?? 1)) / soma; quadro(ctx, q, { x: m, y, w: 1080 - 2 * m, h }); y += h + vao; }
    rodape(ctx, comp, kit, tintaSobre(pagina));
  },
  // Fim da tirinha: o nome do conceito, o desenho, e a explicação num cartaz que a pessoa segura.
  conceito(ctx, c, comp, kit) {
    fundoDeCor(ctx, c, comp);
    const ls = [].concat(c.titulo), tam = c.tam ?? (ls.length > 1 ? 112 : 150);
    letreiro(ctx, ls, 56 + (ls.length * tam) / 2, { tam, cor: "amarelo" });
    // a maior letra que cabe em 5 linhas
    let tc = c.letra ?? 58, n; do { tc -= 2; ctx.font = `600 ${tc}px ${FONTE.forte}`; n = quebrarLinhas(ctx, c.texto, 860).length; } while (n > 5 && tc > 44);
    const lh = tc * 1.32, h = n * lh + 70, y = 1236 - h;
    cena(ctx, c, () => {
      caixa(ctx, 52, y + 12, 976, h, 44, P.sombra); caixa(ctx, 52, y, 976, h, 44, P.branco);
      paragrafo(ctx, c.texto, 106, y + 35 + lh / 2, { equilibra: true, tam: tc, linha: lh, max: 860, destaque: P.vermelho });
    });
    rodape(ctx, comp, kit, "branco");
  },
  // Capa da colinha: a cena ocupa o card, o título por cima e o selo.
  capa(ctx, c, comp, kit) {
    quadro(ctx, { ...c, letreiros: [] }, { x: 0, y: 0, w: 1080, h: 1350 }, { moldura: false });
    const ls = [].concat(c.titulo), tam = c.tam ?? 132;
    letreiro(ctx, ls, 70 + (ls.length * tam) / 2, { tam, cor: c.cor_titulo ?? "amarelo" });
    rodape(ctx, comp, kit, "branco", true);
    selo(ctx, c.selo?.x ?? 880, c.selo?.y ?? 1130);
  },
  // Passo da colinha: número e título, o exemplo desenhado, e a pessoa explicando no balão.
  passo(ctx, c, comp, kit) {
    fundoDeCor(ctx, c, comp);
    const n = c.numero ?? comp.i, quem = c.elenco?.[0]?.quem;
    cena(ctx, c, () => {}, quem ? [quem] : []);
    elipse(ctx, 138, 146, 86, 86, P.marinho); elipse(ctx, 138, 138, 82, 82, P.amarelo); texto(ctx, String(n), 138, 144, { tam: 118, cor: P.marinho, fonte: FONTE.titulo });
    ctx.font = `400 74px ${FONTE.titulo}`;
    const ls = quebrarEquilibrado(ctx, c.titulo, 780);
    ls.forEach((l, i) => texto(ctx, l, 252, 142 + (i - (ls.length - 1) / 2) * 80, { tam: 74, cor: P.branco, fonte: FONTE.titulo, alinha: "left", max: 790 }));
    const m = c.elenco?.[0], b = m && bocaDe(m, c.instante ?? 30);
    balao(ctx, { x: 690, y: 1090, larg: 600, tam: 56, ...c.balao, quem, texto: c.texto }, b);
    rodape(ctx, comp, kit, "branco", true);
  },
  // Fim da colinha: a página que a pessoa salva.
  resumo(ctx, c, comp, kit) {
    fundoDeCor(ctx, c, comp);
    const x = 48, y = 44, w = 984, h = 1168, cab = c.conceito ? 178 : 146;
    caixa(ctx, x + 10, y + 14, w, h, 40, P.sombra); caixa(ctx, x, y, w, h, 40, P.branco); caixa(ctx, x, y, w, cab, [40, 40, 0, 0], P[c.cor_titulo ?? "verde"]);
    if (c.conceito) texto(ctx, `na Pesquisa Operacional: ${c.conceito}`, x + w / 2, y + 138, { tam: 38, cor: P.branco, max: w - 80 });
    texto(ctx, [].concat(c.titulo).join(" "), x + w / 2, y + (c.conceito ? 70 : 78), { tam: 76, cor: P.branco, fonte: FONTE.titulo, max: w - 90 });
    let yy = y + cab + (c.recuo ?? 56);
    (c.itens ?? []).forEach((it, i) => {
      elipse(ctx, x + 78, yy + 6, 42, 42, P.amarelo); texto(ctx, String(i + 1), x + 78, yy + 10, { tam: 54, cor: P.marinho, fonte: FONTE.titulo });
      texto(ctx, it.titulo, x + 146, yy, { tam: 50, cor: P.marinho, alinha: "left", max: w - 190 });
      const alt = it.texto ? paragrafo(ctx, it.texto, x + 146, yy + 56, { tam: 40, linha: 50, max: c.larg ?? w - 200, cor: P.asfalto, destaque: P.vermelho }) : 0;
      yy += 56 + alt + (c.vao ?? 34);
    });
    if (c.tabela) yy = tabela(ctx, c.tabela, x + 40, yy - 10, w - 80);
    if (c.nota) yy += paragrafo(ctx, c.nota, x + 48, yy + (c.tabela ? 30 : 4), { tam: c.tabela ? 46 : 36, linha: c.tabela ? 66 : 46, max: c.nota_larg ?? w - 96, cor: c.tabela ? P.marinho : P.asfaltoClaro, destaque: P.vermelho }) + 14;
    cena(ctx, c, () => {
      if (!c.pergunta) return;
      const py = c.pergunta_y ?? yy + 10, ph = y + h - 34 - py;
      ctx.strokeStyle = P.azul; ctx.lineWidth = 6; ctx.setLineDash([20, 16]); ctx.beginPath(); ctx.roundRect(x + 34, py, c.pergunta_larg ?? w - 68, ph, 26); ctx.stroke(); ctx.setLineDash([]);
      texto(ctx, c.pergunta, x + 70, py + 52, { tam: 50, cor: P.azulEscuro, alinha: "left", max: (c.pergunta_larg ?? w - 68) - 70 });
      for (let k = py + 138; k < py + ph - 16; k += 78) traco(ctx, [[x + 74, k], [x + 34 + (c.pergunta_larg ?? w - 68) - 44, k]], 5, P.metal);
    });
    rodape(ctx, comp, kit, "branco", true);
  },
};

function selo(ctx, x, y) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(0.1);
  const n = 18; poli(ctx, Array.from({ length: n * 2 }, (_, i) => { const a = (i * Math.PI) / n, r = i % 2 ? 152 : 172; return [Math.cos(a) * r, Math.sin(a) * r]; }), P.marinho);
  elipse(ctx, 0, 0, 142, 142, P.vermelho);
  poli(ctx, [[-30, -104], [30, -104], [30, -22], [0, -46], [-30, -22]], P.branco);
  texto(ctx, "SALVA", 0, 20, { tam: 62, cor: P.branco, fonte: FONTE.titulo }); texto(ctx, "ESSA", 0, 78, { tam: 58, cor: P.amarelo, fonte: FONTE.titulo });
  ctx.restore();
}

// Tabela para preencher: cabeçalho, linhas prontas e linhas em branco. Devolve o y de baixo.
function tabela(ctx, { colunas, larguras, linhas, alt = 92 }, x, y, w) {
  const soma = larguras.reduce((a, b) => a + b, 0), xs = larguras.reduce((a, l) => [...a, a.at(-1) + (l / soma) * w], [x]);
  caixa(ctx, x, y, w, alt * (linhas.length + 1), 22, P.azulejo); caixa(ctx, x, y, w, alt, [22, 22, 0, 0], P.azulEscuro);
  colunas.forEach((c, i) => texto(ctx, c, (xs[i] + xs[i + 1]) / 2, y + alt / 2 + 2, { tam: 34, cor: P.branco, max: xs[i + 1] - xs[i] - 16 }));
  linhas.forEach((l, k) => {
    const ly = y + alt * (k + 1); traco(ctx, [[x, ly], [x + w, ly]], 4, P.metal);
    l.forEach((v, i) => v && texto(ctx, v, i ? (xs[i] + xs[i + 1]) / 2 : xs[0] + 20, ly + alt / 2 + 2, { tam: i === l.length - 1 ? 44 : 40, cor: i === l.length - 1 ? P.vermelho : P.marinho, alinha: i ? "center" : "left", max: xs[i + 1] - xs[i] - 24 }));
  });
  for (let i = 1; i < xs.length - 1; i++) traco(ctx, [[xs[i], y + alt], [xs[i], y + alt * (linhas.length + 1)]], 4, P.metal);
  return y + alt * (linhas.length + 1) + 26;
}

export const TIPOS_DE_CARTAO = Object.keys(CARDS);

export function desenharCartao(ctx, comp, kit) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
  CARDS[comp.card.tipo](ctx, comp.card, comp, kit);
}
