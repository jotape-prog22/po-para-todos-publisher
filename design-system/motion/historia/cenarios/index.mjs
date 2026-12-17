// Cenários: cada um exporta desenhar(ctx, t, opcoes, lt) e, se houver algo na frente das pessoas, frente(…).
import * as ponto from "./ponto.mjs";
import * as cor from "./cor.mjs";
import * as padaria from "./padaria.mjs";
import * as cozinha from "./cozinha.mjs";
import * as lavanderia from "./lavanderia.mjs";
import * as sala from "./sala.mjs";
import * as carro from "./carro.mjs";
import * as quarto from "./quarto.mjs";
import * as ponte from "./ponte.mjs";
import * as rua from "./rua.mjs";
import * as praia from "./praia.mjs";
export const CENARIOS = { rua, praia, ponte, quarto, sala, ponto, cor, padaria, cozinha, lavanderia, carro };
