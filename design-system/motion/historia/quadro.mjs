// Um quadro de uma Historinha: cenário, objetos, pessoas (com a boca movida pela voz), letreiro, legenda
// e a marca discreta. Função pura de t, como o quadro das Cenas.

import { Camera } from "../camera.mjs";
import { ease, prog, clamp } from "../util.mjs";
import { ELENCO } from "./elenco.mjs";
import { desenharPersonagem } from "./personagem.mjs";
import { CENARIOS } from "./cenarios/index.mjs";
import { OBJETOS } from "./objetos/index.mjs";
import { P } from "./paleta.mjs";
import { caixa, texto, surge, entra, some, FONTE } from "./desenho.mjs";

export const FAIXA_LEGENDA = 1452;   // acima dos botões do Shorts e do Reels

function aberturaDaBoca(cena, quem, lt) {
  const f = cena.falas.find((x) => x.quem === quem && lt >= x.t0 && lt <= x.t1);
  if (!f) return 0;
  const i = (lt - f.t0) * 30, k = Math.floor(i);
  return clamp((f.boca[k] ?? 0) + ((f.boca[k + 1] ?? 0) - (f.boca[k] ?? 0)) * (i - k));
}

function cameraDo(cena, W, H) {
  const c = new Camera(W, H), dur = cena.fim - cena.inicio;
  if (!cena.camera?.length) return c.chave(0, W / 2, H / 2, 1, 0).chave(dur, W / 2, H / 2, 1.05, 0, ease.linear);
  for (const k of cena.camera) c.chave(k.t ?? 0, k.x ?? W / 2, k.y ?? H / 2, k.z ?? 1, 0, ease[k.curva ?? "inOutCubic"]);
  return c;
}

export function desenharLetreiro(ctx, l, lt, W) {
  const k = entra(lt, l.t ?? 0) * some(lt, l.ate);
  const linhas = [].concat(l.texto), tam = l.tam ?? 150, y0 = l.y ?? 430;
  surge(ctx, l.x ?? W / 2, y0, k, () => {
    ctx.rotate(((l.giro ?? -3) * Math.PI) / 180);
    linhas.forEach((s, i) => {
      const y = (i - (linhas.length - 1) / 2) * tam * 0.98;
      ctx.font = `400 ${tam}px ${FONTE.titulo}`;
      const w = ctx.measureText(s).width, e = Math.min(1, 940 / w);
      ctx.save(); ctx.translate(0, y); ctx.scale(e, e);
      ctx.lineJoin = "round"; ctx.lineWidth = tam * 0.2; ctx.strokeStyle = P.marinho; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.strokeText(s, 0, tam * 0.06); ctx.strokeText(s, 0, 0);
      ctx.fillStyle = P[l.cor ?? "branco"]; ctx.fillText(s, 0, 0); ctx.restore();
    });
  });
}

function desenharLegenda(ctx, comp, t, W) {
  const b = comp.legenda.find((x) => t >= x.t0 && t < x.t1);
  if (!b) return;
  const tam = 58; ctx.font = `800 ${tam}px ${FONTE.forte}`;
  const w = ctx.measureText(b.texto).width, k = 0.92 + 0.08 * prog(t, b.t0, b.t0 + 0.1, ease.outCubic);
  ctx.save(); ctx.translate(W / 2, FAIXA_LEGENDA); ctx.scale(k, k);
  caixa(ctx, -w / 2 - 34, -50, w + 68, 100, 30, "rgba(14,40,65,.86)");
  texto(ctx, b.texto, 0, 4, { tam, cor: ELENCO[b.quem]?.legenda ?? P.branco });
  ctx.restore();
}

// Cenário, objetos e pessoas, já com a câmera aplicada por quem chama (o vídeo e os cards usam a mesma cena).
export function desenharMundo(ctx, cena, lt, t, fala = () => 0) {
  CENARIOS[cena.fundo]?.desenhar(ctx, t, cena.opcoes ?? {}, lt);
  const objs = cena.objetos ?? [], desenhaObj = (o) => OBJETOS[o.tipo].desenhar(ctx, { t: 0, ...o }, lt, t);
  objs.filter((o) => (o.camada ?? "fundo") === "fundo").forEach(desenhaObj);
  for (const m of cena.elenco ?? []) desenharPersonagem(ctx, ELENCO[m.quem], m, lt, t, fala(m.quem));
  CENARIOS[cena.fundo]?.frente?.(ctx, t, cena.opcoes ?? {}, lt);
  objs.filter((o) => o.camada === "frente").forEach(desenhaObj);
}
export const desenharObjetosDaTela = (ctx, cena, lt, t) => (cena.objetos ?? []).filter((o) => o.camada === "tela").forEach((o) => OBJETOS[o.tipo].desenhar(ctx, { t: 0, ...o }, lt, t));

export function desenharHistoria(ctx, comp, t, kit) {
  const { largura: W, altura: H } = kit.layout;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
  let i = comp.cenas.findIndex((c) => t < c.fim); if (i < 0) i = comp.cenas.length - 1;
  const cena = comp.cenas[i], lt = t - cena.inicio;
  ctx.fillStyle = P.creme; ctx.fillRect(0, 0, W, H);
  ctx.save();
  // entrada do plano: um "soco" curto de zoom, que dá ritmo ao corte
  const soco = i && cena.corte !== "seco" ? 1 + 0.09 * (1 - prog(lt, 0, 0.26, ease.outCubic)) : 1;
  ctx.translate(W / 2, H / 2); ctx.scale(soco, soco); ctx.translate(-W / 2, -H / 2);
  cameraDo(cena, W, H).aplicar(ctx, lt);
  desenharMundo(ctx, cena, lt, t, (quem) => aberturaDaBoca(cena, quem, lt));
  ctx.restore();
  desenharObjetosDaTela(ctx, cena, lt, t);
  for (const l of cena.letreiros ?? []) desenharLetreiro(ctx, l, lt, W);
  // marca: logo pequeno numa etiqueta, no alto à esquerda
  const my = comp.marca?.y ?? 196;   // nos stories desce: o app desenha o nome do perfil nos 250 px do alto
  if (kit.imagens.logo) { caixa(ctx, 56, my, 108, 108, 28, "rgba(14,40,65,.82)"); ctx.drawImage(kit.imagens.logo, 64, my + 8, 92, 92); }
  desenharLegenda(ctx, comp, t, W);
}
