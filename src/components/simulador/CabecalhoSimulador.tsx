import type { ReactNode } from "react";
import logoBranca from "@/assets/logo-branca.png";

const CabecalhoSimulador = ({ titulo, children }: { titulo: string; children?: ReactNode }) => (
  <header className="bg-surface-deep pb-24 pt-5 sm:pb-28">
    <div className="mx-auto max-w-2xl px-4 sm:px-6">
      <a href="/" className="inline-block" aria-label="Voltar ao site da SOMELI">
        <img src={logoBranca} alt="SOMELI Assessoria Contábil" width={350} height={96} className="h-10 w-auto" />
      </a>
      <h1 className="mt-8 text-balance text-2xl font-bold text-surface-deep-foreground sm:text-4xl">{titulo}</h1>
      {children && <p className="mt-3 text-surface-deep-foreground/80">{children}</p>}
    </div>
  </header>
);

export default CabecalhoSimulador;
