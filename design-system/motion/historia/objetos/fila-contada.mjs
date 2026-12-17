// Fila em zigue-zague vista de frente: 20 pessoas na frente do Léo, contadas uma a uma. { marcos: [entra, começa a contar, termina], rotulo }
import { P } from "../paleta.mjs";
import { caixa, texto, elipse, traco, surge, entra, FONTE } from "../desenho.mjs";
import { prog, ease, pulse } from "../../util.mjs";
import { desenharFigurante } from "./fila.mjs";
const X = (c) => 540 + (c - 3) * 143, Y = [858, 1128, 1398], E = 0.5;
// lugar da pessoa n (0 = Léo, 1 = logo à frente dele … 20 = no balcão)
const lugar = (n) => (n < 7 ? [n, 2, 1] : n < 14 ? [13 - n, 1, -1] : [n - 14, 0, 1]);
export function desenhar(ctx, o, lt, t) {
  const [a = 0, b = 0.6, c = 3] = o.marcos ?? [], conta = Math.floor(prog(lt, b, c, ease.linear) * 20 + 1e-6);
  const quando = (n) => b + ((c - b) * n) / 20;
  for (let l = 0; l < 3; l++) {
    // corrimão que faz a fila dobrar, atrás de cada fileira
    for (let k = 0; k < 7; k++) { const col = l === 1 ? 6 - k : k, n = l === 2 ? k : l === 1 ? 7 + k : 14 + k, y = Y[l], x = X(col), ke = entra(lt, a + n * 0.012, 0.28); if (ke <= 0) continue;
      const feito = n > 0 && n <= conta, pulo = feito ? Math.sin(Math.PI * prog(lt, quando(n), quando(n) + 0.26)) * 34 : 0;
      ctx.save(); ctx.translate(x, y); ctx.scale(ke, ke);
      desenharFigurante(ctx, n ? n - 1 + 20 * 0 : "leo", { x: 0, y: -pulo, escala: E, olha: lugar(n)[2] * 0.6, pose: n ? (feito ? "parado" : ["parado", "cintura", "bracos"][n % 3]) : "apontar", humor: n ? (feito ? "feliz" : ["neutro", "cansado"][n % 2]) : "esperto" }, lt, t);
      ctx.restore();
    }
    if (l < 2) { const x0 = l === 0 ? 20 : 130, x1 = l === 0 ? 950 : 1060, y = Y[l] + 20; caixa(ctx, x0, y - 8, x1 - x0, 14, 7, P.vermelho); for (let p = 0; p <= 4; p++) { const px = x0 + ((x1 - x0) * p) / 4; caixa(ctx, px - 8, y - 40, 16, 64, 8, P.amarelo); elipse(ctx, px, y - 42, 14, 14, P.amarelo); } }
  }
  // números sobre as cabeças
  for (let n = 1; n <= conta; n++) { const [col, l] = lugar(n), k = entra(lt, quando(n), 0.2); surge(ctx, X(col), Y[l] - 388, k, () => { elipse(ctx, 0, 0, 37, 37, P.marinho); elipse(ctx, 0, 0, 31, 31, n === 20 ? P.amarelo : P.branco); texto(ctx, String(n), 0, 2, { tam: 36, cor: P.marinho, fonte: FONTE.titulo }); }); }
  // placar
  surge(ctx, 540, 352, entra(lt, a), () => {
    const z = 1 + pulse(lt, c, 0.1) * 0.16 * (lt >= c ? 1 : 0); ctx.scale(z, z);
    caixa(ctx, -330, -78, 660, 168, 44, P.sombra); caixa(ctx, -330, -86, 660, 168, 44, conta === 20 ? P.amarelo : P.branco);
    texto(ctx, String(conta), -190, 4, { tam: 138, cor: P.marinho, fonte: FONTE.titulo, max: 220 });
    texto(ctx, "pessoas na", 110, -30, { tam: 50, cor: P.marinho }); texto(ctx, "sua frente", 110, 28, { tam: 50, cor: P.marinho });
  });
}
