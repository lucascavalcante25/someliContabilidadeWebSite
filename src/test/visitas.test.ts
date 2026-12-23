import { afterEach, describe, expect, it, vi } from "vitest";
import { iniciarVisitas, registrar } from "@/lib/visitas";

const script = () => document.querySelector<HTMLScriptElement>('script[src*="umami"]');

afterEach(() => {
  script()?.remove();
  delete window.umami;
});

describe("Contagem de visitas", () => {
  it("fica desligada sem o código", () => {
    iniciarVisitas("");
    expect(script()).toBeNull();
  });

  it("com o código, carrega só para o domínio do site e conta o clique no WhatsApp", () => {
    iniciarVisitas("abc");
    expect(script()?.dataset.websiteId).toBe("abc");
    expect(script()?.dataset.domains).toContain("www.someli.com.br");
    const track = vi.fn();
    window.umami = { track };
    document.body.innerHTML = '<a href="https://wa.me/55?text=Faturamento"><b>Oi</b></a>';
    document.querySelector("b")!.click();
    expect(track).toHaveBeenCalledWith("contato-whatsapp", undefined);
  });

  it("não quebra se o contador falhar ou estiver bloqueado", () => {
    expect(() => registrar("contato-email")).not.toThrow();
    window.umami = { track: () => { throw new Error("bloqueado"); } };
    expect(() => registrar("contato-email")).not.toThrow();
  });
});
