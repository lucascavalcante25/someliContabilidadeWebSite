export type Respostas = Record<string, string | number>;

interface PerguntaBase {
  campo: string;
  titulo: string;
  ajuda?: string;
  /** Rótulo curto usado no resumo enviado para o escritório. */
  resumo: string;
}

export type PerguntaOpcoes = PerguntaBase & { tipo: "opcoes"; opcoes: { valor: string | number; rotulo: string }[] };
export type PerguntaValor = PerguntaBase & {
  tipo: "valor";
  aceitaZero?: boolean;
  /** Devolve a mensagem de erro quando o valor não faz sentido com as respostas anteriores. */
  validar?: (valor: number, respostas: Respostas) => string | undefined;
};
export type Pergunta = PerguntaOpcoes | PerguntaValor;

/** O que aparece na tela de resultado. */
export interface Tela {
  titulo: string;
  /** Frase com o número principal: antes + valor em destaque + depois. */
  numero?: { antes: string; valor: string; depois: string };
  texto: string;
  linhas?: { rotulo: string; valor: string }[];
  /** Próximo passo ou prazo que a pessoa precisa saber. */
  atencao?: string;
  /** Lista de pendências (diagnóstico). */
  itens?: { titulo: string; texto: string }[];
  comoCalculamos?: string[];
}

export interface Simulacao {
  slug: string;
  nome: string;
  chamada: string;
  titulo: string;
  tituloPagina: string;
  descricaoPagina: string;
  /** Total de perguntas só aparece quando já não muda mais. */
  totalAPartirDe: number;
  perguntas: (r: Respostas) => Pergunta[];
  resultado: (r: Respostas) => Tela;
}

export const reais = (valor: number, casas = 0) =>
  valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: casas, maximumFractionDigits: casas });

/** Estimativa: arredonda na dezena para não prometer uma precisão que não existe. */
export const cerca = (valor: number) => reais(Math.round(Math.abs(valor) / 10) * 10);

export const texto = (r: Respostas, campo: string) => String(r[campo] ?? "");
export const valor = (r: Respostas, campo: string) => Number(r[campo] ?? 0);

export function resumoRespostas(perguntas: Pergunta[], r: Respostas): string {
  return perguntas
    .filter((p) => r[p.campo] !== undefined)
    .map((p) => {
      const v = r[p.campo];
      return `${p.resumo}: ${p.tipo === "opcoes" ? p.opcoes.find((o) => o.valor === v)?.rotulo : reais(Number(v))}`;
    })
    .join("\n");
}
