/**
 * Simulação do Simples Nacional em 2027: CBS e IBS dentro do DAS ou por fora (regime regular, "Simples híbrido").
 * Roda toda no navegador, sem servidor e sem banco. É estimativa: a premissa e os limites estão abaixo.
 *
 * Fontes:
 * - CBS de 10,5% em 2027: Resolução do Senado 61/2026.
 * - CBS reduzida em 0,1 ponto e IBS de 0,1% em 2027 e 2028: LC 214/2025, arts. 344 e 347. A soma continua 10,5%.
 * - Tabelas e partilha do Simples para 2027 e 2028: anexos da LC 123/2006 com a redação da LC 214/2025.
 * - Reduções de 30% (profissões regulamentadas) e de 60% (saúde e educação): LC 214/2025, arts. 127 e 128.
 *
 * Premissa da comparação: o cliente continua com o mesmo custo nas duas opções.
 * - Consumidor final: o preço total não muda, então a empresa absorve a CBS e o IBS cobrados por fora.
 * - Empresa que aproveita crédito: o imposto vai somado ao preço e volta para ela como crédito.
 * Compras entram com a alíquota cheia, de fornecedor fora do Simples.
 *
 * Ao virar o ano, revisar CBS_IBS, TABELAS e JANELA_OPCAO.
 */
export const CBS_IBS = 0.105;

export const JANELA_OPCAO = "de 1º a 31 de março de 2027, com efeito no segundo semestre";

/** Acima disso o IBS, o ICMS e o ISS saem do DAS e a conta passa a ser outra. */
export const LIMITE_MES = 300_000;

/** Diferença menor que isso, em relação ao faturamento, é tratada como empate. */
const MARGEM_EMPATE = 0.005;

type Anexo = "I" | "III" | "IV" | "V";

/** [receita em 12 meses até, alíquota nominal, parcela a deduzir, fatia de CBS + IBS no DAS] */
const TABELAS: Record<Anexo, [number, number, number, number][]> = {
  I: [
    [180_000, 0.04, 0, 0.155],
    [360_000, 0.073, 5_940, 0.155],
    [720_000, 0.095, 13_860, 0.155],
    [1_800_000, 0.107, 22_500, 0.155],
    [3_600_000, 0.143, 87_300, 0.155],
  ],
  III: [
    [180_000, 0.06, 0, 0.156],
    [360_000, 0.112, 9_360, 0.171],
    [720_000, 0.135, 17_640, 0.1661],
    [1_800_000, 0.16, 35_640, 0.1661],
    [3_600_000, 0.21, 125_640, 0.156],
  ],
  IV: [
    [180_000, 0.045, 0, 0.215],
    [360_000, 0.09, 8_100, 0.25],
    [720_000, 0.102, 12_420, 0.24],
    [1_800_000, 0.14, 39_780, 0.23],
    [3_600_000, 0.22, 183_780, 0.22],
  ],
  V: [
    [180_000, 0.155, 0, 0.1715],
    [360_000, 0.18, 4_500, 0.1715],
    [720_000, 0.195, 9_900, 0.1815],
    [1_800_000, 0.205, 17_100, 0.1915],
    [3_600_000, 0.23, 62_100, 0.1715],
  ],
};

/** Fatia do ISS na 5ª faixa. Se ela passar de 5% da receita, o ISS para em 5% e o excedente vai para os outros tributos. */
const ISS_5A_FAIXA: Partial<Record<Anexo, number>> = { III: 0.335, IV: 0.4 };
const TETO_ISS = 0.05;

export type Situacao = "simples" | "mei" | "presumido-real" | "abrindo";

export const ATIVIDADES = {
  comercio: { rotulo: "Comércio ou indústria", anexo: "I", reducao: 0 },
  saude: { rotulo: "Saúde (clínica, consultório, odontologia)", anexo: "fator-r", reducao: 0.6 },
  advocacia: { rotulo: "Advocacia", anexo: "IV", reducao: 0.3 },
  contabilidade: { rotulo: "Contabilidade", anexo: "III", reducao: 0.3 },
  engenharia: { rotulo: "Engenharia ou arquitetura", anexo: "fator-r", reducao: 0.3 },
  tecnologia: { rotulo: "Tecnologia, marketing ou consultoria", anexo: "fator-r", reducao: 0 },
  obras: { rotulo: "Obras, limpeza ou vigilância", anexo: "IV", reducao: 0 },
  servicos: { rotulo: "Outros serviços (salão, oficina, manutenção)", anexo: "III", reducao: 0 },
  outra: { rotulo: "Restaurante, hotel, transporte, imóveis, escola ou outra", anexo: null, reducao: 0 },
} as const satisfies Record<string, { rotulo: string; anexo: Anexo | "fator-r" | null; reducao: number }>;

export type Atividade = keyof typeof ATIVIDADES;

export interface Respostas {
  situacao: Situacao;
  atividade: Atividade;
  /** Média mensal, em reais. */
  faturamentoMes: number;
  /** Folha com encargos e pró-labore, média mensal. Só pesa nas atividades com Fator R. */
  folhaMes: number;
  /** Parte das vendas feita para empresas do Lucro Presumido ou Real, de 0 a 1. */
  vendasEmpresas: number;
  /** Compras e despesas com nota, de fornecedores fora do Simples, média mensal. */
  comprasMes: number;
}

export type MotivoConversa = "mei" | "presumido-real" | "abrindo" | "regra-propria" | "sublimite";

export interface ResultadoCalculado {
  tipo: "calculado";
  conclusao: "dentro" | "fora" | "empate";
  anexo: Anexo;
  dasMes: number;
  /** Positivo: sobra mais por mês pagando por fora. Negativo: sobra menos. */
  diferencaMes: number;
  /** Crédito que um cliente empresa aproveita a cada R$ 1.000 em cada opção. */
  creditoPorMilDentro: number;
  creditoPorMilFora: number;
}

export type Resultado = ResultadoCalculado | { tipo: "conversa"; motivo: MotivoConversa };

export const usaFolha = (atividade?: Atividade) => !!atividade && ATIVIDADES[atividade].anexo === "fator-r";

export function aliquotaEfetiva(anexo: Anexo, receita12: number) {
  const faixa = TABELAS[anexo].find(([ate]) => receita12 <= ate);
  if (!faixa) throw new RangeError("Receita acima do sublimite do Simples");
  const [, nominal, deduzir, fatia] = faixa;
  const efetiva = (receita12 * nominal - deduzir) / receita12;
  const iss = faixa === TABELAS[anexo][4] ? ISS_5A_FAIXA[anexo] : undefined;
  if (iss && efetiva * iss > TETO_ISS) {
    return { efetiva, fatia: ((efetiva - TETO_ISS) * (fatia / (1 - iss))) / efetiva };
  }
  return { efetiva, fatia };
}

export function simular(r: Respostas): Resultado {
  if (r.situacao !== "simples") return { tipo: "conversa", motivo: r.situacao };
  const atividade = ATIVIDADES[r.atividade];
  if (atividade.anexo === null) return { tipo: "conversa", motivo: "regra-propria" };
  if (r.faturamentoMes > LIMITE_MES) return { tipo: "conversa", motivo: "sublimite" };

  const anexo: Anexo =
    atividade.anexo === "fator-r" ? (r.folhaMes / r.faturamentoMes >= 0.28 ? "III" : "V") : atividade.anexo;
  const { efetiva, fatia } = aliquotaEfetiva(anexo, r.faturamentoMes * 12);
  const aliquotaVenda = CBS_IBS * (1 - atividade.reducao);
  const creditoDentro = efetiva * fatia;

  const receita = r.faturamentoMes;
  const sobraDentro = receita * (1 - efetiva);

  // Preço sem CBS e IBS que mantém o custo do cliente igual ao da opção "dentro do DAS".
  const receitaFora =
    receita * r.vendasEmpresas * (1 - creditoDentro) + (receita * (1 - r.vendasEmpresas)) / (1 + aliquotaVenda);
  const creditoCompras = (r.comprasMes * CBS_IBS) / (1 + CBS_IBS);
  const sobraFora = receitaFora * (1 - efetiva * (1 - fatia)) + creditoCompras;

  const diferencaMes = sobraFora - sobraDentro;
  const peso = diferencaMes / receita;

  return {
    tipo: "calculado",
    conclusao: Math.abs(peso) < MARGEM_EMPATE ? "empate" : peso > 0 ? "fora" : "dentro",
    anexo,
    dasMes: receita * efetiva,
    diferencaMes,
    creditoPorMilDentro: 1000 * creditoDentro,
    creditoPorMilFora: 1000 * aliquotaVenda,
  };
}
