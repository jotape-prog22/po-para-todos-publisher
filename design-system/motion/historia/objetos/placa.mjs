// Placa do ponto, grande: { x, y, titulo, numero, unidade, marcos: [entra, número] }
import { P } from "../paleta.mjs";
import { caixa, texto, surge, entra, some, FONTE, traco } from "../desenho.mjs";
export function desenhar(ctx, o, lt) {
  const [a = 0, b = 0.3] = o.marcos ?? [], k = entra(lt, a) * some(lt, o.ate);
  surge(ctx, o.x ?? 540, o.y ?? 900, k, () => {
    caixa(ctx, -26, 250, 52, 900, 10, P.metalEscuro);
    caixa(ctx, -380, -330, 760, 620, 54, P.marinho); caixa(ctx, -356, -306, 712, 572, 40, P.branco);
    caixa(ctx, -356, -306, 712, 150, 40, P.azul); caixa(ctx, -356, -220, 712, 64, 0, P.azul);
    texto(ctx, o.titulo ?? "LINHA PO 10", 0, -230, { tam: 66, cor: P.branco, fonte: FONTE.titulo, max: 640 });
    texto(ctx, o.antes ?? "um ônibus a cada", 0, -92, { tam: 50, cor: P.tinta });
    surge(ctx, 0, 60, entra(lt, b, 0.4), () => texto(ctx, o.numero ?? "10", 0, 0, { tam: 230, cor: P.verde, fonte: FONTE.titulo }));
    texto(ctx, o.unidade ?? "minutos", 0, 206, { tam: 62, cor: P.tinta });
  });
}
