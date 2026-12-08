import { describe, expect, it } from "vitest";
import {
  MachineRegistry,
  MachineValidationError,
  componentRef,
  createDefaultRegistry,
  machineCatalog,
  parseComponentRef,
  validateMachine,
  type MachineDefinition,
} from "./index";

const clone = (): MachineDefinition => structuredClone(machineCatalog[0]) as MachineDefinition;

describe("EP-01 · critério de aceitação", () => {
  it("regista e consulta uma máquina sem geometria 3D", () => {
    const registry = new MachineRegistry();
    const def = clone();
    expect(def.cad).toBeUndefined();
    registry.register(def);

    const machine = registry.require(def.id);
    expect(machine.model).toBe("SMV-1060-H3L A");
    expect(registry.list()).toHaveLength(1);
    expect(registry.getAxis(def.id, "X")?.limits).toEqual({ min: -1000, max: 0 });
    expect(registry.getComponent(def.id, "table")?.axisId).toBe("X");
  });
});

describe("catálogo", () => {
  it("todas as máquinas do catálogo são válidas", () => {
    machineCatalog.forEach((m) => expect(validateMachine(m)).toEqual([]));
    expect(createDefaultRegistry().list().length).toBe(machineCatalog.length);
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
      (m.axes[0].limits as { min: number }).min = 5;
    }).toThrow();
  });
});

describe("validação", () => {
  const issuesFor = (mutate: (d: MachineDefinition) => void) => {
    const d = clone();
    mutate(d);
    return validateMachine(d).map((i) => i.message).join(" | ");
  };

  it("rejeita IDs instáveis ou duplicados", () => {
    expect(issuesFor((d) => (d.id = "Finetech SMV"))).toMatch(/ID de máquina inválido/);
    expect(issuesFor((d) => (d.components[1].id = "base"))).toMatch(/duplicado/);
  });

  it("rejeita hierarquia inválida", () => {
    expect(issuesFor((d) => (d.components[3].parentId = "nao-existe"))).toMatch(/Pai inexistente/);
    expect(issuesFor((d) => (d.components[0].parentId = "table"))).toMatch(/Ciclo|raiz/);
  });

  it("rejeita limites e posições de referência incoerentes", () => {
    expect(issuesFor((d) => (d.axes[0].limits = { min: 0, max: -10 }))).toMatch(/Limites inválidos/);
    expect(issuesFor((d) => (d.axes[0].home = 50))).toMatch(/Home do eixo X fora do curso/);
    expect(issuesFor((d) => d.axes[2].referencePositions.push({ id: "x", name: "x", value: 10 }))).toMatch(/fora do curso/);
    expect(issuesFor((d) => (d.axes[0].direction = [2, 0, 0]))).toMatch(/não é unitária/);
  });

  it("rejeita incoerência entre eixos e componentes", () => {
    expect(issuesFor((d) => delete d.components[2].axisId)).toMatch(/sem axisId/);
    expect(issuesFor((d) => (d.components[3].axisId = "X"))).toMatch(/fixo/);
    expect(issuesFor((d) => (d.axes[0].drivesComponentId = "column"))).toMatch(/não declara axisId/);
  });

  it("register lança erro detalhado e não aceita duplicados", () => {
    const registry = new MachineRegistry();
    const bad = clone();
    bad.axes[0].home = 99;
    expect(() => registry.register(bad)).toThrow(MachineValidationError);
    registry.register(clone());
    expect(() => registry.register(clone())).toThrow(/Já existe/);
    expect(() => registry.register(clone(), { replace: true })).not.toThrow();
  });
});
