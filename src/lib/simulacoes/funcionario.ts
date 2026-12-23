import { reais, texto, valor, type Simulacao, type Tela } from "@/components/simulador/perguntas";
import { SALARIO_MINIMO } from "@/lib/tributos2027";

/**
 * Custo médio mensal de um empregado CLT ao longo do ano: 12 salários (um deles, o de férias), 13º e 1/3 de férias.
 * FGTS de 8% e INSS da empresa incidem sobre os três (Lei 8.036/1990; Lei 8.212/1991, art. 22; STF, Tema 985).
 */
const RAT = 0.02;
const PATRONAL = {
  mei: 0.03,
  simples: 0,
  "simples-iv": 0.2 + RAT,
  presumido: 0.2 + RAT + 0.058,
} as const;
export type RegimeEmpresa = keyof typeof PATRONAL;

export function custoFuncionario(regime: RegimeEmpresa, salario: number, beneficios: number) {
  const decimo = salario / 12;
  const terco = salario / 36;
  const remuneracao = salario + decimo + terco;
  const fgts = remuneracao * 0.08;
  const inss = remuneracao * PATRONAL[regime];
  return {
    decimo, terco, fgts, inss, beneficios,
    total: remuneracao + fgts + inss + beneficios,
    /** 40% do FGTS, só devida em demissão sem justa causa. Fica fora do total. */
    reservaMulta: fgts * 0.4,
    /** Quanto o total muda se o risco da atividade for 1% ou 3%, e não 2%. */
    variacaoRat: regime === "simples-iv" || regime === "presumido" ? remuneracao * 0.01 : 0,
  };
}

function resultado(r: Record<string, string | number>): Tela {
  const regime = texto(r, "regime") as RegimeEmpresa;
  const salario = valor(r, "salario");
  const c = custoFuncionario(regime, salario, valor(r, "beneficios"));
  const vezes = (c.total / salario).toLocaleString("pt-BR", { maximumFractionDigits: 2 });
  return {
    titulo: `Esse funcionário custa ${vezes} vezes o salário.`,
    numero: { antes: "Em média, serão ", valor: reais(c.total), depois: " por mês ao longo do ano." },
    texto: "O 13º e as férias não saem todo mês, mas é bom guardar um pouco sempre para não faltar na hora de pagar.",
    linhas: [
      { rotulo: "Salário", valor: reais(salario) },
      { rotulo: "Reserva para o 13º", valor: reais(c.decimo) },
      { rotulo: "Reserva para o adicional de férias (1/3)", valor: reais(c.terco) },
      { rotulo: "FGTS (8%)", valor: reais(c.fgts) },
      { rotulo: "INSS pago pela empresa", valor: regime === "simples" ? "Já está no DAS" : reais(c.inss) },
      ...(c.beneficios > 0 ? [{ rotulo: "Benefícios", valor: reais(c.beneficios) }] : []),
    ],
    atencao:
      regime === "mei"
        ? "O MEI só pode pagar o salário mínimo ou o piso da categoria. Em 2027, pode ter até 2 empregados."
        : salario < SALARIO_MINIMO
          ? `O salário mínimo previsto para 2027 é ${reais(SALARIO_MINIMO)}. Pagar menos só é possível com jornada reduzida, na proporção.`
          : "Confira também o piso e os benefícios obrigatórios na convenção coletiva da categoria.",
    comoCalculamos: [
      "É a média do ano: 12 salários, 13º e 1/3 de férias, com FGTS e INSS sobre tudo. Não inclui substituto nas férias, horas extras nem adicionais.",
      `Se um dia houver demissão sem justa causa, há multa de 40% do FGTS. Para se prevenir, guarde mais ${reais(c.reservaMulta)} por mês.`,
      ...(c.variacaoRat > 0
        ? [`Usamos 2% de seguro de acidente de trabalho. Ele vai de 1% a 3% conforme a atividade, o que muda a conta em até ${reais(c.variacaoRat)} por mês.`]
        : []),
      ...(regime === "presumido" ? ["Para Sistema S e outras entidades, usamos 5,8%, o mais comum em comércio e serviços."] : []),
    ],
  };
}

export const funcionario: Simulacao = {
  slug: "custo-funcionario",
  nome: "Quanto custa contratar?",
  chamada: "O custo real de um funcionário com carteira, incluindo 13º, férias, FGTS e INSS.",
  titulo: "Quanto custa contratar um funcionário?",
  tituloPagina: "Quanto custa um funcionário em 2027? Simule | SOMELI",
  descricaoPagina: "Calcule de graça o custo mensal de um funcionário CLT no MEI, Simples, Lucro Presumido ou Real, com 13º, férias, FGTS e INSS.",
  totalAPartirDe: 0,
  perguntas: () => [
    {
      campo: "regime", tipo: "opcoes", titulo: "Como é a sua empresa?", resumo: "Empresa",
      opcoes: [
        { valor: "mei", rotulo: "MEI" },
        { valor: "simples", rotulo: "Simples Nacional" },
        { valor: "simples-iv", rotulo: "Simples: obras, limpeza, vigilância ou advocacia" },
        { valor: "presumido", rotulo: "Lucro Presumido ou Lucro Real" },
      ],
    },
    { campo: "salario", tipo: "valor", titulo: "Qual será o salário por mês?", ajuda: "O valor que vai na carteira, antes dos descontos.", resumo: "Salário" },
    {
      campo: "beneficios", tipo: "valor", aceitaZero: true, titulo: "Quanto a empresa vai pagar em benefícios?",
      ajuda: "Vale-transporte, alimentação, plano de saúde. Conte só a parte da empresa, por mês. Se não souber, coloque 0.", resumo: "Benefícios por mês",
    },
  ],
  resultado,
};
