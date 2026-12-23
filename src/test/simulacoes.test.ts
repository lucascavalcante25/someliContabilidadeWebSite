import { describe, expect, it } from "vitest";
import { calcularAutonomo } from "@/lib/simulacoes/autonomo";
import { pendencias } from "@/lib/simulacoes/emDia";
import { calcularFatorR } from "@/lib/simulacoes/fatorR";
import { custoFuncionario } from "@/lib/simulacoes/funcionario";
import { guiaMei, situacaoEm2027, transicaoDe2026 } from "@/lib/simulacoes/mei";
import { descontosProLabore, folhaDoFatorR, impostoDeRenda } from "@/lib/tributos2027";

describe("Imposto de Renda do mês (Lei 15.270/2025)", () => {
  it("bate com o exemplo publicado: 6.000 com desconto simplificado = 394,54", () => {
    expect(impostoDeRenda(6000, 0)).toBeCloseTo(394.54, 1);
  });
  it("zera até 5.000 e não tem redução acima de 7.350", () => {
    expect(impostoDeRenda(5000, 0)).toBe(0);
    expect(impostoDeRenda(10000, 0)).toBeCloseTo((10000 - 607.2) * 0.275 - 908.73, 2);
  });
  it("não dá salto grande nas bordas de 5.000 e 7.350", () => {
    expect(impostoDeRenda(5000.01, 0)).toBeLessThan(1);
    expect(Math.abs(impostoDeRenda(7350.01, 0) - impostoDeRenda(7350, 0))).toBeLessThan(0.1);
  });
  it("INSS do pró-labore para no teto: 932,31", () => {
    expect(descontosProLabore(20000).inss).toBeCloseTo(932.31, 2);
  });
});

describe("Fator R", () => {
  it("20 mil por mês com pró-labore mínimo (conta feita à mão)", () => {
    const c = calcularFatorR({ faturamentoMes: 20_000, folhaMes: 0, proLaboreMes: 1743 });
    expect(c.situacao).toBe("vale");
    expect(c.dasV).toBeCloseTo(3225, 2);
    expect(c.dasIII).toBeCloseTo(1460, 2);
    if (c.situacao === "ja") return;
    expect(c.proLaboreNovo).toBe(5600);
    // INSS 616 - 191,73; IR 461,87 - 233,01
    expect(c.custoExtra).toBeCloseTo(424.27 + 228.86, 1);
    expect(c.economia).toBeCloseTo(1111.87, 1);
  });
  it("100 mil por mês, um sócio e sem equipe: aumentar o pró-labore não compensa", () => {
    const c = calcularFatorR({ faturamentoMes: 100_000, folhaMes: 0, proLaboreMes: 1743 });
    expect(c.situacao).toBe("nao-vale");
  });
  it("28% exatos já dão direito, um centavo a menos não", () => {
    for (const f of [7_777, 10_000, 33_333, 123_457]) {
      const folha = folhaDoFatorR(f);
      expect(calcularFatorR({ faturamentoMes: f, folhaMes: 0, proLaboreMes: folha }).situacao).toBe("ja");
      expect(calcularFatorR({ faturamentoMes: f, folhaMes: 0, proLaboreMes: folha - 0.01 }).situacao).not.toBe("ja");
    }
  });
});

describe("Autônomo ou empresa", () => {
  it("psicóloga, 10 mil e 2 mil de despesas (conta feita à mão)", () => {
    const { pf, pj } = calcularAutonomo({ profissao: "saude", clientes: "pessoas", recebeMes: 10_000, despesasMes: 2_000 });
    expect(pf.cbs).toBeCloseTo(213.02, 1);
    expect(pf.inss).toBeCloseTo(1695.11, 2);
    expect(pf.ir).toBeCloseTo(766.53, 1);
    expect(pj.tabela).toBe("III");
    expect(pj.proLabore).toBe(2800);
    expect(pj.total).toBeCloseTo(600 + 308, 2);
  });
  it("advocacia usa o Anexo IV e paga INSS da empresa sobre o pró-labore", () => {
    const { pj } = calcularAutonomo({ profissao: "advocacia", clientes: "pessoas", recebeMes: 15_000, despesasMes: 0 });
    expect(pj.das).toBeCloseTo(675, 2);
    expect(pj.inss).toBeCloseTo(1743 * 0.31, 2);
  });
  it("atendendo empresas, o INSS retido é de 11% e a CBS é repassada", () => {
    const { pf } = calcularAutonomo({ profissao: "tecnologia", clientes: "empresas", recebeMes: 12_000, despesasMes: 0 });
    expect(pf.cbs).toBe(0);
    expect(pf.inss).toBeCloseTo(932.31, 2);
  });
});

describe("MEI 2027", () => {
  it("guia prevista por ramo", () => {
    expect(guiaMei("comercio")).toBeCloseTo(89.15, 2);
    expect(guiaMei("servicos")).toBeCloseTo(93.15, 2);
    expect(guiaMei("ambos")).toBeCloseTo(94.15, 2);
  });
  it("faixas do limite de 110 mil com tolerância de 20%", () => {
    expect(situacaoEm2027(5_000)).toBe("dentro");
    expect(situacaoEm2027(9_166)).toBe("perto");
    expect(situacaoEm2027(9_167)).toBe("passa");
    expect(situacaoEm2027(11_000)).toBe("passa");
    expect(situacaoEm2027(11_001)).toBe("passa-muito");
  });
  it("transição de quem passou em 2026", () => {
    expect([81_000, 81_001, 97_200, 97_201, 110_000, 110_001].map(transicaoDe2026)).toEqual([
      "normal", "automatico", "automatico", "pedir", "pedir", "fora",
    ]);
  });
});

describe("Custo de funcionário, salário de 3.000", () => {
  // 40.000 por ano de remuneração: 12 salários, 13º e 1/3 de férias.
  const ano = (regime: Parameters<typeof custoFuncionario>[0]) => custoFuncionario(regime, 3000, 0).total * 12;
  it("soma encargos de cada regime sobre a remuneração do ano", () => {
    expect(ano("simples")).toBeCloseTo(40_000 * 1.08, 2);
    expect(ano("mei")).toBeCloseTo(40_000 * 1.11, 2);
    expect(ano("simples-iv")).toBeCloseTo(40_000 * 1.3, 2);
    expect(ano("presumido")).toBeCloseTo(40_000 * 1.358, 2);
  });
});

describe("Empresa em dia", () => {
  it("separa o que é problema do que falta conferir", () => {
    const p = pendencias({ guias: "nao", declaracoes: "nao-sei", faturamento: "sim", equipe: "sem-equipe", alvara: "sim" });
    expect(p.resolver.map((i) => i.campo)).toEqual(["guias"]);
    expect(p.conferir.map((i) => i.campo)).toEqual(["declaracoes"]);
  });
});
