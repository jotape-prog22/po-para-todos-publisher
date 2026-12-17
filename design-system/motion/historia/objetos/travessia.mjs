// A travessia da ponte, passo a passo. { em, y: 1010 (tabuleiro), escala: 0.5, passos: [{ quem: ["bia","leo"], para: "d", min: 2 }], segundos: [1.5, …] (opcional) }
// Quem carrega a lanterna é o primeiro de "quem"; a conta dos minutos sai do mesmo roteiro (lista à parte: { lista: y }).
import { P } from "../paleta.mjs";
import { ELENCO } from "../elenco.mjs";
import { desenharPersonagem } from "../personagem.mjs";
import { caixa, elipse, poli, texto, surge, entra, traco, FONTE } from "../desenho.mjs";
import { lerp, prog, ease } from "../../util.mjs";

const VAGA = { e: { ze: 66, cida: 132, leo: 196, bia: 250 }, d: { bia: 830, leo: 890, cida: 950, ze: 1014 } };
export function brilho(ctx, x, y, e = 1, t = 0) {   // vai atrás das pessoas, para não manchar o rosto
  ctx.save(); ctx.translate(x, y); ctx.scale(e, e); const r = 150 + Math.sin(t * 7) * 5; const g = ctx.createRadialGradient(0, 0, 8, 0, 0, r * 1.5); g.addColorStop(0, "rgba(255,211,77,.75)"); g.addColorStop(1, "rgba(255,211,77,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r * 1.5, 0, 7); ctx.fill(); ctx.restore();
}
export function lanterna(ctx, x, y, e = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(e, e);
  ctx.strokeStyle = P.tinta; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, -34, 18, Math.PI, 0); ctx.stroke();
  poli(ctx, [[-24, -34], [24, -34], [16, -48], [-16, -48]], P.tinta); caixa(ctx, -20, -34, 40, 54, 8, P.sol); elipse(ctx, 0, -4, 9, 15, P.branco); caixa(ctx, -25, 18, 50, 13, 5, P.tinta); for (const l of [-19, 19]) traco(ctx, [[l, -32], [l, 18]], 5, P.tinta);
  ctx.restore();
}
// Início e fim (segundos do plano) de cada passo.
export function horario(o) {
  let t = o.t ?? 0; return o.passos.map((p, i) => { const d = o.segundos?.[i] ?? 0.9 + Math.sqrt(p.min) * 0.75, a = t; t += d + (o.pausa ?? 0.45); return { ...p, a, b: a + d }; });
}
export function desenhar(ctx, o, lt, t) {
  const Y = o.y ?? 1010, e = o.escala ?? 0.5, ps = horario(o), nomes = ["ze", "cida", "leo", "bia"];
  if (o.lista) return lista(ctx, o, ps, lt);
  const dono = [...ps].reverse().find((p) => lt >= p.a)?.quem[0] ?? ps[0].quem[0], estado = {};
  for (const quem of nomes) {
    let lado = "e", m = { x: VAGA.e[quem], y: Y, escala: e, olha: 0.7, pose: "parado", humor: "neutro" };
    for (const p of ps) {
      if (!p.quem.includes(quem) || lt < p.a) continue;
      const atras = p.quem.indexOf(quem), x0 = VAGA[lado][quem], x1 = VAGA[p.para][quem], k = prog(lt, p.a, p.b), s = Math.sign(x1 - x0);
      // anda junto: entra na ponte no mesmo passo, um atrás do outro
      const meio = 540 + s * 250 * 2 * (ease.inOutQuad(k) - 0.5), alvo = k < 0.18 ? lerp(x0, meio - s * atras * 92, k / 0.18) : k > 0.82 ? lerp(meio - s * atras * 92, x1, (k - 0.82) / 0.18) : meio - s * atras * 92;
      m = { ...m, x: alvo, olha: s * 0.8, anda: k < 1, humor: p.min >= 10 ? "cansado" : "feliz" }; lado = p.para;
      if (k >= 1) m.olha = p.para === "d" ? -0.6 : 0.7;
    }
    if (lt > ps.at(-1).b) m = { ...m, pose: "comemora", humor: "rindo", y: Y - Math.abs(Math.sin(lt * 6 + m.x)) * 22 };
    estado[quem] = m;
  }
  const d = estado[dono], luz = [d.x + Math.sign(d.olha || 1) * 214 * e, d.y - (d.pose === "comemora" ? 716 : 420) * e * ELENCO[dono].altura - 8, 0.95 * Math.min(1, e * 2)];
  brilho(ctx, ...luz, t);
  for (const quem of nomes) {
    const m = estado[quem], anda = m.anda ? { acoes: [{ t: lt - 0.5, dur: 1, x: m.x + Math.sign(m.olha) }], x: m.x - Math.sign(m.olha) } : {};
    desenharPersonagem(ctx, ELENCO[quem], { ...m, ...anda, pose: quem === dono && m.pose === "parado" ? "bandeja" : m.pose, item: null }, lt, t, 0);
  }
  lanterna(ctx, ...luz);
}
// A conta: uma linha por passo, e o total correndo.
const frase = (p) => { const n = p.quem.map((q) => ELENCO[q].nome.replace("Dona ", "").replace("Seu ", "")).join(" e "); return `${n} ${p.quem.length > 1 ? (p.para === "d" ? "vão" : "voltam") : p.para === "d" ? "vai" : "volta"}`; };
function lista(ctx, o, ps, lt) {
  let soma = 0; const alt = 78;
  ps.forEach((p, i) => {
    const y = o.lista + i * (alt + 8), k = entra(lt, p.a);
    surge(ctx, 370, y, k, () => { const forte = p.min >= 10; caixa(ctx, -310, -alt / 2, 620, alt, 22, forte ? P.vermelho : P.branco); texto(ctx, frase(p), -278, 3, { tam: 46, cor: forte ? P.branco : P.tinta, alinha: "left" }); texto(ctx, `${p.min}`, 276, 3, { tam: 52, cor: forte ? P.branco : P.vermelho, fonte: FONTE.titulo, alinha: "right" }); });
    soma += p.min * prog(lt, p.a, p.b);
  });
  const fim = lt > ps.at(-1).b, b = fim ? entra(lt, ps.at(-1).b, 0.4) : 1;
  surge(ctx, 852, o.lista + 2 * (alt + 8), entra(lt, o.t ?? 0) * (fim ? 0.85 + 0.15 * b : 1), () => { caixa(ctx, -150, -170, 300, 340, 44, fim ? P.amarelo : P.marinho); texto(ctx, String(Math.round(soma)), 0, -26, { tam: 168, cor: fim ? P.marinho : P.amarelo, fonte: FONTE.titulo, max: 260 }); texto(ctx, "minutos", 0, 100, { tam: 50, cor: fim ? P.marinho : P.branco }); });
}
