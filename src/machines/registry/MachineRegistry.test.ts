import { describe, expect, it } from "vitest";
import {
  MachineRegistry,
  MachineValidationError,
  componentRef,
  createDefaultRegistry,
  getDataGaps,
  machineCatalog,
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
    expect(registry.getDataGaps("test-vmc")).toEqual([]);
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
      expect.arrayContaining(["cad-file", "architecture", "travel-x", "travel-y", "travel-z", "table-reference", "spindle-center", "table-size", "work-envelope", "mass-table"]),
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
