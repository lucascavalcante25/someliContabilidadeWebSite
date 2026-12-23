import { ArrowRight } from "lucide-react";
import CabecalhoSimulador from "@/components/simulador/CabecalhoSimulador";
import WhatsAppFloat from "@/components/WhatsAppFloat";
import { SIMULACOES } from "@/lib/simulacoes";

/** Lista das simulações grátis. */
const Simuladores = () => (
  <div className="min-h-[100svh] bg-background">
    <CabecalhoSimulador titulo="Simulações grátis para sua empresa">
      Respostas rápidas, com as regras de 2027. Não pede cadastro.
    </CabecalhoSimulador>
    <main className="mx-auto -mt-16 max-w-2xl px-4 pb-28 sm:px-6">
      <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
        {SIMULACOES.map((s) => (
          <li key={s.slug}>
            <a
              href={`/simulador/${s.slug}/`}
              className="flex items-center justify-between gap-4 p-5 transition-colors hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary sm:p-6"
            >
              <span>
                <span className="block font-display text-lg font-bold text-foreground">{s.nome}</span>
                <span className="mt-1 block text-sm text-muted-foreground">{s.chamada}</span>
              </span>
              <ArrowRight className="shrink-0 text-primary" size={20} aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
    </main>
    <WhatsAppFloat />
  </div>
);

export default Simuladores;
