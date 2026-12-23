import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import WhatsAppIcon from "@/components/WhatsAppIcon";
import { whatsappComTexto } from "@/lib/contato";
import { enviarContato } from "@/lib/email";
import { registrar } from "@/lib/visitas";
import { resumoRespostas, type Respostas, type Simulacao, type Tela } from "./perguntas";

const Analise = ({ tela }: { tela: Tela }) => (
  <>
    {tela.numero && (
      <p className="text-lg text-foreground">
        {tela.numero.antes}
        <strong className="whitespace-nowrap">{tela.numero.valor}</strong>
        {tela.numero.depois}
      </p>
    )}
    <p className={tela.numero ? "text-muted-foreground" : "text-lg text-muted-foreground"}>{tela.texto}</p>
    {tela.itens && tela.itens.length > 0 && (
      <ul className="divide-y divide-border border-y border-border">
        {tela.itens.map((i) => (
          <li key={i.titulo} className="space-y-1 py-4">
            <p className="font-semibold text-foreground">{i.titulo}</p>
            <p className="text-sm text-muted-foreground">{i.texto}</p>
          </li>
        ))}
      </ul>
    )}
    {tela.linhas && (
      <dl className="divide-y divide-border border-y border-border text-sm">
        {tela.linhas.map((l) => (
          <div key={l.rotulo} className="flex items-baseline justify-between gap-4 py-3">
            <dt className="text-muted-foreground">{l.rotulo}</dt>
            <dd className="shrink-0 font-semibold tabular-nums text-foreground">{l.valor}</dd>
          </div>
        ))}
      </dl>
    )}
    {tela.atencao && <p className="font-medium text-foreground">{tela.atencao}</p>}
    {tela.comoCalculamos && (
      <details className="text-sm text-muted-foreground">
        <summary className="cursor-pointer font-medium text-foreground">Como fizemos a conta</summary>
        <ul className="mt-3 list-disc space-y-1.5 pl-5">
          {tela.comoCalculamos.map((item) => <li key={item}>{item}</li>)}
        </ul>
      </details>
    )}
  </>
);

const campo =
  "h-12 w-full rounded-lg border border-border bg-background px-4 text-base text-foreground transition-shadow focus:outline-none focus:ring-2 focus:ring-primary/50";

interface Props {
  simulacao: Simulacao;
  respostas: Respostas;
  onRefazer: () => void;
}

const ResultadoSimulador = ({ simulacao, respostas, onRefazer }: Props) => {
  const [form, setForm] = useState({ nome: "", email: "", telefone: "" });
  const [status, setStatus] = useState<"parado" | "enviando" | "enviado" | "erro">("parado");

  const tela = simulacao.resultado(respostas);
  const numero = tela.numero ? ` ${tela.numero.antes}${tela.numero.valor}${tela.numero.depois}` : "";
  const resumo = `${resumoRespostas(simulacao.perguntas(respostas), respostas)}\nResultado: ${tela.titulo}${numero}`;
  const linkWhatsApp = whatsappComTexto(`Olá! Fiz a simulação "${simulacao.nome}" no site e quero conversar.\n\n${resumo}`);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nome.trim()) return;
    setStatus("enviando");
    try {
      await enviarContato({
        nome: form.nome.trim(),
        email: form.email.trim(),
        mensagem: `Pedido pelo simulador "${simulacao.nome}"\nWhatsApp: ${form.telefone.trim() || "não informado"}\n\n${resumo}`,
      });
      setStatus("enviado");
      registrar("contato-email", simulacao.slug);
    } catch {
      setStatus("erro");
    }
  };

  return (
    <div className="space-y-6">
      <h2 tabIndex={-1} data-foco className="text-2xl font-bold text-foreground outline-none sm:text-3xl">
        {tela.titulo}
      </h2>
      <Analise tela={tela} />

      <div className="space-y-4 rounded-2xl bg-muted p-5 sm:p-6">
        <h3 className="text-lg font-bold text-foreground">
          {tela.linhas ? "Quer que um contador confira com seus números reais?" : "Fale com um contador da SOMELI"}
        </h3>
        <Button variant="whatsapp" size="lg" className="w-full" asChild>
          <a href={linkWhatsApp} target="_blank" rel="noopener noreferrer">
            <WhatsAppIcon className="!size-5" />
            Enviar pelo WhatsApp
          </a>
        </Button>

        {status === "enviado" ? (
          <p role="status" className="font-medium text-foreground">
            Recebemos seu pedido. Vamos responder no e-mail {form.email}.
          </p>
        ) : (
          <form onSubmit={enviar} className="space-y-3">
            <p className="text-sm text-muted-foreground">Se preferir, deixe seu contato e a gente chama você.</p>
            <label className="block space-y-1.5 text-sm font-medium text-foreground">
              <span>Nome</span>
              <input required maxLength={100} autoComplete="name" className={campo} value={form.nome}
                onChange={(e) => setForm({ ...form, nome: e.target.value })} />
            </label>
            <label className="block space-y-1.5 text-sm font-medium text-foreground">
              <span>E-mail</span>
              <input required type="email" maxLength={255} autoComplete="email" className={campo} value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </label>
            <label className="block space-y-1.5 text-sm font-medium text-foreground">
              <span>WhatsApp (opcional)</span>
              <input type="tel" maxLength={20} autoComplete="tel" className={campo} value={form.telefone}
                onChange={(e) => setForm({ ...form, telefone: e.target.value })} />
            </label>
            <Button type="submit" variant="secondary" size="lg" className="w-full" disabled={status === "enviando"}>
              {status === "enviando" ? "Enviando..." : "Quero que me chamem"}
            </Button>
            {status === "erro" && (
              <p role="alert" className="text-sm text-destructive">
                Não conseguimos enviar por aqui. Use o botão do WhatsApp acima, suas respostas já vão junto.
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              Ao enviar, você autoriza a SOMELI a falar com você sobre este pedido. O site não guarda suas respostas.
            </p>
          </form>
        )}
      </div>

      {tela.linhas && (
        <p className="text-sm text-muted-foreground">
          Esta simulação é uma estimativa e não substitui a análise de um contador. Não tome a decisão só com base nela.
        </p>
      )}
      <div className="flex flex-wrap gap-x-2">
        <Button variant="ghost" onClick={onRefazer} className="-ml-4">
          <RotateCcw aria-hidden="true" />
          Refazer a simulação
        </Button>
        <Button variant="ghost" className="max-sm:-ml-4" asChild>
          <a href="/simulador/">Ver outras simulações</a>
        </Button>
      </div>
    </div>
  );
};

export default ResultadoSimulador;
