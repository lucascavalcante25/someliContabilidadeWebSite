import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useScrollReveal } from "@/hooks/useScrollReveal";

/** Chamada da página inicial para as simulações grátis. */
const SimuladorBand = () => {
  const { ref, isVisible } = useScrollReveal();

  return (
    <section aria-labelledby="simulador-titulo" className="bg-background px-4 pb-24 sm:px-6">
      <div
        ref={ref}
        className={`reveal mx-auto flex max-w-6xl flex-col gap-8 rounded-3xl bg-surface-deep px-6 py-12 sm:px-12 lg:flex-row lg:items-center lg:justify-between ${
          isVisible ? "is-visible" : ""
        }`}
      >
        <div className="max-w-2xl space-y-3">
          <h2 id="simulador-titulo" className="text-2xl font-bold text-surface-deep-foreground sm:text-3xl">
            Os impostos mudam em 2027. Veja como fica para você.
          </h2>
          <p className="text-surface-deep-foreground/80">
            Simulações grátis sobre Simples, MEI, autônomo, funcionários e a nova CBS. Leva poucos minutos.
          </p>
        </div>
        <Button size="xl" className="w-full shrink-0 sm:w-auto" asChild>
          <a href="/simulador/">
            Ver simulações
            <ArrowRight aria-hidden="true" />
          </a>
        </Button>
      </div>
    </section>
  );
};

export default SimuladorBand;
