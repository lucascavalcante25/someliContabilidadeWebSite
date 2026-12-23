import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { existsSync, readFileSync } from "node:fs";
import ContactSection from "@/components/ContactSection";
import Simulador from "@/pages/Simulador";
import { enviarContato } from "@/lib/email";
import { SIMULACOES } from "@/lib/simulacoes";

vi.mock("@/lib/email", () => ({ enviarContato: vi.fn() }));
const envio = vi.mocked(enviarContato);

const abrir = (slug = "cbs-ibs") =>
  render(
    <MemoryRouter initialEntries={[`/simulador/${slug}`]}>
      <Routes><Route path="/simulador/:slug" element={<Simulador />} /></Routes>
    </MemoryRouter>,
  );
const escolher = (nome: RegExp) => fireEvent.click(screen.getByRole("button", { name: nome }));
const digitar = (valor: string) => {
  fireEvent.change(screen.getByRole("textbox"), { target: { value: valor } });
  escolher(/continuar/i);
};
const preencher = (rotulo: RegExp, value: string) => fireEvent.change(screen.getByLabelText(rotulo), { target: { value } });

const simularLoja = () => {
  abrir();
  escolher(/^simples nacional$/i);
  escolher(/comércio/i);
  digitar("50.000,00");
  escolher(/quase tudo/i);
  digitar("30000");
};

beforeEach(() => {
  envio.mockReset();
  window.scrollTo = vi.fn();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("Simulador", () => {
  it("leva da primeira pergunta ao resultado, sem perguntar folha para comércio", () => {
    simularLoja();
    expect(screen.getByRole("heading", { name: /vale estudar pagar cbs e ibs por fora/i })).toHaveFocus();
    expect(screen.getByText(/2\.690 a mais/)).toBeInTheDocument();
  });

  it("pergunta a folha quando a atividade usa o Fator R", () => {
    abrir();
    escolher(/^simples nacional$/i);
    escolher(/tecnologia/i);
    digitar("20000");
    expect(screen.getByRole("heading", { name: /folha e pró-labore/i })).toBeInTheDocument();
    expect(screen.getByText("Pergunta 4 de 6")).toBeInTheDocument();
  });

  it("MEI vai direto para a orientação", () => {
    abrir();
    escolher(/^mei$/i);
    expect(screen.getByRole("heading", { name: /mei não precisa/i })).toBeInTheDocument();
  });

  it("recusa faturamento vazio ou zero e volta sem perder a resposta", () => {
    abrir();
    escolher(/^simples nacional$/i);
    escolher(/comércio/i);
    digitar("");
    expect(screen.getByRole("alert")).toHaveTextContent(/digite um valor/i);
    digitar("0");
    expect(screen.getByRole("alert")).toHaveTextContent(/maior que zero/i);
    digitar("50000");
    escolher(/voltar/i);
    expect(screen.getByRole("textbox")).toHaveValue("50.000");
  });

  it("manda o contato com as respostas", async () => {
    envio.mockResolvedValue({ status: 200, text: "OK" });
    simularLoja();
    preencher(/^nome/i, "Ana");
    preencher(/e-mail/i, "ana@exemplo.com");
    escolher(/quero que me chamem/i);
    expect(await screen.findByRole("status")).toHaveTextContent("ana@exemplo.com");
    expect(envio.mock.calls[0][0].mensagem).toMatch(/Faturamento por mês: R\$\s50\.000/);
  });

  it("se o e-mail falhar, aponta o WhatsApp com as respostas", async () => {
    envio.mockRejectedValue(new Error("412"));
    simularLoja();
    preencher(/^nome/i, "Ana");
    preencher(/e-mail/i, "ana@exemplo.com");
    escolher(/quero que me chamem/i);
    expect(await screen.findByRole("alert")).toHaveTextContent(/whatsapp/i);
    const link = screen.getByRole("link", { name: /enviar pelo whatsapp/i });
    expect(decodeURIComponent(link.getAttribute("href")!)).toContain("Atividade: Comércio ou indústria");
  });
});

describe("Todas as simulações", () => {
  it.each(SIMULACOES)("$slug tem página própria com título e descrição certos", (s) => {
    const arquivo = `simulador/${s.slug}/index.html`;
    expect(existsSync(arquivo)).toBe(true);
    const html = readFileSync(arquivo, "utf8");
    expect(html).toContain(`<title>${s.tituloPagina}</title>`);
    expect(html).toContain(s.descricaoPagina);
    expect(html).toContain(`rel="canonical" href="https://www.someli.com.br/simulador/${s.slug}/"`);
    expect(readFileSync("public/sitemap.xml", "utf8")).toContain(`/simulador/${s.slug}/`);
  });

  // Passa por todas as combinações de opções, com valores de borda, e confere se nenhuma quebra.
  it.each(SIMULACOES)("$slug chega a um resultado legível em qualquer caminho", (s) => {
    let caminhos = 0;
    const percorrer = (r: Record<string, string | number>, passo: number) => {
      const p = s.perguntas(r)[passo];
      if (!p) {
        caminhos++;
        const tela = JSON.stringify(s.resultado(r));
        expect(tela, JSON.stringify(r)).not.toMatch(/NaN|undefined|Infinity|R\$\s-|-R\$/);
        return;
      }
      const opcoes = p.tipo === "opcoes" ? p.opcoes.map((o) => o.valor) : [...(p.aceitaZero ? [0] : []), 1, 1743, 9167, 25_000, 300_000, 99_999_999];
      for (const v of opcoes) {
        if (p.tipo === "valor" && p.validar?.(Number(v), r)) continue;
        percorrer({ ...r, [p.campo]: v }, passo + 1);
      }
    };
    percorrer({}, 0);
    expect(caminhos).toBeGreaterThan(5);
  });
});

describe("Formulário de contato", () => {
  it("se o e-mail falhar, a mensagem escrita continua disponível pelo WhatsApp", async () => {
    envio.mockRejectedValue(new Error("412"));
    render(<ContactSection />);
    fireEvent.change(screen.getByPlaceholderText("Seu nome"), { target: { value: "Ana" } });
    fireEvent.change(screen.getByPlaceholderText("seu@email.com"), { target: { value: "ana@exemplo.com" } });
    fireEvent.change(screen.getByPlaceholderText("Como podemos ajudar?"), { target: { value: "Quero abrir empresa" } });
    escolher(/solicitar atendimento/i);
    const link = await waitFor(() => screen.getByRole("link", { name: /mandar esta mensagem pelo whatsapp/i }));
    expect(decodeURIComponent(link.getAttribute("href")!)).toContain("Quero abrir empresa");
  });
});
