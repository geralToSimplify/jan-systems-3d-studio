import { describe, expect, it } from "vitest";
import {
  MachineRegistry,
  MachineValidationError,
  componentRef,
  createDefaultRegistry,
  buildMachine,
  createMachineFromTypology,
  getDataGaps,
  getTypology,
  machineCatalog,
  machineTypologies,
  parseComponentRef,
  validateMachine,
  type MachineDefinition,
} from "../index";

/** Máquina de TESTE com valores fictícios documentados — existe só nos testes, não no catálogo. */
function fixture(): MachineDefinition {
  const base = structuredClone(machineCatalog[0]) as MachineDefinition;
  return {
    ...base,
    id: "test-vmc",
    manufacturer: "Teste",
    model: "VMC-TESTE",
    architectureSource: "verified",
    cad: { originalFile: "test-vmc.step", nodeToComponentId: {} },
    axes: base.axes.map((a) => ({
      ...a,
      limits: { value: { min: -500, max: 0 }, source: "verified" as const },
      home: { value: 0, source: "verified" as const },
      referencePositions: [{ id: "home", name: "Referência máquina", value: 0 }],
    })),
    components: base.components.map((c) => (c.motion === "moving" ? { ...c, massKg: { value: 100, source: "documented" as const } } : c)),
    specs: {
      tableSize: { value: { length: 600, width: 400 }, source: "verified" },
      workEnvelope: { value: { x: 500, y: 500, z: 500 }, source: "verified" },
      maxTableLoadKg: { value: 300, source: "verified" },
      tSlots: { value: { count: 3, width: 18, pitch: 100 }, source: "verified" },
      spindleNoseToTable: { value: { min: 100, max: 600 }, source: "verified" },
      spindleTaper: { value: "BT40", source: "verified" },
    },
    references: {
      tableReference: { value: [0, 0, 0], source: "verified" },
      spindleCenter: { value: [0, 0, 600], source: "verified" },
    },
  };
}

describe("EP-01 · critério de aceitação", () => {
  it("regista e consulta uma máquina sem geometria 3D", () => {
    const registry = new MachineRegistry();
    registry.register(fixture());
    const machine = registry.require("test-vmc");
    expect(machine.cad?.url).toBeUndefined();
    expect(registry.list()).toHaveLength(1);
    expect(registry.getAxis("test-vmc", "X")?.limits?.value).toEqual({ min: -500, max: 0 });
    expect(registry.getComponent("test-vmc", "table")?.axisId).toBe("X");
    expect(registry.getDataGaps("test-vmc").filter((g) => g.severity === "blocking")).toEqual([]);
  });
});

describe("catálogo", () => {
  it("todas as máquinas do catálogo são válidas", () => {
    machineCatalog.forEach((m) => expect(validateMachine(m)).toEqual([]));
    expect(createDefaultRegistry().list().map((m) => m.id)).toEqual(["finetech-smv-1060-h3l-a", "finetech-1270-h3l"]);
  });

  it("não contém cursos, referências nem dimensões inventadas", () => {
    machineCatalog.forEach((m) => {
      m.axes.forEach((a) => {
        expect(a.limits).toBeUndefined();
        expect(a.home).toBeUndefined();
      });
      expect(m.specs).toEqual({});
      expect(m.references).toEqual({});
    });
  });

  it("reporta a informação em falta para a Finetech SMV-1060", () => {
    const keys = getDataGaps(machineCatalog[0]).map((g) => g.key);
    expect(keys).toEqual(
      expect.arrayContaining(["cad-file", "architecture", "travel-x", "travel-y", "travel-z", "ref-tableReference", "ref-spindleCenter", "spec-tableSize", "spec-workEnvelope", "mass-table"]),
    );
  });
});

describe("hierarquia e consultas", () => {
  const registry = createDefaultRegistry();
  const id = "finetech-smv-1060-h3l-a";

  it("devolve a raiz, filhos e caminho", () => {
    expect(registry.getRoot(id).id).toBe("base");
    expect(registry.getChildren(id, "base").map((c) => c.id).sort()).toEqual(["column", "enclosure", "saddle"]);
    expect(registry.getPath(id, "table").map((c) => c.id)).toEqual(["base", "saddle", "table"]);
  });

  it("calcula a cadeia de eixos de um componente", () => {
    expect(registry.getAxisChain(id, "table").map((a) => a.id)).toEqual(["Y", "X"]);
    expect(registry.getAxisChain(id, "spindle").map((a) => a.id)).toEqual(["Z"]);
    expect(registry.getAxisChain(id, "column")).toEqual([]);
  });

  it("lista componentes móveis e constrói árvore", () => {
    expect(registry.getMovingComponents(id).map((c) => c.id).sort()).toEqual(["saddle", "spindle-head", "table"]);
    const tree = registry.getTree(id);
    expect(tree.ref).toBe(`${id}/base`);
    expect(tree.children.find((n) => n.component.id === "saddle")?.children[0].component.id).toBe("table");
  });

  it("resolve referências globais estáveis", () => {
    const ref = componentRef(id, "spindle-head");
    expect(parseComponentRef(ref)).toEqual({ machineId: id, componentId: "spindle-head" });
    expect(registry.resolve(ref)?.component.axisId).toBe("Z");
    expect(registry.resolve("inexistente/x")).toBeUndefined();
    expect(parseComponentRef("sem-barra")).toBeNull();
  });

  it("as definições registadas são imutáveis", () => {
    const m = registry.require(id);
    expect(() => {
      (m.axes[0] as { drivesComponentId: string }).drivesComponentId = "column";
    }).toThrow();
  });
});

describe("validação", () => {
  const issuesFor = (mutate: (d: MachineDefinition) => void) => {
    const d = fixture();
    mutate(d);
    return validateMachine(d).map((i) => i.message).join(" | ");
  };

  it("aceita a máquina de teste completa", () => {
    expect(validateMachine(fixture())).toEqual([]);
  });

  it("rejeita IDs instáveis ou duplicados", () => {
    expect(issuesFor((d) => (d.id = "Finetech SMV"))).toMatch(/ID de máquina inválido/);
    expect(issuesFor((d) => (d.components[1].id = "base"))).toMatch(/duplicado/);
  });

  it("rejeita hierarquia inválida", () => {
    expect(issuesFor((d) => (d.components[3].parentId = "nao-existe"))).toMatch(/Pai inexistente/);
    expect(issuesFor((d) => (d.components[0].parentId = "table"))).toMatch(/Ciclo|raiz/);
  });

  it("rejeita limites e posições de referência incoerentes", () => {
    expect(issuesFor((d) => (d.axes[0].limits = { value: { min: 0, max: -10 }, source: "verified" }))).toMatch(/Limites inválidos/);
    expect(issuesFor((d) => (d.axes[0].home = { value: 50, source: "verified" }))).toMatch(/Home do eixo X fora do curso/);
    expect(issuesFor((d) => d.axes[2].referencePositions!.push({ id: "x", name: "x", value: 10 }))).toMatch(/fora do curso/);
    expect(issuesFor((d) => (d.axes[0].direction = [2, 0, 0]))).toMatch(/não é unitária/);
  });

  it("rejeita home ou posições declaradas sem curso documentado", () => {
    expect(issuesFor((d) => delete d.axes[1].limits)).toMatch(/sem curso documentado/);
  });

  it("rejeita incoerência entre eixos e componentes", () => {
    expect(issuesFor((d) => delete d.components[2].axisId)).toMatch(/sem axisId/);
    expect(issuesFor((d) => (d.components[3].axisId = "X"))).toMatch(/fixo/);
    expect(issuesFor((d) => (d.axes[0].drivesComponentId = "column"))).toMatch(/não declara axisId/);
  });

  it("register lança erro detalhado e não aceita duplicados", () => {
    const registry = new MachineRegistry();
    const bad = fixture();
    bad.axes[0].home = { value: 99, source: "verified" };
    expect(() => registry.register(bad)).toThrow(MachineValidationError);
    registry.register(fixture());
    expect(() => registry.register(fixture())).toThrow(/Já existe/);
    expect(() => registry.register(fixture(), { replace: true })).not.toThrow();
  });
});

describe("tipologias", () => {
  it("cada tipologia gera uma máquina válida e sem valores numéricos", () => {
    expect(machineTypologies.map((t) => t.id)).toEqual(["vmc-fixed-column", "vmc-moving-column", "hmc", "gantry-fixed-bridge", "5-axis-trunnion", "lathe-2-axis"]);
    machineTypologies.forEach((t) => {
      const m = createMachineFromTypology(t.id, { id: `teste-${t.id}`, manufacturer: "Teste", model: t.id });
      expect(validateMachine(m)).toEqual([]);
      m.axes.forEach((a) => expect(a.limits).toBeUndefined());
    });
  });

  it("a Finetech herda a arquitetura VMC de coluna fixa", () => {
    const m = machineCatalog[0];
    expect(m.typologyId).toBe("vmc-fixed-column");
    expect(m.axes.map((a) => a.id)).toEqual(["X", "Y", "Z"]);
  });

  it("cadeias cinemáticas por tipologia", () => {
    const r = new MachineRegistry();
    ["vmc-moving-column", "hmc", "gantry-fixed-bridge", "5-axis-trunnion", "lathe-2-axis"].forEach((t) => r.register(createMachineFromTypology(t, { id: `m-${t}`, manufacturer: "T", model: t })));
    expect(r.getAxisChain("m-vmc-moving-column", "spindle").map((a) => a.id)).toEqual(["X", "Y", "Z"]);
    expect(r.getAxisChain("m-hmc", "rotary-table").map((a) => a.id)).toEqual(["Z", "B"]);
    expect(r.getAxisChain("m-gantry-fixed-bridge", "spindle").map((a) => a.id)).toEqual(["Y", "Z"]);
    expect(r.getAxisChain("m-5-axis-trunnion", "rotary-table").map((a) => a.id)).toEqual(["Y", "X", "A", "C"]);
    expect(r.getAxisChain("m-lathe-2-axis", "turret").map((a) => a.id)).toEqual(["Z", "X"]);
  });

  it("os dados exigidos dependem da tipologia", () => {
    const lathe = createMachineFromTypology("lathe-2-axis", { id: "torno", manufacturer: "T", model: "T" });
    const keys = getDataGaps(lathe, getTypology("lathe-2-axis")).map((g) => g.key);
    expect(keys).toContain("spec-swingOverBed");
    expect(keys).toContain("ref-turretReference");
    expect(keys).not.toContain("spec-tableSize");
    const hmcKeys = getDataGaps(createMachineFromTypology("hmc", { id: "h", manufacturer: "T", model: "T" }), getTypology("hmc")).map((g) => g.key);
    expect(hmcKeys).toEqual(expect.arrayContaining(["spec-palletSize", "ref-rotaryCenter", "travel-b"]));
  });

  it("aplica dados documentados por eixo e rejeita eixos fora da tipologia", () => {
    const m = buildMachine({
      schemaVersion: 1, id: "doc", manufacturer: "T", model: "T", typologyId: "vmc-fixed-column", specs: {}, references: {},
      axisData: { X: { limits: { value: { min: -800, max: 0 }, source: "documented", reference: "Catálogo" } } },
    });
    expect(m.axes.find((a) => a.id === "X")?.limits?.value.min).toBe(-800);
    expect(() => buildMachine({ schemaVersion: 1, id: "x", manufacturer: "T", model: "T", typologyId: "lathe-2-axis", specs: {}, references: {}, axisData: { Y: {} } })).toThrow(/não existem/);
    expect(() => new MachineRegistry().register({ ...m, typologyId: "nao-existe" })).toThrow(/Tipologia desconhecida/);
  });
});
