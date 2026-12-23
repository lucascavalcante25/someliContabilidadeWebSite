import { autonomo } from "./autonomo";
import { cbsIbs } from "./cbsIbs";
import { emDia } from "./emDia";
import { fatorR } from "./fatorR";
import { funcionario } from "./funcionario";
import { mei } from "./mei";

/** Ordem em que aparecem no site. Cada uma também precisa de simulador/<slug>/index.html (um teste confere). */
export const SIMULACOES = [fatorR, cbsIbs, mei, autonomo, funcionario, emDia];
