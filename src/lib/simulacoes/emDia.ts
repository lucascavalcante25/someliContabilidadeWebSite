import type { Pergunta, Respostas, Simulacao, Tela } from "@/components/simulador/perguntas";

const SIM_NAO = [
  { valor: "sim", rotulo: "Sim" },
  { valor: "nao", rotulo: "Não" },
  { valor: "nao-sei", rotulo: "Não sei" },
];

/** Cada item: pergunta feita de um jeito em que "sim" é sempre a resposta boa. */
const ITENS = [
  {
    campo: "guias", titulo: "As guias de imposto estão todas pagas?", resumo: "Guias pagas", nome: "Impostos em aberto",
    texto: "A dívida cresce com multa e juros e pode tirar a empresa do Simples ou do MEI. Muitas podem ser parceladas.",
  },
  {
    campo: "declaracoes", titulo: "As declarações obrigatórias foram entregues?", resumo: "Declarações entregues", nome: "Declarações pendentes",
    ajudaMei: "No MEI, é a declaração anual (DASN), entregue até 31 de maio.",
    ajuda: "São os envios que a contabilidade faz para a Receita, todo mês e todo ano.",
    texto: "Entregar atrasado gera multa, e deixar de entregar pode tornar o CNPJ inapto.",
  },
  {
    campo: "faturamento", titulo: "O que você declara bate com o que entra na conta?", resumo: "Declarado bate com o recebido", nome: "Faturamento que não bate",
    ajuda: "Pense em Pix, cartão e maquininha.",
    texto: "A Receita compara o que foi declarado com os dados de bancos e maquininhas. Corrigir por conta própria costuma sair mais barato que esperar a cobrança.",
  },
  {
    campo: "equipe", titulo: "Quem trabalha para você está registrado?", resumo: "Equipe registrada", nome: "Equipe sem registro",
    texto: "Funcionário sem carteira gera multa e pode virar ação trabalhista, com FGTS e INSS atrasados.",
  },
  {
    campo: "alvara", titulo: "O alvará e as licenças estão válidos?", resumo: "Alvará e licenças válidos", nome: "Alvará e licenças",
    texto: "Sem licença, a prefeitura pode multar ou até fechar o local. Algumas atividades de baixo risco são dispensadas, e dá para conferir.",
  },
] as const;

export function pendencias(r: Respostas) {
  return {
    resolver: ITENS.filter((i) => r[i.campo] === "nao"),
    conferir: ITENS.filter((i) => r[i.campo] === "nao-sei"),
  };
}

function resultado(r: Respostas): Tela {
  const { resolver, conferir } = pendencias(r);
  const itens = [
    ...resolver.map((i) => ({ titulo: i.nome, texto: i.texto })),
    ...conferir.map((i) => ({ titulo: `${i.nome}: falta conferir`, texto: i.texto })),
  ];
  if (resolver.length > 0) {
    return {
      titulo: resolver.length === 1 ? "Sua empresa tem 1 ponto para resolver." : `Sua empresa tem ${resolver.length} pontos para resolver.`,
      texto: "Quase tudo tem solução, e quanto antes, mais barato. Veja o que merece atenção:",
      itens,
    };
  }
  if (conferir.length > 0) {
    return {
      titulo: conferir.length === 1 ? "Nada grave à vista, mas falta conferir 1 ponto." : `Nada grave à vista, mas falta conferir ${conferir.length} pontos.`,
      texto: "Pendência que ninguém viu continua crescendo. Uma consulta rápida tira a dúvida:",
      itens,
    };
  }
  return {
    titulo: "Pelas suas respostas, está tudo em ordem.",
    texto: "Ótimo sinal. Para ter certeza, dá para tirar a certidão negativa da empresa, que mostra se existe alguma dívida que você não conhece.",
  };
}

export const emDia: Simulacao = {
  slug: "empresa-em-dia",
  nome: "Sua empresa está em dia?",
  chamada: "Um check-up rápido de impostos, declarações, equipe e alvará.",
  titulo: "Sua empresa está em dia?",
  tituloPagina: "Sua empresa está em dia? Faça o check-up grátis | SOMELI",
  descricaoPagina: "Responda 6 perguntas e descubra se sua empresa tem pendências de impostos, declarações, funcionários ou alvará.",
  totalAPartirDe: 0,
  perguntas: (r): Pergunta[] => [
    {
      campo: "tipo", tipo: "opcoes", titulo: "Como é a sua empresa?", resumo: "Empresa",
      opcoes: [
        { valor: "mei", rotulo: "MEI" },
        { valor: "simples", rotulo: "Simples Nacional" },
        { valor: "presumido", rotulo: "Lucro Presumido ou Lucro Real" },
      ],
    },
    ...ITENS.map((i): Pergunta => ({
      campo: i.campo, tipo: "opcoes", titulo: i.titulo, resumo: i.resumo,
      ajuda: r.tipo === "mei" && "ajudaMei" in i ? i.ajudaMei : "ajuda" in i ? i.ajuda : undefined,
      opcoes: i.campo === "equipe" ? [...SIM_NAO, { valor: "sem-equipe", rotulo: "Não tenho equipe" }] : SIM_NAO,
    })),
  ],
  resultado,
};
