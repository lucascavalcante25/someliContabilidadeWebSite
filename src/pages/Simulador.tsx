import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import CabecalhoSimulador from "@/components/simulador/CabecalhoSimulador";
import ResultadoSimulador from "@/components/simulador/ResultadoSimulador";
import type { PerguntaValor as TipoPerguntaValor, Respostas, Simulacao } from "@/components/simulador/perguntas";
import { SIMULACOES } from "@/lib/simulacoes";
import { registrar } from "@/lib/visitas";
import NotFound from "./NotFound";

const VALOR_MAXIMO = 99_999_999;

/** Campo em reais inteiros: aceita só dígitos e mostra o separador de milhar. */
const PerguntaValor = ({ pergunta, inicial, respostas, onResponder }: {
  pergunta: TipoPerguntaValor;
  inicial?: number;
  respostas: Respostas;
  onResponder: (valor: number) => void;
}) => {
  const [digitos, setDigitos] = useState(inicial === undefined ? "" : String(inicial));
  const [erro, setErro] = useState("");

  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    if (digitos === "") return setErro(pergunta.aceitaZero ? "Digite um valor. Se não tiver, coloque 0." : "Digite um valor.");
    const valor = Number(digitos);
    if (valor === 0 && !pergunta.aceitaZero) return setErro("O valor precisa ser maior que zero.");
    const problema = pergunta.validar?.(valor, respostas);
    if (problema) return setErro(problema);
    onResponder(valor);
  };

  return (
    <form onSubmit={enviar} noValidate className="space-y-4">
      <div className="flex h-14 items-center rounded-lg border border-border bg-background px-4 focus-within:ring-2 focus-within:ring-primary/50">
        <span aria-hidden="true" className="text-lg text-muted-foreground">R$</span>
        <input
          inputMode="numeric"
          autoComplete="off"
          aria-labelledby="pergunta"
          aria-invalid={!!erro}
          aria-describedby={erro ? "erro-valor" : undefined}
          className="h-full w-full min-w-0 bg-transparent px-3 text-xl font-semibold tabular-nums text-foreground outline-none"
          value={digitos === "" ? "" : Number(digitos).toLocaleString("pt-BR")}
          onChange={(e) => {
            // Quem cola ou digita centavos ("50.000,00") não pode virar 5 milhões.
            const limpo = e.target.value.split(",")[0].replace(/\D/g, "");
            if (Number(limpo) <= VALOR_MAXIMO) setDigitos(limpo);
            setErro("");
          }}
        />
      </div>
      {erro && <p id="erro-valor" role="alert" className="text-sm text-destructive">{erro}</p>}
      <Button type="submit" size="lg" className="w-full sm:w-auto">
        Continuar
        <ArrowRight aria-hidden="true" />
      </Button>
    </form>
  );
};

/** Uma pergunta por vez e, no fim, o resultado. */
const Passos = ({ simulacao }: { simulacao: Simulacao }) => {
  const [respostas, setRespostas] = useState<Respostas>({});
  const [passo, setPasso] = useState(0);
  const painel = useRef<HTMLDivElement>(null);
  const primeiraVez = useRef(true);

  const perguntas = simulacao.perguntas(respostas);
  const pergunta = perguntas[passo];

  // A cada passo, leva o foco para o novo título (leitor de tela) e volta ao topo no celular.
  useEffect(() => {
    if (primeiraVez.current) {
      primeiraVez.current = false;
      return;
    }
    painel.current?.querySelector<HTMLElement>("[data-foco]")?.focus({ preventScroll: true });
    window.scrollTo?.({ top: 0 });
  }, [passo]);

  const responder = (valor: string | number) => {
    const novas = { ...respostas, [pergunta.campo]: valor };
    if (passo === 0) registrar("simulacao-iniciada", simulacao.slug);
    if (!simulacao.perguntas(novas)[passo + 1]) registrar("simulacao-concluida", simulacao.slug);
    setRespostas(novas);
    setPasso(passo + 1);
  };

  const refazer = () => {
    setRespostas({});
    setPasso(0);
  };

  return (
    <div className="min-h-[100svh] bg-background">
      <CabecalhoSimulador titulo={simulacao.titulo}>
        {pergunta && "Responda algumas perguntas e veja o resultado na hora. É grátis e não pede cadastro."}
      </CabecalhoSimulador>

      <main className="mx-auto -mt-16 max-w-2xl px-4 pb-16 sm:px-6">
        <div ref={painel} className="rounded-2xl border border-border bg-card p-5 sm:p-8">
          {pergunta ? (
            <div className="space-y-6">
              <div className="flex h-10 items-center justify-between gap-4">
                <p className="text-sm font-medium text-muted-foreground">
                  Pergunta {passo + 1}
                  {passo >= simulacao.totalAPartirDe && ` de ${perguntas.length}`}
                </p>
                {passo > 0 && (
                  <Button variant="ghost" onClick={() => setPasso(passo - 1)} className="-mr-4">
                    <ArrowLeft aria-hidden="true" />
                    Voltar
                  </Button>
                )}
              </div>
              <div className="space-y-2">
                <h2 id="pergunta" tabIndex={-1} data-foco className="text-xl font-bold text-foreground outline-none sm:text-2xl">
                  {pergunta.titulo}
                </h2>
                {pergunta.ajuda && <p className="text-muted-foreground">{pergunta.ajuda}</p>}
              </div>
              {pergunta.tipo === "opcoes" ? (
                <div role="group" aria-labelledby="pergunta" className="grid gap-3">
                  {pergunta.opcoes.map((opcao) => {
                    const marcada = respostas[pergunta.campo] === opcao.valor;
                    return (
                      <button
                        key={opcao.valor}
                        type="button"
                        aria-pressed={marcada}
                        onClick={() => responder(opcao.valor)}
                        className={`min-h-12 rounded-lg border px-4 py-3 text-left font-medium text-foreground transition-colors hover:border-primary hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                          marcada ? "border-primary bg-primary/10" : "border-border"
                        }`}
                      >
                        {opcao.rotulo}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <PerguntaValor
                  key={pergunta.campo}
                  pergunta={pergunta}
                  inicial={respostas[pergunta.campo] as number | undefined}
                  respostas={respostas}
                  onResponder={responder}
                />
              )}
            </div>
          ) : (
            <ResultadoSimulador simulacao={simulacao} respostas={respostas} onRefazer={refazer} />
          )}
        </div>
      </main>
    </div>
  );
};

const Simulador = () => {
  const { slug } = useParams();
  const simulacao = SIMULACOES.find((s) => s.slug === slug);
  return simulacao ? <Passos key={slug} simulacao={simulacao} /> : <NotFound />;
};

export default Simulador;
