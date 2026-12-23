/**
 * Valores oficiais usados pelas simulações. Revisar todo começo de ano, com o contador.
 *
 * - Salário mínimo de 2027: R$ 1.743, confirmado pelo governo em 11/12/2026 (conferir quando sair o decreto).
 * - Teto do INSS: ainda o de 2026 (Portaria MPS/MF 13/2026). O de 2027 sai em portaria de janeiro.
 * - IRPF: tabela mensal e redução da Lei 15.270/2025, página de tabelas da Receita Federal. Sem tabela nova para 2027.
 * - MEI: limite de R$ 110 mil em 2027 e até 2 empregados (LC 238/2026); DAS do Anexo VII da LC 123/2006.
 */
export const SALARIO_MINIMO = 1743;
export const TETO_INSS = 8475.55;

export const MEI = {
  limiteAno: 110_000,
  limiteMes: 110_000 / 12,
  tolerancia: 1.2,
  maxEmpregados: 2,
  limite2026: 81_000,
  icms: 1,
  iss: 5,
  cbsIbs: 1,
} as const;

/** Acima disso no mês, a distribuição de lucro entra na regra dos 10% da Lei 15.270/2025. */
export const LIMITE_LUCRO_ISENTO = 50_000;

const FAIXAS_IR: [number, number, number][] = [
  [2428.8, 0, 0],
  [2826.65, 0.075, 182.16],
  [3751.05, 0.15, 394.16],
  [4664.68, 0.225, 675.49],
  [Infinity, 0.275, 908.73],
];
const DESCONTO_SIMPLIFICADO = 607.2;

/** Imposto de Renda do mês. Usa o que for melhor: as deduções informadas ou o desconto simplificado. */
export function impostoDeRenda(rendimento: number, deducoes: number): number {
  const base = Math.max(0, rendimento - Math.max(deducoes, DESCONTO_SIMPLIFICADO));
  const [, aliquota, deduzir] = FAIXAS_IR.find(([ate]) => base <= ate)!;
  const imposto = base * aliquota - deduzir;
  // A redução olha o rendimento do mês, antes das deduções.
  const reducao = rendimento <= 5000 ? imposto : rendimento <= 7350 ? 978.62 - 0.133145 * rendimento : 0;
  return Math.max(0, imposto - Math.max(0, reducao));
}

/** INSS e IR que o sócio paga sobre o pró-labore. */
export function descontosProLabore(proLabore: number) {
  const inss = Math.min(proLabore, TETO_INSS) * 0.11;
  return { inss, ir: impostoDeRenda(proLabore, inss) };
}

/** Pró-labore que fecha a folha em 28% do faturamento, arredondado para cima no centavo. */
export const folhaDoFatorR = (faturamento: number) => Math.ceil(faturamento * 28 - 1e-6) / 100;
export const atingeFatorR = (folha: number, faturamento: number) => folha / faturamento >= 0.28 - 1e-9;
