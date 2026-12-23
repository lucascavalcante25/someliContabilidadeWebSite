/**
 * Contagem de visitas pelo Umami (sem cookies). Desligada enquanto ID_UMAMI estiver vazio.
 * O código é o "Website ID", em Settings > Websites no painel do Umami. Ele é público, não é senha.
 * Nunca enviar respostas, valores ou dados de contato: só o nome da simulação e o que foi clicado.
 */
export const ID_UMAMI = "0c21f78d-ba59-4fd3-992e-6a491b882a1c";

type Evento = "simulacao-iniciada" | "simulacao-concluida" | "contato-email" | "contato-whatsapp";

declare global {
  interface Window {
    umami?: { track: (evento: string, dados?: Record<string, string>) => void };
  }
}

export function registrar(evento: Evento, simulacao?: string) {
  try {
    window.umami?.track(evento, simulacao ? { simulacao } : undefined);
  } catch {
    // A contagem nunca pode atrapalhar quem está usando o site.
  }
}

export function iniciarVisitas(id = ID_UMAMI) {
  if (!id) return;
  const script = document.createElement("script");
  script.defer = true;
  script.src = "https://cloud.umami.is/script.js";
  script.dataset.websiteId = id;
  script.dataset.domains = "www.someli.com.br,someli.com.br";
  script.dataset.excludeHash = "true";
  document.head.appendChild(script);

  document.addEventListener("click", (e) => {
    const link = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[href*="wa.me"]') : null;
    if (link) registrar("contato-whatsapp", location.pathname.split("/")[2] || undefined);
  });
}
