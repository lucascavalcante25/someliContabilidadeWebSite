import { reais, texto, valor, type Pergunta, type Simulacao, type Tela } from "@/components/simulador/perguntas";
import { aliquotaEfetiva } from "@/lib/simulacaoSimples";
import { MEI, SALARIO_MINIMO } from "@/lib/tributos2027";

/** Limites da LC 238/2026 e transição da Resolução CGSN 198/2026 (orientação da Receita de 18/12/2026). */
export type Ramo = "comercio" | "servicos" | "ambos";

export const guiaMei = (ramo: Ramo) =>
  SALARIO_MINIMO * 0.05 + MEI.cbsIbs + (ramo !== "servicos" ? MEI.icms : 0) + (ramo !== "comercio" ? MEI.iss : 0);

export function situacaoEm2027(faturamentoMes: number) {
  const ano = faturamentoMes * 12;
  if (ano > Math.round(MEI.limiteAno * MEI.tolerancia)) return "passa-muito";
  if (ano > MEI.limiteAno) return "passa";
  return ano > MEI.limiteAno * 0.85 ? "perto" : "dentro";
}

export function transicaoDe2026(faturamento2026: number) {
  if (faturamento2026 <= MEI.limite2026) return "normal";
  if (faturamento2026 <= Math.round(MEI.limite2026 * MEI.tolerancia)) return "automatico";
  return faturamento2026 <= MEI.limiteAno ? "pedir" : "fora";
}

const TRANSICAO = {
  normal: undefined,
  automatico: "Você passou de R$ 81 mil em 2026, em até 20%. Se comunicou o excesso, a Receita recoloca você no MEI em 1º de janeiro, sem novo pedido. Ainda há imposto a pagar sobre o que passou.",
  pedir: "Você passou de R$ 97.200 em 2026. Pode voltar ao MEI em 2027, mas precisa ter comunicado o excesso e pedir de 4 a 29 de janeiro de 2027. Os impostos de 2026 são recalculados como microempresa.",
} as const;

function resultado(r: Record<string, string | number>): Tela {
  const ramo = texto(r, "ramo") as Ramo;
  const mes = valor(r, "faturamentoMes");
  const transicao = r.faturamento2026 === undefined ? "normal" : transicaoDe2026(valor(r, "faturamento2026"));
  const situacao = situacaoEm2027(mes);
  const empregadosDemais = valor(r, "empregados") > MEI.maxEmpregados;

  const linhas = [
    { rotulo: "Seu faturamento previsto em 12 meses", valor: reais(mes * 12) },
    { rotulo: "Limite do MEI em 2027", valor: reais(MEI.limiteAno) },
    { rotulo: "Guia do MEI por mês, prevista", valor: reais(guiaMei(ramo), 2) },
  ];
  if (mes * 12 <= 3_600_000) {
    linhas.push({
      rotulo: "Guia do Simples por mês, se virar microempresa",
      valor: reais(mes * aliquotaEfetiva(ramo === "comercio" ? "I" : "III", mes * 12).efetiva),
    });
  }
  const atencao = r.situacao === "abriu-2026"
    ? "Quem abriu durante 2026 tem limite de R$ 6.750 por mês de atividade naquele ano. Se passou disso, fale com a gente antes de 29 de janeiro."
    : transicao === "fora" ? undefined : TRANSICAO[transicao];
  const comoCalculamos = [
    "O limite de R$ 110 mil vale para 2027. Quem abre no meio do ano tem R$ 9.166,67 por mês de atividade.",
    `A guia do MEI considera o salário mínimo previsto de ${reais(SALARIO_MINIMO)}, que ainda depende de decreto.`,
    ramo === "comercio"
      ? "A guia de microempresa usa o Anexo I do Simples, sem o INSS do pró-labore nem o contador."
      : "A guia de microempresa usa o Anexo III do Simples. Alguns serviços caem em outra tabela. Não inclui o INSS do pró-labore nem o contador.",
    "Esta conta não vale para MEI caminhoneiro, que tem limite próprio.",
  ];

  if (transicao === "fora") {
    return {
      titulo: "Em 2027, sua empresa precisa seguir como microempresa.",
      texto: "Quem faturou mais de R$ 110 mil em 2026 não pode optar pelo MEI em janeiro. Os impostos de 2026 também são recalculados como microempresa, e quanto antes acertar, menor a multa.",
      linhas, comoCalculamos,
    };
  }
  if (empregadosDemais) {
    return {
      titulo: "Com 3 ou mais funcionários, não dá para ser MEI.",
      texto: "Em 2027 o MEI passa a aceitar até 2 empregados. Acima disso, a empresa precisa ser microempresa.",
      linhas, atencao, comoCalculamos,
    };
  }
  const TELAS = {
    dentro: {
      titulo: "Você pode continuar no MEI em 2027.",
      numero: { antes: "Ainda dá para faturar cerca de ", valor: reais(Math.floor((MEI.limiteMes - mes) / 10) * 10), depois: " a mais por mês sem passar do limite." },
      texto: "Seu faturamento cabe no novo limite com folga. Guarde o total de cada mês para não ser pego de surpresa.",
    },
    perto: {
      titulo: "Você cabe no MEI, mas está perto do limite.",
      numero: { antes: "A folga é de só ", valor: reais(Math.floor(MEI.limiteMes - mes)), depois: " por mês." },
      texto: "Um mês melhor já pode estourar o ano. É a hora de planejar a mudança para microempresa sem correria.",
    },
    passa: {
      titulo: "Nesse ritmo, você passa do limite do MEI em 2027.",
      texto: "Passando em até 20%, você segue no MEI até dezembro, paga imposto sobre o que excedeu e sai em janeiro. Em 2028 o limite sobe para R$ 140 mil, então talvez dê para voltar.",
    },
    "passa-muito": {
      titulo: "Seu faturamento já é de microempresa.",
      texto: "Passando do limite em mais de 20%, os impostos são cobrados como microempresa desde janeiro, com multa e juros. O melhor é mudar antes que isso aconteça.",
    },
  } as const;
  return { ...TELAS[situacao], linhas, atencao, comoCalculamos };
}

const SITUACAO: Pergunta = {
  campo: "situacao", tipo: "opcoes", titulo: "Você já é MEI?", resumo: "Situação",
  opcoes: [
    { valor: "ano-todo", rotulo: "Sim, fui MEI em 2026 inteiro" },
    { valor: "abriu-2026", rotulo: "Sim, abri durante 2026" },
    { valor: "vai-abrir", rotulo: "Ainda vou abrir" },
  ],
};

export const mei: Simulacao = {
  slug: "limite-mei",
  nome: "Ainda dá para ser MEI?",
  chamada: "O limite sobe para R$ 110 mil em 2027. Veja se você cabe e o que fazer se passou em 2026.",
  titulo: "Você ainda cabe no MEI em 2027?",
  tituloPagina: "Limite do MEI 2027: R$ 110 mil. Você ainda cabe? | SOMELI",
  descricaoPagina: "Simule de graça se seu faturamento cabe no novo limite do MEI de 2027 e quanto pagaria como microempresa.",
  totalAPartirDe: 1,
  perguntas: (r) => [
    SITUACAO,
    {
      campo: "ramo", tipo: "opcoes", titulo: "O que você faz?", resumo: "Ramo",
      opcoes: [
        { valor: "comercio", rotulo: "Vendo ou fabrico produtos" },
        { valor: "servicos", rotulo: "Presto serviços" },
        { valor: "ambos", rotulo: "As duas coisas" },
      ],
    },
    ...(r.situacao === "ano-todo"
      ? [{ campo: "faturamento2026", tipo: "valor", aceitaZero: true, titulo: "Quanto você faturou em 2026?", ajuda: "O total do ano, somando tudo o que entrou de vendas e serviços.", resumo: "Faturamento em 2026" } satisfies Pergunta]
      : []),
    { campo: "faturamentoMes", tipo: "valor", titulo: "Quanto espera faturar por mês em 2027?", ajuda: "Use a média. É o total das vendas, antes de tirar os gastos.", resumo: "Previsão por mês em 2027" },
    {
      campo: "empregados", tipo: "opcoes", titulo: "Quantos funcionários terá?", resumo: "Funcionários",
      opcoes: [{ valor: 0, rotulo: "Nenhum" }, { valor: 1, rotulo: "1" }, { valor: 2, rotulo: "2" }, { valor: 3, rotulo: "3 ou mais" }],
    },
  ],
  resultado,
};
