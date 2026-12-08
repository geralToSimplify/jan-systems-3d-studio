import type { AxisId, ComponentRef, MachineAxis, MachineComponent, MachineDefinition } from "../schemas/machine";
import { getTypology } from "../definitions/typologies";
import { getDataGaps, validateMachine, type DataGap, type ValidationIssue } from "../schemas/validate";

export class MachineValidationError extends Error {
  constructor(public readonly machineId: string, public readonly issues: ValidationIssue[]) {
    super(`Máquina "${machineId}" inválida:\n` + issues.map((i) => `  - ${i.path}: ${i.message}`).join("\n"));
    this.name = "MachineValidationError";
  }
}

/** Constrói a referência global estável de um componente. */
export const componentRef = (machineId: string, componentId: string): ComponentRef => `${machineId}/${componentId}`;

/** Decompõe uma referência `<machineId>/<componentId>`. */
export function parseComponentRef(ref: string): { machineId: string; componentId: string } | null {
  const idx = ref.indexOf("/");
  if (idx <= 0 || idx === ref.length - 1 || ref.indexOf("/", idx + 1) !== -1) return null;
  return { machineId: ref.slice(0, idx), componentId: ref.slice(idx + 1) };
}

/**
 * Registo de máquinas em memória. Não depende de Three.js nem do DOM,
 * para poder ser usado no visualizador, em testes e em exportações.
 */
export class MachineRegistry {
  private readonly machines = new Map<string, MachineDefinition>();

  /** Regista uma máquina. Lança `MachineValidationError` se a definição for inválida. */
  register(def: MachineDefinition, options: { replace?: boolean } = {}): MachineDefinition {
    const issues = validateMachine(def);
    if (!getTypology(def.typologyId)) issues.push({ path: "typologyId", message: `Tipologia desconhecida "${def.typologyId}".` });
    if (issues.length) throw new MachineValidationError(def.id, issues);
    if (this.machines.has(def.id) && !options.replace) {
      throw new MachineValidationError(def.id, [{ path: "id", message: "Já existe uma máquina registada com este ID." }]);
    }
    const frozen = deepFreeze(structuredClone(def));
    this.machines.set(def.id, frozen);
    return frozen;
  }

  has(id: string): boolean {
    return this.machines.has(id);
  }

  get(id: string): MachineDefinition | undefined {
    return this.machines.get(id);
  }

  /** Igual a `get`, mas lança erro se a máquina não existir. */
  require(id: string): MachineDefinition {
    const def = this.machines.get(id);
    if (!def) throw new Error(`Máquina "${id}" não registada.`);
    return def;
  }

  list(): MachineDefinition[] {
    return [...this.machines.values()];
  }

  getComponent(machineId: string, componentId: string): MachineComponent | undefined {
    return this.machines.get(machineId)?.components.find((c) => c.id === componentId);
  }

  /** Resolve uma referência global `<machineId>/<componentId>`. */
  resolve(ref: string): { machine: MachineDefinition; component: MachineComponent } | undefined {
    const parsed = parseComponentRef(ref);
    if (!parsed) return undefined;
    const machine = this.machines.get(parsed.machineId);
    const component = machine?.components.find((c) => c.id === parsed.componentId);
    return machine && component ? { machine, component } : undefined;
  }

  getRoot(machineId: string): MachineComponent {
    const root = this.require(machineId).components.find((c) => c.parentId === null);
    if (!root) throw new Error(`Máquina "${machineId}" sem componente raiz.`);
    return root;
  }

  getChildren(machineId: string, componentId: string): MachineComponent[] {
    return this.require(machineId).components.filter((c) => c.parentId === componentId);
  }

  /** Cadeia desde a raiz até ao componente (inclusive). */
  getPath(machineId: string, componentId: string): MachineComponent[] {
    const def = this.require(machineId);
    const byId = new Map(def.components.map((c) => [c.id, c]));
    const path: MachineComponent[] = [];
    let cursor = byId.get(componentId);
    if (!cursor) throw new Error(`Componente "${componentId}" não existe em "${machineId}".`);
    while (cursor) {
      path.unshift(cursor);
      cursor = cursor.parentId ? byId.get(cursor.parentId) : undefined;
    }
    return path;
  }

  /** Eixos que afetam a posição do componente (o próprio e todos os antecessores), da raiz para a ponta. */
  getAxisChain(machineId: string, componentId: string): MachineAxis[] {
    const def = this.require(machineId);
    return this.getPath(machineId, componentId)
      .filter((c) => c.motion === "moving" && c.axisId)
      .map((c) => def.axes.find((a) => a.id === c.axisId)!)
      .filter(Boolean);
  }

  getAxis(machineId: string, axisId: AxisId): MachineAxis | undefined {
    return this.machines.get(machineId)?.axes.find((a) => a.id === axisId);
  }

  /** Informação em falta para uma integração real (ficheiro CAD, cursos, referências, mesa, envelope, massas). */
  getDataGaps(machineId: string): DataGap[] {
    const def = this.require(machineId);
    return getDataGaps(def, getTypology(def.typologyId));
  }

  getMovingComponents(machineId: string): MachineComponent[] {
    return this.require(machineId).components.filter((c) => c.motion === "moving");
  }

  /** Árvore hierárquica para UI (árvore de componentes) e relatórios. */
  getTree(machineId: string): ComponentTreeNode {
    const build = (component: MachineComponent): ComponentTreeNode => ({
      component,
      ref: componentRef(machineId, component.id),
      children: this.getChildren(machineId, component.id).map(build),
    });
    return build(this.getRoot(machineId));
  }
}

export type ComponentTreeNode = {
  component: MachineComponent;
  ref: ComponentRef;
  children: ComponentTreeNode[];
};

function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object") {
    Object.values(value as Record<string, unknown>).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}
