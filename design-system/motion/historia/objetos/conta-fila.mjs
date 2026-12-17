// As três contas da fila, para a Colinha. { modo: "espera" | "cresce" | "caixas", x, y (topo), escala }
import { P } from "../paleta.mjs";
import { caixa, elipse, poli, texto, traco, FONTE } from "../desenho.mjs";
import { desenharFigurante } from "./fila.mjs";
import { desenhar as registradora } from "./registradora.mjs";
const T = FONTE.titulo;
export const FILA = { frente: 20, atende: 2, chega: 3, porAtendimento: 2 };
const gente = (ctx, i, x, y, e, humor, pose, lt, t, olha = 0.6) => desenharFigurante(ctx, i, { x, y, escala: e, humor, pose, olha }, lt, t);
const cartaz = (ctx, y, h, cor = "branco") => { caixa(ctx, -452, y + 12, 920, h, 34, P.sombra); caixa(ctx, -460, y, 920, h, 34, P[cor]); };
// Conta em uma linha: [[texto grande, legenda], "sinal", …, resultado em destaque]
function conta(ctx, y, partes) {
  const h = 190; cartaz(ctx, y, h);
  for (const { x, s, leg, w, destaque, sinal } of partes) {
    if (sinal) { texto(ctx, sinal, x, y + 76, { tam: 92, cor: P.azulEscuro, fonte: T }); continue; }
    if (destaque) caixa(ctx, x - w / 2, y + 18, w, h - 36, 26, P.amarelo);
    texto(ctx, s, x, y + 76, { tam: 100, cor: P.marinho, fonte: T, max: w - 24 }); texto(ctx, leg, x, y + 146, { tam: 38, cor: destaque ? P.marinho : P.asfalto, max: w - 10 });
  }
}
const seta = (ctx, x, y, cor, dir = 1) => poli(ctx, [[x - 46 * dir, y - 18], [x + 6 * dir, y - 18], [x + 6 * dir, y - 44], [x + 50 * dir, y], [x + 6 * dir, y + 44], [x + 6 * dir, y + 18], [x - 46 * dir, y + 18]], P[cor]);

const MODOS = {
  espera(ctx, o, lt, t) {
    cartaz(ctx, 0, 366, "ceuClaro"); ctx.save(); ctx.beginPath(); ctx.roundRect(-460, 0, 920, 366, 34); ctx.clip();
    caixa(ctx, -460, 172, 920, 24, 0, P.calcada); caixa(ctx, -460, 336, 920, 40, 0, P.calcada);
    const n = FILA.frente; for (let l = 0; l < 2; l++) for (let k = 0; k < n / 2; k++) gente(ctx, l * 10 + k, -410 + k * 91, l ? 350 : 184, 0.22, ["neutro", "cansado", "irritado", "neutro"][(k + l) % 4], ["parado", "celular", "cintura", "bracos"][(k * 3 + l) % 4], lt, t);
    ctx.restore();
    conta(ctx, 396, [{ x: -338, w: 230, s: String(n), leg: "na frente" }, { x: -200, sinal: "÷" }, { x: -58, w: 230, s: String(FILA.atende), leg: "por minuto" }, { x: 98, sinal: "=" }, { x: 294, w: 296, s: `${n / FILA.atende} min`, leg: "de espera", destaque: true }]);
  },
  cresce(ctx, o, lt, t) {
    for (const [x, q, s, cor, h, p] of [[-236, FILA.chega, "chegam", "verde", "feliz", "parado"], [236, FILA.atende, "saem", "azulEscuro", "rindo", "acenar"]]) {
      caixa(ctx, x - 216, 12, 448, 350, 34, P.sombra); caixa(ctx, x - 224, 0, 448, 350, 34, P.branco); caixa(ctx, x - 224, 0, 448, 96, [34, 34, 0, 0], P[cor]); texto(ctx, `${s} ${q}`, x, 51, { tam: 62, cor: P.branco, fonte: T });
      for (let k = 0; k < q; k++) gente(ctx, (x < 0 ? 4 : 13) + k, x + (k - (q - 1) / 2) * 132, 330, 0.29, h, p, lt, t);
    }
    texto(ctx, "por minuto", 0, 392, { tam: 42, cor: P.branco });
    cartaz(ctx, 426, 150, "amarelo"); const d = FILA.chega - FILA.atende; texto(ctx, `+${d} por minuto`, -252, 503, { tam: 54, cor: P.marinho, fonte: T, max: 370 }); seta(ctx, -6, 501, "vermelho"); texto(ctx, `+${d * 60} em 1 hora`, 250, 503, { tam: 54, cor: P.vermelho, fonte: T, max: 376 });
  },
  caixas(ctx, o, lt, t) {
    conta(ctx, 0, [{ x: -338, w: 230, s: String(FILA.chega), leg: "por minuto" }, { x: -190, sinal: "×" }, { x: -22, w: 250, s: `${FILA.porAtendimento} min`, leg: "cada um" }, { x: 146, sinal: "=" }, { x: 316, w: 252, s: String(FILA.chega * FILA.porAtendimento), leg: "ocupados", destaque: true }]);
    const n = FILA.chega * FILA.porAtendimento + 1;
    for (let k = 0; k < n; k++) { const l = k < 4 ? 0 : 1, c = l ? k - 4 : k, x = l ? -240 + c * 230 : -345 + c * 230, y = l ? 590 : 406, novo = k === n - 1; if (novo) { caixa(ctx, x - 112, y - 188, 224, 200, 28, P.amarelo); } registradora(ctx, { x, y, escala: 0.8, rotulo: novo ? "+1" : `CAIXA ${k + 1}`, visor: novo ? "folga" : "cheio" }); }
  },
};
export function desenhar(ctx, o, lt, t) { ctx.save(); ctx.translate(o.x ?? 540, o.y ?? 260); ctx.scale(o.escala ?? 1, o.escala ?? 1); MODOS[o.modo](ctx, o, lt, t); ctx.restore(); }
