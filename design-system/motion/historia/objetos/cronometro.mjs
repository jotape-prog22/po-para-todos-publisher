// Cronômetro de 1 volta = 1 minuto. { x, y, raio, rotulo: "1 minuto", entra, marcos: [começa a girar, termina] }
import { P } from "../paleta.mjs";
import { caixa, elipse, traco, texto, surge, entra, FONTE } from "../desenho.mjs";
import { TAU, prog, ease, pulse } from "../../util.mjs";
export function desenhar(ctx, o, lt) {
  const [a = 0, b = 2] = o.marcos ?? [], k = prog(lt, a, b, ease.inOutQuad), r = (o.raio ?? 170) / 100, ang = k * TAU, bate = lt >= b ? pulse(lt, b, 0.1) : 0;
  surge(ctx, o.x ?? 250, o.y ?? 520, entra(lt, o.t ?? 0), () => {
    ctx.scale(r * (1 + bate * 0.1), r * (1 + bate * 0.1));
    caixa(ctx, -15, -140, 30, 34, 8, P.marinho); caixa(ctx, -26, -152, 52, 22, 10, P.vermelho);
    elipse(ctx, 4, 8, 106, 106, P.sombra); elipse(ctx, 0, 0, 105, 105, P.marinho); elipse(ctx, 0, 0, 89, 89, P.branco);
    if (k > 0) { ctx.fillStyle = k >= 1 ? P.verdeSuave : P.sol; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 84, -Math.PI / 2, -Math.PI / 2 + Math.min(ang, TAU - 0.0001)); ctx.closePath(); ctx.fill(); }
    for (let i = 0; i < 12; i++) { const g = (i * TAU) / 12; traco(ctx, [[Math.sin(g) * (i % 3 ? 72 : 64), -Math.cos(g) * (i % 3 ? 72 : 64)], [Math.sin(g) * 79, -Math.cos(g) * 79]], i % 3 ? 4 : 7, P.marinho); }
    traco(ctx, [[-Math.sin(ang) * 14, Math.cos(ang) * 14], [Math.sin(ang) * 68, -Math.cos(ang) * 68]], 8, P.vermelho); elipse(ctx, 0, 0, 10, 10, P.marinho);
    caixa(ctx, -88, 88, 176, 52, 18, P.marinho); texto(ctx, o.rotulo ?? "1 minuto", 0, 115, { tam: 33, cor: P.amarelo, fonte: FONTE.titulo, max: 156 });
  });
}
