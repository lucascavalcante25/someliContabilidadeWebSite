import { cerca, reais, texto, valor, type Pergunta, type Simulacao, type Tela } from "@/components/simulador/perguntas";
import { CBS_IBS, LIMITE_MES, aliquotaEfetiva } from "@/lib/simulacaoSimples";
import { LIMITE_LUCRO_ISENTO, SALARIO_MINIMO, TETO_INSS, atingeFatorR, descontosProLabore, folhaDoFatorR, impostoDeRenda } from "@/lib/tributos2027";

/**
 * Autônomo (pessoa física) contra empresa no Simples, um profissional, sem funcionários na empresa.
 * Onde a regra deixa dúvida, a conta favorece o autônomo, para não exagerar a vantagem de abrir empresa:
 * todas as despesas são dedutíveis e geram crédito, e a CBS não entra na base do IR (a Receita ainda não orientou).
 * A pessoa física que trabalha por conta própria paga CBS e IBS a partir de 2027 (LC 214/2025, art. 21).
 */
const PROFISSOES = {
  saude: { rotulo: "Saúde (medicina, odontologia, psicologia, fisioterapia)", anexo: "fator-r", reducao: 0.6 },
  advocacia: { rotulo: "Advocacia", anexo: "IV", reducao: 0.3 },
  engenharia: { rotulo: "Engenharia ou arquitetura", anexo: "fator-r", reducao: 0.3 },
  tecnologia: { rotulo: "Tecnologia ou consultoria", anexo: "fator-r", reducao: 0 },
} as const;
export type Profissao = keyof typeof PROFISSOES;

export interface EntradaAutonomo {
  profissao: Profissao;
  clientes: "pessoas" | "empresas";
  recebeMes: number;
  despesasMes: number;
}

export function calcularAutonomo({ profissao, clientes, recebeMes, despesasMes }: EntradaAutonomo) {
  const { anexo, reducao } = PROFISSOES[profissao];

  // Pessoa física. Para pessoas, o preço não muda e a CBS sai de dentro dele; empresas recebem de volta como crédito.
  const aliquota = CBS_IBS * (1 - reducao);
  const semCbs = clientes === "pessoas" ? recebeMes / (1 + aliquota) : recebeMes;
  const devida = recebeMes - semCbs;
  const credito = Math.min(devida, (despesasMes * CBS_IBS) / (1 + CBS_IBS));
  const cbs = devida - credito;
  const inss = Math.min(semCbs, TETO_INSS) * (clientes === "pessoas" ? 0.2 : 0.11);
  const ir = impostoDeRenda(semCbs, despesasMes - credito + inss);
  const pf = { cbs, inss, ir, total: cbs + inss + ir };

  // Empresa: no Fator R, testa o pró-labore mínimo e o que leva ao Anexo III, e fica com o mais barato.
  const opcoes = (anexo === "IV" ? [SALARIO_MINIMO] : [SALARIO_MINIMO, Math.max(SALARIO_MINIMO, folhaDoFatorR(recebeMes))]).map((proLabore) => {
    const tabela = anexo === "IV" ? "IV" : atingeFatorR(proLabore, recebeMes) ? "III" : "V";
    const das = recebeMes * aliquotaEfetiva(tabela, recebeMes * 12).efetiva;
    const patronal = tabela === "IV" ? proLabore * 0.2 : 0;
    const socio = descontosProLabore(proLabore);
    return { tabela, proLabore, das, inss: socio.inss + patronal, ir: socio.ir, total: das + patronal + socio.inss + socio.ir };
  });
  const pj = opcoes.reduce((a, b) => (b.total < a.total ? b : a));
  return { pf, pj, diferenca: pf.total - pj.total };
}

function resultado(r: Record<string, string | number>): Tela {
  if (texto(r, "profissao") === "outra") {
    return {
      titulo: "Sua atividade pode caber no MEI ou ter regra própria.",
      texto: "Muitos trabalhos por conta própria podem ser MEI, que em 2027 aceita até R$ 110 mil por ano e tem guia fixa. A gente confere se a sua atividade está na lista.",
    };
  }
  const recebeMes = valor(r, "recebeMes");
  const despesasMes = valor(r, "despesasMes");
  if (recebeMes - despesasMes < SALARIO_MINIMO * 2) {
    return {
      titulo: "Com essa renda, abrir empresa ainda pode ser cedo.",
      texto: "Os custos fixos de uma empresa, como contabilidade e INSS do sócio, pesam muito em rendas menores. Vale organizar o INSS e o carnê-leão agora e planejar a mudança.",
    };
  }
  if (recebeMes - despesasMes > LIMITE_LUCRO_ISENTO || recebeMes > LIMITE_MES) {
    return {
      titulo: "Sua renda pede uma conta feita sob medida.",
      texto: "Acima de R$ 50 mil por mês, a retirada de lucro pode ter 10% de imposto na fonte, e isso muda a comparação. Precisamos olhar o seu caso.",
    };
  }
  const { pf, pj, diferenca } = calcularAutonomo({
    profissao: texto(r, "profissao") as Profissao, clientes: texto(r, "clientes") as "pessoas" | "empresas", recebeMes, despesasMes,
  });
  const linhas = [
    { rotulo: "Autônomo: INSS", valor: reais(pf.inss) },
    { rotulo: "Autônomo: Imposto de Renda", valor: reais(pf.ir) },
    { rotulo: "Autônomo: CBS e IBS, novos em 2027", valor: reais(pf.cbs) },
    { rotulo: "Autônomo: total por mês", valor: reais(pf.total) },
    { rotulo: `Empresa: guia do Simples (Anexo ${pj.tabela})`, valor: reais(pj.das) },
    { rotulo: "Empresa: INSS e IR do pró-labore", valor: reais(pj.inss + pj.ir) },
    { rotulo: "Empresa: total por mês", valor: reais(pj.total) },
  ];
  const comoCalculamos = [
    `Na empresa, consideramos um sócio com pró-labore de ${reais(pj.proLabore)} e o resto retirado como lucro, com a contabilidade em dia.`,
    "Não entram a mensalidade do contador, a taxa de abertura nem o ISS fixo que algumas cidades cobram do autônomo.",
    "Consideramos que todas as suas despesas podem ser abatidas, que é o cenário mais favorável ao autônomo.",
    texto(r, "clientes") === "empresas"
      ? "Como seus clientes são empresas, a CBS e o IBS vão somados ao preço e voltam para elas como crédito."
      : "Para pessoas físicas, consideramos que seu preço não muda e a CBS sai de dentro dele.",
    "A Receita ainda não explicou como a CBS entra no carnê-leão. Aqui ela ficou fora da base do Imposto de Renda.",
    "O teto do INSS usado é o de 2026, porque o de 2027 só sai em janeiro.",
  ];
  if (diferenca < 300) {
    return {
      titulo: "Por enquanto, continuar como autônomo parece melhor.",
      numero: diferenca > 0
        ? { antes: "A empresa economizaria só cerca de ", valor: cerca(diferenca), depois: " por mês, antes do custo do contador." }
        : { antes: "Com empresa, você pagaria cerca de ", valor: cerca(diferenca), depois: " a mais por mês." },
      texto: "A economia de imposto não cobre os custos de manter uma empresa. Isso muda se sua renda crescer ou se clientes exigirem nota de empresa.",
      linhas, comoCalculamos,
    };
  }
  return {
    titulo: "Para você, vale estudar abrir uma empresa.",
    numero: { antes: "A diferença é de cerca de ", valor: cerca(diferenca), depois: " por mês a menos em impostos." },
    texto: "Desse valor, desconte a mensalidade da contabilidade. O que sobrar é a economia de verdade.",
    linhas,
    atencao: pj.inss < pf.inss
      ? "Contribuir menos para o INSS também pode diminuir sua aposentadoria e seus benefícios. Pese isso na decisão."
      : undefined,
    comoCalculamos,
  };
}

export const autonomo: Simulacao = {
  slug: "autonomo-ou-empresa",
  nome: "Autônomo ou empresa?",
  chamada: "Para quem atende como pessoa física. Em 2027 o autônomo também paga CBS, e a conta mudou.",
  titulo: "Continuar autônomo ou abrir empresa em 2027?",
  tituloPagina: "Autônomo ou empresa em 2027? Simule seus impostos | SOMELI",
  descricaoPagina: "Compare de graça INSS, Imposto de Renda e CBS do autônomo com os impostos de uma empresa no Simples em 2027.",
  totalAPartirDe: 1,
  perguntas: (r) => [
    {
      campo: "profissao", tipo: "opcoes", titulo: "Qual é a sua profissão?", resumo: "Profissão",
      opcoes: [
        ...(Object.keys(PROFISSOES) as Profissao[]).map((v) => ({ valor: v, rotulo: PROFISSOES[v].rotulo })),
        { valor: "outra", rotulo: "Outra" },
      ],
    },
    ...(r.profissao === "outra" ? [] : [
      {
        campo: "clientes", tipo: "opcoes", titulo: "Quem mais paga você?", resumo: "Clientes",
        opcoes: [{ valor: "pessoas", rotulo: "Pessoas físicas" }, { valor: "empresas", rotulo: "Empresas" }],
      },
      { campo: "recebeMes", tipo: "valor", titulo: "Quanto você recebe por mês?", ajuda: "Use a média, antes de descontar impostos e despesas.", resumo: "Recebe por mês" },
      {
        campo: "despesasMes", tipo: "valor", aceitaZero: true, titulo: "Quanto gasta por mês para trabalhar?",
        ajuda: "Aluguel da sala, materiais, sistemas, secretária. Não conte gastos pessoais.", resumo: "Despesas por mês",
        validar: (v, x) => (v > valor(x, "recebeMes") ? "As despesas ficaram maiores que o que você recebe. Confira a média mensal." : undefined),
      },
    ] satisfies Pergunta[]),
  ],
  resultado,
};
