// Panelas no fogão: { x, y (fundo da panela), escala, modelo: "feijao" | "arroz" | "pressao", marcos: [entra, chia], colher: { quem, x, y, lado, em } }
import { P } from "../paleta.mjs";
import { caixa, elipse, traco, entra, some } from "../desenho.mjs";
import { ELENCO } from "../elenco.mjs";
import { TAU, hash, prog, ease, clamp } from "../../util.mjs";

// Um grão de feijão (o "ícone" do episódio: aparece na panela, nas barras e nos cartões).
export function grao(ctx, x, y, e = 1, giro = 0, cor = P.feijao, brilho = P.massaEscura) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(giro); ctx.scale(e, e);
  ctx.fillStyle = cor; ctx.beginPath(); ctx.moveTo(-30, 2);
  ctx.bezierCurveTo(-34, -26, -2, -30, 14, -22); ctx.bezierCurveTo(40, -12, 38, 24, 14, 24);
  ctx.bezierCurveTo(4, 24, 2, 12, -8, 14); ctx.bezierCurveTo(-18, 18, -28, 18, -30, 2); ctx.fill();
  ctx.globalAlpha *= 0.75; ctx.strokeStyle = brilho; ctx.lineWidth = 6; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-18, -7); ctx.quadraticCurveTo(-8, -16, 6, -14); ctx.stroke(); ctx.restore();
}

// Vapor: bolhas macias que sobem, engordam e somem. `forca` aumenta a altura e a quantidade.
export function vapor(ctx, x, y, t, { e = 1, forca = 1, semente = 0, n = 5 } = {}) {
  ctx.save();
  for (let i = 0; i < n; i++) {
    const f = (t * 0.42 * (0.7 + forca * 0.3) + i / n + hash(semente, i) * 0.12) % 1;
    const r = (16 + f * 44) * e;
    ctx.globalAlpha = 0.5 * Math.sin(Math.PI * Math.min(1, f * 1.04)) ** 0.8;
    elipse(ctx, x + Math.sin(t * 1.6 + i * 2.1 + f * 4) * 22 * e + (hash(semente, i, 7) - 0.5) * 60 * e, y - f * 230 * e * forca, r, r * 0.92, P.branco);
  }
  ctx.restore();
}

function alcas(ctx, w, y, cor) { for (const l of [-1, 1]) { ctx.strokeStyle = cor; ctx.lineWidth = 20; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(l * (w - 4), y - 16); ctx.quadraticCurveTo(l * (w + 46), y - 14, l * (w + 4), y + 26); ctx.stroke(); } }

function corpo(ctx, w, h, cor, escuro) {
  const forma = () => { ctx.beginPath(); ctx.roundRect(-w, -h, w * 2, h, [10, 10, 44, 44]); };
  ctx.fillStyle = cor; forma(); ctx.fill();
  ctx.save(); forma(); ctx.clip(); ctx.globalAlpha *= 0.28; ctx.fillStyle = escuro; ctx.fillRect(-w, -h, w * 0.5, h); ctx.globalAlpha *= 1.3; caixa(ctx, w * 0.5, -h + 34, 22, h - 80, 11, P.branco); ctx.restore();
}

export function panelaDe(ctx, x, y, e, modelo = "feijao", t = 0, { chia = 1, fumaca = true } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(e, e);
  elipse(ctx, 0, 2, 160, 16, P.sombra);
  if (modelo === "pressao") {
    const tr = chia * Math.sin(t * 70) * 2.2;
    ctx.translate(tr, 0);
    if (chia > 0.02) for (const l of [-1, 1]) for (let i = 0; i < 5; i++) {   // jatos da válvula
      const f = (t * 2.1 + i / 5 + (l > 0 ? 0.1 : 0)) % 1; ctx.save(); ctx.globalAlpha = 0.85 * (1 - f) * chia;
      elipse(ctx, l * (20 + f * 190), -300 - f * 86 + Math.sin(i * 3 + t * 9) * 8, 13 + f * 42, 11 + f * 34, P.branco); ctx.restore();
    }
    alcas(ctx, 148, -132, P.tinta); corpo(ctx, 148, 190, P.metal, P.metalEscuro);
    ctx.fillStyle = P.metalEscuro; ctx.beginPath(); ctx.moveTo(-154, -186); ctx.bezierCurveTo(-130, -262, 130, -262, 154, -186); ctx.closePath(); ctx.fill();
    ctx.fillStyle = P.metal; ctx.beginPath(); ctx.moveTo(-120, -204); ctx.bezierCurveTo(-96, -250, 60, -252, 80, -226); ctx.bezierCurveTo(20, -234, -70, -232, -120, -204); ctx.fill();
    caixa(ctx, -160, -196, 320, 26, 13, P.tinta); caixa(ctx, 60, -232, 190, 34, 17, P.tinta);   // cabo
    caixa(ctx, -30, -262, 60, 22, 8, P.tinta); caixa(ctx, -9, -290 + tr * 2, 18, 34, 6, P.metalEscuro);
    ctx.save(); ctx.translate(0, -296); ctx.rotate(Math.sin(t * 46) * 0.2 * chia); caixa(ctx, -24, -22, 48, 30, 12, P.vermelho); ctx.restore();
    ctx.restore(); return;
  }
  const feijao = modelo === "feijao", w = feijao ? 150 : 118, h = feijao ? 176 : 126, cor = feijao ? P.vermelho : P.azul;
  if (fumaca) vapor(ctx, 0, -h - 10, t, { semente: feijao ? 3 : 8, forca: feijao ? 1.1 : 0.8 });
  alcas(ctx, w, -h + 46, P.tinta); corpo(ctx, w, h, cor, P.marinho);
  // a boca da panela, com a comida borbulhando
  elipse(ctx, 0, -h, w + 8, 34, P.metal); elipse(ctx, 0, -h, w - 6, 25, feijao ? P.feijao : P.creme);
  ctx.save(); ctx.beginPath(); ctx.ellipse(0, -h - 10, w - 6, 36, 0, 0, TAU); ctx.clip();
  for (let i = 0; i < (feijao ? 26 : 22); i++) {
    const a = hash(i, 11) * TAU, r = Math.sqrt(hash(i, 13)), gx = Math.cos(a) * r * (w - 34), gy = -h + Math.sin(a) * r * 15 + Math.sin(t * 5 + i * 1.7) * 3;
    if (feijao) grao(ctx, gx, gy, 0.36, hash(i, 5) * 3, i % 2 ? P.madeiraEscura : P.tinta, i % 2 ? P.madeiraClara : P.madeira); else elipse(ctx, gx, gy, 10, 5, i % 2 ? P.branco : P.areia, a);
  }
  if (feijao) for (let i = 0; i < 4; i++) { const f = (t * 1.3 + i / 4) % 1; ctx.globalAlpha = 1 - f; elipse(ctx, (hash(i, Math.floor(t * 1.3 + i / 4)) - 0.5) * 190, -h - 2, 8 + f * 13, 5 + f * 7, P.madeiraClara); }
  ctx.restore();
  ctx.restore();
}

// A colher de pau e a mão de quem mexe, por cima da panela. (x, y) é o chão da pessoa na pose "mexer" com escala 1,2.
export function colherDe(ctx, { quem = "cida", x, y, lado = 1, t = 0, ate = 1e9, escala = 1.2 }, lt) {
  if (lt < t || lt > ate) return;
  const v = ELENCO[quem], osc = [Math.sin(lt * TAU * 0.85) * 22, Math.sin(lt * TAU * 1.7) * 10];
  const mx = x + lado * (142 + osc[0]) * escala, my = y + (-352 * v.altura + osc[1]) * escala;
  traco(ctx, [[mx + lado * 26, my - 84], [mx - lado * 14, my + 46]], 22, P.madeiraEscura); traco(ctx, [[mx + lado * 25, my - 82], [mx - lado * 13, my + 44]], 13, P.madeiraClara);
  elipse(ctx, mx, my, 27 * escala, 27 * escala, v.pele);
}

export function desenhar(ctx, o, lt, t) {
  const [a = -1, b = -1] = o.marcos ?? [], k = entra(lt, a, 0.4) * some(lt, o.ate);
  if (k <= 0) return;
  const queda = (1 - prog(lt, a, a + 0.26, ease.inQuad)) * 260, am = clamp(1 - Math.abs(lt - a - 0.32) / 0.12);   // cai no fogão e amassa
  ctx.save(); ctx.translate(o.x ?? 660, (o.y ?? 1262) - queda); ctx.scale(1 + am * 0.1, 1 - am * 0.12);
  panelaDe(ctx, 0, 0, (o.escala ?? 1) * Math.min(1, k + 0.3), o.modelo ?? "feijao", t, { chia: prog(lt, b, b + 0.25) }); ctx.restore();
  if (o.colher) colherDe(ctx, o.colher, lt);
}
