import { describe, expect, it } from "vitest";
import { aliquotaEfetiva, simular, type Respostas } from "@/lib/simulacaoSimples";

const base: Respostas = {
  situacao: "simples",
  atividade: "comercio",
  faturamentoMes: 50_000,
  folhaMes: 0,
  vendasEmpresas: 0.05,
  comprasMes: 30_000,
};
const calcular = (r: Partial<Respostas>) => {
  const resultado = simular({ ...base, ...r });
  if (resultado.tipo !== "calculado") throw new Error(`esperava cálculo, veio ${resultado.motivo}`);
  return resultado;
};

describe("simulação do Simples 2027", () => {
  it("calcula a alíquota efetiva pela tabela", () => {
    // (600.000 x 9,5% - 13.860) / 600.000 = 7,19%
    expect(aliquotaEfetiva("I", 600_000).efetiva).toBeCloseTo(0.0719, 6);
    // Limite de faixa: 180.000 ainda é 1ª faixa.
    expect(aliquotaEfetiva("III", 180_000).efetiva).toBeCloseTo(0.06, 6);
  });

  it("na 5ª faixa, o ISS para em 5% e o excedente aumenta a fatia de CBS e IBS", () => {
    // Anexo III, 3,6 milhões: efetiva 17,51%; (17,51% - 5%) x 15,6/66,5 dividido por 17,51%
    expect(aliquotaEfetiva("III", 3_600_000).fatia).toBeCloseTo(0.1676, 4);
    // Logo acima de 1,8 milhão a efetiva ainda não passa de 14,92537%, então vale a tabela.
    expect(aliquotaEfetiva("III", 1_900_000).fatia).toBeCloseTo(0.156, 6);
    // Anexo IV, 3,6 milhões: efetiva 16,895%; mesma regra com ISS de 40%
    expect(aliquotaEfetiva("IV", 3_600_000).fatia).toBeCloseTo(0.2582, 4);
  });

  it("loja que vende ao consumidor: melhor ficar no DAS (conta feita à mão)", () => {
    const r = calcular({});
    expect(r.conclusao).toBe("dentro");
    expect(r.dasMes).toBeCloseTo(3595, 0);
    expect(r.diferencaMes).toBeCloseTo(-857.6, 0);
  });

  it("mesma loja vendendo para empresas: vale estudar por fora (conta feita à mão)", () => {
    const r = calcular({ vendasEmpresas: 0.95 });
    expect(r.conclusao).toBe("fora");
    expect(r.diferencaMes).toBeCloseTo(2687.6, 0);
  });

  it("sem clientes empresas e sem compras, pagar por fora sempre perde", () => {
    for (const atividade of ["comercio", "servicos", "tecnologia", "saude", "obras"] as const) {
      expect(calcular({ atividade, vendasEmpresas: 0, comprasMes: 0 }).diferencaMes).toBeLessThan(0);
    }
  });

  it("Fator R: folha de 28% leva para o Anexo III, abaixo disso para o V", () => {
    expect(calcular({ atividade: "tecnologia", folhaMes: 14_000 }).anexo).toBe("III");
    expect(calcular({ atividade: "tecnologia", folhaMes: 13_999 }).anexo).toBe("V");
    expect(calcular({ atividade: "servicos", folhaMes: 0 }).anexo).toBe("III");
  });

  it("aplica as reduções de alíquota da saúde e das profissões", () => {
    expect(calcular({ atividade: "saude" }).creditoPorMilFora).toBeCloseTo(42, 6);
    expect(calcular({ atividade: "advocacia" }).creditoPorMilFora).toBeCloseTo(73.5, 6);
    expect(calcular({ atividade: "comercio" }).creditoPorMilFora).toBeCloseTo(105, 6);
  });

  it("não inventa número quando a regra é outra", () => {
    expect(simular({ ...base, situacao: "mei" })).toEqual({ tipo: "conversa", motivo: "mei" });
    expect(simular({ ...base, situacao: "presumido-real" })).toEqual({ tipo: "conversa", motivo: "presumido-real" });
    expect(simular({ ...base, situacao: "abrindo" })).toEqual({ tipo: "conversa", motivo: "abrindo" });
    expect(simular({ ...base, atividade: "outra" })).toEqual({ tipo: "conversa", motivo: "regra-propria" });
    expect(simular({ ...base, faturamentoMes: 300_001 })).toEqual({ tipo: "conversa", motivo: "sublimite" });
  });
});
