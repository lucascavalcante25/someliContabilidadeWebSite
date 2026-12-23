import { cerca, reais, texto, valor, type Pergunta, type Simulacao, type Tela } from "@/components/simulador/perguntas";
import { LIMITE_MES, aliquotaEfetiva } from "@/lib/simulacaoSimples";
import { atingeFatorR, descontosProLabore, folhaDoFatorR } from "@/lib/tributos2027";

/**
 * Fator R: folha dos 12 meses dividida pelo faturamento. Com 28% ou mais, Anexo III; abaixo, Anexo V
 * (LC 123/2006, art. 18, § 24; Resolução CGSN 140/2018, art. 26, com a janela da Resolução CGSN 190/2026).
 */
export interface EntradaFatorR {
  faturamentoMes: number;
  /** Salários da equipe com FGTS, sem o pró-labore. */
  folhaMes: number;
  /** Tratado como de um sócio só. */
  proLaboreMes: number;
}

export function calcularFatorR({ faturamentoMes, folhaMes, proLaboreMes }: EntradaFatorR) {
  const receita12 = faturamentoMes * 12;
  const dasIII = faturamentoMes * aliquotaEfetiva("III", receita12).efetiva;
  const dasV = faturamentoMes * aliquotaEfetiva("V", receita12).efetiva;
  const fator = (folhaMes + proLaboreMes) / faturamentoMes;
  if (atingeFatorR(folhaMes + proLaboreMes, faturamentoMes)) return { situacao: "ja" as const, fator, dasIII, dasV };

  const proLaboreNovo = folhaDoFatorR(faturamentoMes) - folhaMes;
  const hoje = descontosProLabore(proLaboreMes);
  const novo = descontosProLabore(proLaboreNovo);
  const custoExtra = novo.inss + novo.ir - hoje.inss - hoje.ir;
  const economia = dasV - dasIII - custoExtra;
  return { situacao: economia > 0 ? ("vale" as const) : ("nao-vale" as const), fator, dasIII, dasV, proLaboreNovo, custoExtra, economia };
}

const COMO = [
  "Seu DAS foi calculado pelos Anexos III e V do Simples de 2027, com o faturamento médio que você informou.",
  "Tratamos o pró-labore como de um sócio só, sem dependentes nem outra renda. Com mais sócios, o INSS e o IR mudam.",
  "O teto do INSS usado é o de 2026, porque o de 2027 só sai em janeiro.",
];

function resultado(r: Record<string, string | number>): Tela {
  if (texto(r, "atividade") === "fixo") {
    return {
      titulo: "Sua atividade não depende do Fator R.",
      texto: "Advocacia, contabilidade, comércio e outros serviços têm uma tabela fixa no Simples. Ainda assim, vale conferir se o anexo e a atividade cadastrada estão certos.",
    };
  }
  if (valor(r, "faturamentoMes") > LIMITE_MES) {
    return {
      titulo: "Seu faturamento já passa do limite desta simulação.",
      texto: "Acima de R$ 3,6 milhões por ano, parte dos impostos já sai do DAS e a conta muda. Precisamos olhar o seu caso.",
    };
  }
  const c = calcularFatorR({
    faturamentoMes: valor(r, "faturamentoMes"), folhaMes: valor(r, "folhaMes"), proLaboreMes: valor(r, "proLaboreMes"),
  });
  const fator = `${(Math.floor(c.fator * 1000) / 10).toLocaleString("pt-BR")}%`;
  if (c.situacao === "ja") {
    return {
      titulo: "Você já tem direito à tabela mais barata.",
      numero: { antes: "Sua guia deve ficar em torno de ", valor: reais(c.dasIII), depois: " por mês." },
      texto: "Sua folha passa de 28% do faturamento, então vale o Anexo III. Se a guia que você paga for bem maior que essa, a folha pode não estar sendo informada direito.",
      linhas: [
        { rotulo: "Sua folha em relação ao faturamento", valor: fator },
        { rotulo: "DAS estimado no Anexo III", valor: reais(c.dasIII) },
        { rotulo: "DAS se a folha caísse abaixo de 28% (Anexo V)", valor: reais(c.dasV) },
      ],
      atencao: "A conta é refeita todo mês. Se o faturamento subir e a folha não, você pode cair no Anexo V.",
      comoCalculamos: COMO,
    };
  }
  const linhas = [
    { rotulo: "Sua folha em relação ao faturamento", valor: fator },
    { rotulo: "DAS estimado hoje (Anexo V)", valor: reais(c.dasV) },
    { rotulo: "DAS com a folha em 28% (Anexo III)", valor: reais(c.dasIII) },
    { rotulo: "Pró-labore necessário por mês", valor: reais(c.proLaboreNovo) },
    { rotulo: "INSS e IR a mais do sócio", valor: reais(c.custoExtra) },
  ];
  if (c.situacao === "vale") {
    return {
      titulo: "Você pode estar pagando Simples a mais.",
      numero: { antes: "Ajustando o pró-labore, a economia seria de cerca de ", valor: cerca(c.economia), depois: " por mês." },
      texto: "Com a folha em 28% do faturamento, sua empresa sai do Anexo V e vai para o Anexo III. A economia já desconta o INSS e o Imposto de Renda que o sócio pagaria a mais.",
      linhas,
      atencao: "O efeito não é imediato: a conta usa 12 meses de folha e, em 2027, deixa de fora o mês anterior ao da guia.",
      comoCalculamos: COMO,
    };
  }
  return {
    titulo: "No seu caso, só aumentar o pró-labore não compensa.",
    numero: { antes: "O INSS e o IR do sócio passariam a economia em cerca de ", valor: cerca(c.economia), depois: " por mês." },
    texto: "O DAS cairia, mas o que o sócio pagaria a mais é maior. Dividir o pró-labore entre sócios ou contar a folha da equipe pode mudar esse resultado.",
    linhas,
    comoCalculamos: COMO,
  };
}

export const fatorR: Simulacao = {
  slug: "fator-r",
  nome: "Você paga Simples a mais?",
  chamada: "Para clínicas, engenharia, tecnologia e consultoria. Veja se o pró-labore pode baixar sua guia.",
  titulo: "Sua empresa paga Simples a mais?",
  tituloPagina: "Fator R 2027: sua empresa paga Simples a mais? | SOMELI",
  descricaoPagina: "Veja de graça se ajustar o pró-labore leva sua empresa do Anexo V para o Anexo III do Simples, já descontando INSS e IR.",
  totalAPartirDe: 1,
  perguntas: (r) => [
    {
      campo: "atividade", tipo: "opcoes", titulo: "O que sua empresa faz?", ajuda: "Escolha a atividade que mais fatura.", resumo: "Atividade",
      opcoes: [
        { valor: "saude", rotulo: "Saúde (medicina, odontologia, psicologia, fisioterapia)" },
        { valor: "engenharia", rotulo: "Engenharia ou arquitetura" },
        { valor: "tecnologia", rotulo: "Tecnologia ou desenvolvimento de sistemas" },
        { valor: "consultoria", rotulo: "Consultoria, publicidade ou representação comercial" },
        { valor: "fixo", rotulo: "Advocacia, contabilidade, comércio ou outros" },
      ],
    },
    ...(r.atividade === "fixo" ? [] : [
      { campo: "faturamentoMes", tipo: "valor", titulo: "Quanto a empresa fatura por mês?", ajuda: "Use a média dos últimos 12 meses.", resumo: "Faturamento por mês" },
      { campo: "folhaMes", tipo: "valor", aceitaZero: true, titulo: "Quanto gasta por mês com funcionários?", ajuda: "Some salários, 13º e FGTS. Não inclua a retirada dos sócios. Se não tem equipe, coloque 0.", resumo: "Folha da equipe por mês" },
      {
        campo: "proLaboreMes", tipo: "valor", aceitaZero: true, titulo: "Qual é o pró-labore por mês?",
        ajuda: "É a retirada registrada como salário do sócio, com INSS. Distribuição de lucro não conta.", resumo: "Pró-labore por mês",
        validar: (v, x) => (v + valor(x, "folhaMes") > valor(x, "faturamentoMes") * 2 ? "Folha e pró-labore ficaram altos demais para o faturamento. Confira os valores por mês." : undefined),
      },
    ] satisfies Pergunta[]),
  ],
  resultado,
};
