import { cerca, reais, valor, type Pergunta, type Respostas, type Simulacao, type Tela } from "@/components/simulador/perguntas";
import { ATIVIDADES, JANELA_OPCAO, simular, usaFolha, type Atividade, type MotivoConversa, type Situacao } from "@/lib/simulacaoSimples";

const CONVERSA: Record<MotivoConversa, Tela> = {
  mei: {
    titulo: "O MEI não precisa fazer essa escolha.",
    texto: "Essa opção é só para micro e pequenas empresas do Simples. Se você está perto do limite do MEI, faça também a simulação do MEI.",
  },
  "presumido-real": {
    titulo: "No Lucro Presumido ou Real, CBS e IBS já são pagos por fora.",
    texto: "Para você, a pergunta é outra: como ficam seus preços, seus créditos e se o regime atual ainda é o melhor.",
  },
  abrindo: {
    titulo: "Boa hora para escolher certo desde o começo.",
    texto: "A atividade, os clientes e as compras previstas definem o melhor regime. A gente monta essa conta com você antes de abrir.",
  },
  "regra-propria": {
    titulo: "Sua atividade pode ter regra própria na reforma.",
    texto: "Alguns setores têm alíquota ou crédito diferentes. Um número automático aqui poderia enganar, então preferimos olhar o seu caso.",
  },
  sublimite: {
    titulo: "Seu faturamento já passa do limite desta simulação.",
    texto: "Acima de R$ 3,6 milhões por ano, parte dos impostos já sai do DAS e a conta muda. Precisamos olhar o seu caso.",
  },
};

const CONCLUSAO = {
  dentro: {
    titulo: "Para sua empresa, tende a compensar ficar com tudo no DAS.",
    texto: "Quem compra de você não aproveita o crédito do imposto, ou aproveita pouco. Pagando por fora, a maior parte do imposto novo sairia do seu bolso.",
  },
  fora: {
    titulo: "Para sua empresa, vale estudar pagar CBS e IBS por fora.",
    texto: "Seus clientes aproveitam o imposto como crédito, e suas compras também geram crédito para você. Isso pode virar margem ou preço melhor.",
  },
  empate: {
    titulo: "Na sua empresa, as duas opções ficam muito parecidas.",
    texto: "A diferença é pequena demais para decidir só pela conta. Pesam mais os seus contratos, preços e fornecedores.",
  },
} as const;

function resultado(r: Respostas): Tela {
  const s = simular({
    situacao: r.situacao as Situacao,
    atividade: (r.atividade ?? "outra") as Atividade,
    faturamentoMes: valor(r, "faturamentoMes"),
    folhaMes: valor(r, "folhaMes"),
    vendasEmpresas: valor(r, "vendasEmpresas"),
    comprasMes: valor(r, "comprasMes"),
  });
  if (s.tipo === "conversa") return CONVERSA[s.motivo];
  return {
    ...CONCLUSAO[s.conclusao],
    numero: { antes: "Pagando por fora, sobraria cerca de ", valor: `${cerca(s.diferencaMes)} a ${s.diferencaMes >= 0 ? "mais" : "menos"}`, depois: " por mês." },
    linhas: [
      { rotulo: "Seu DAS estimado por mês, com tudo dentro", valor: reais(s.dasMes) },
      { rotulo: "Crédito do cliente empresa a cada R$ 1.000, com tudo no DAS", valor: reais(s.creditoPorMilDentro, 2) },
      { rotulo: "O mesmo crédito, pagando por fora", valor: reais(s.creditoPorMilFora, 2) },
    ],
    atencao: `Dá para mudar a escolha ${JANELA_OPCAO}.`,
    comoCalculamos: [
      "Usamos as regras de 2027: CBS de 10,4% e IBS de 0,1%, com redução para saúde e profissões regulamentadas.",
      `Seu DAS foi calculado pelo Anexo ${s.anexo} do Simples, com o faturamento médio que você informou.`,
      "O preço para o consumidor final fica igual. Para empresas, o imposto vai somado ao preço e volta como crédito.",
      "Suas compras entram com a alíquota cheia. Produtos com alíquota reduzida mudam o resultado.",
    ],
  };
}

const PERGUNTAS: Pergunta[] = [
  {
    campo: "situacao", tipo: "opcoes", titulo: "Como está sua empresa hoje?", resumo: "Situação",
    opcoes: [
      { valor: "simples", rotulo: "Simples Nacional" },
      { valor: "mei", rotulo: "MEI" },
      { valor: "presumido-real", rotulo: "Lucro Presumido ou Lucro Real" },
      { valor: "abrindo", rotulo: "Ainda vou abrir a empresa" },
    ],
  },
  {
    campo: "atividade", tipo: "opcoes", titulo: "O que sua empresa faz?", ajuda: "Escolha a atividade que mais fatura.", resumo: "Atividade",
    opcoes: (Object.keys(ATIVIDADES) as Atividade[]).map((v) => ({ valor: v, rotulo: ATIVIDADES[v].rotulo })),
  },
  { campo: "faturamentoMes", tipo: "valor", titulo: "Quanto a empresa fatura por mês?", ajuda: "Use a média dos últimos 12 meses.", resumo: "Faturamento por mês" },
  {
    campo: "folhaMes", tipo: "valor", aceitaZero: true, titulo: "Quanto gasta por mês com folha e pró-labore?",
    ajuda: "Some salários, FGTS e a retirada registrada dos sócios. Isso define a tabela do Simples na sua atividade.", resumo: "Folha e pró-labore por mês",
  },
  {
    campo: "vendasEmpresas", tipo: "opcoes", titulo: "Quanto das suas vendas vai para empresas do Lucro Presumido ou Real?",
    ajuda: "São as que aproveitam crédito do imposto, em geral empresas maiores. Consumidor, MEI e Simples não contam.", resumo: "Vendas para empresas do Presumido ou Real",
    opcoes: [
      { valor: 0.05, rotulo: "Quase nada" },
      { valor: 0.25, rotulo: "Cerca de um quarto" },
      { valor: 0.5, rotulo: "Metade" },
      { valor: 0.75, rotulo: "A maior parte" },
      { valor: 0.95, rotulo: "Quase tudo" },
    ],
  },
  {
    campo: "comprasMes", tipo: "valor", aceitaZero: true, titulo: "Quanto compra por mês com nota fiscal?",
    ajuda: "Mercadorias, insumos, energia, sistemas, aluguel pago a empresa. Não conte salários nem compras de fornecedor do Simples.", resumo: "Compras com nota por mês",
    validar: (v, r) => (v > valor(r, "faturamentoMes") ? "As compras ficaram maiores que o faturamento. Confira a média mensal." : undefined),
  },
];

export const cbsIbs: Simulacao = {
  slug: "cbs-ibs",
  nome: "CBS e IBS: no DAS ou por fora?",
  chamada: "Para empresas do Simples. Veja qual forma de pagar os impostos novos deixa mais dinheiro com você.",
  titulo: "Simples Nacional em 2027: CBS e IBS dentro do DAS ou por fora?",
  tituloPagina: "Simples Nacional 2027: CBS e IBS no DAS ou por fora? | SOMELI",
  descricaoPagina: "Responda até 6 perguntas e veja, de graça, se compensa pagar CBS e IBS dentro do Simples Nacional ou por fora em 2027.",
  totalAPartirDe: 2,
  perguntas: (r) => {
    if (r.situacao && r.situacao !== "simples") return PERGUNTAS.slice(0, 1);
    if (r.atividade === "outra") return PERGUNTAS.slice(0, 2);
    return PERGUNTAS.filter((p) => p.campo !== "folhaMes" || !r.atividade || usaFolha(r.atividade as Atividade));
  },
  resultado,
};
