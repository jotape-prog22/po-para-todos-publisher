// Os objetos do episódio da troca de presentes, com o nome que vai no reel.json.
import * as presente from "./presente.mjs";
import * as balao from "./balao.mjs";
import * as trocas from "./trocas.mjs";
import * as trocaRim from "./troca-rim.mjs";
import * as caixaPresente from "./caixa-presente.mjs";
export const NATAL = { presente, "na-pessoa": presente.naPessoa, balao, "trocas-pares": trocas.pares, "trocas-roda": trocas, "troca-rim": trocaRim, "caixa-presente": caixaPresente };
