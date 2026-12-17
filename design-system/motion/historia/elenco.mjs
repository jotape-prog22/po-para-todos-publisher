// O elenco fixo das Historinhas. Cada pessoa: aparência (lida por personagem.mjs) e cor da legenda.
import { P } from "./paleta.mjs";

export const ELENCO = {
  bia: {
    nome: "Bia", legenda: "#FFD966",
    pele: "#8D5A3B", peleSombra: "#774729", bochecha: "#B5634B",
    cabelo: { estilo: "cacheado", cor: "#2B1B17", luz: "#43302A" },
    roupa: { estilo: "camiseta", cor: P.amarelo, sombra: "#E8A51C", detalhe: P.marinho },
    calca: "#2F5D8C", sapato: "#FFFFFF", mochila: P.vermelho, brinco: P.amarelo,
    altura: 0.97, largura: 0.88,
  },
  ze: {
    nome: "Seu Zé", legenda: "#9FD8FF",
    pele: "#E3A878", peleSombra: "#CC8E5E", bochecha: "#E88468",
    cabelo: { estilo: "chapeu-padeiro", cor: "#6B5B53", luz: "#857469" }, bigode: "#5A4A43",
    roupa: { estilo: "avental", cor: "#4F86B8", sombra: "#3D6E9C", detalhe: "#FFFFFF" },
    calca: "#3B4252", sapato: "#2A2F3A", altura: 0.98, largura: 1.22,
  },
  cida: {
    nome: "Dona Cida", legenda: "#F9B4C4",
    pele: "#B97A50", peleSombra: "#A0643D", bochecha: "#D9775F",
    cabelo: { estilo: "coque", cor: "#DAD7DC", luz: "#F3F1F5" }, oculos: "#7A2E4B", brinco: "#FFFFFF",
    roupa: { estilo: "vestido", cor: "#C8456B", sombra: "#A93557", detalhe: "#FFE1E8" },
    calca: "#B97A50", sapato: "#7A2E4B", altura: 0.88, largura: 1.06,
  },
  leo: {
    nome: "Léo", legenda: "#B8E986",
    pele: "#F0C096", peleSombra: "#DCA577", bochecha: "#F08D77",
    cabelo: { estilo: "bone", cor: "#5A3420", luz: "#74472E", bone: P.verde, aba: "#3F8503" },
    roupa: { estilo: "camiseta", cor: "#FFFFFF", sombra: "#DDE5EC", detalhe: P.verde },
    calca: "#4A4E69", sapato: P.vermelho, altura: 0.92, largura: 0.82,
  },
};
