import { MACHINE_SCHEMA_VERSION, type MachineDefinition } from "./types";

/** IDs estáveis: kebab-case, minúsculas, dígitos e hífenes; começam por letra. */
export const STABLE_ID_PATTERN = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;

export type ValidationIssue = {
  path: string;
  message: string;
};

/**
 * Valida uma definição de máquina e devolve a lista de problemas (vazia = válida).
 * Não lança exceções para permitir relatórios completos.
 */
export function validateMachine(def: MachineDefinition): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const add = (path: string, message: string) => issues.push({ path, message });

  if (def.schemaVersion !== MACHINE_SCHEMA_VERSION) add("schemaVersion", `Versão de esquema não suportada: ${def.schemaVersion}.`);
  if (!STABLE_ID_PATTERN.test(def.id)) add("id", `ID de máquina inválido "${def.id}" (usar kebab-case).`);
  if (!def.manufacturer.trim()) add("manufacturer", "Fabricante em falta.");
  if (!def.model.trim()) add("model", "Modelo em falta.");

  // Componentes: IDs únicos, formato estável.
  const componentIds = new Set<string>();
  def.components.forEach((c, i) => {
    const p = `components[${i}]`;
    if (!STABLE_ID_PATTERN.test(c.id)) add(`${p}.id`, `ID de componente inválido "${c.id}".`);
    if (componentIds.has(c.id)) add(`${p}.id`, `ID de componente duplicado "${c.id}".`);
    componentIds.add(c.id);
  });

  // Hierarquia: exatamente uma raiz, pais existentes, sem ciclos.
  const roots = def.components.filter((c) => c.parentId === null);
  if (roots.length !== 1) add("components", `A hierarquia deve ter exatamente uma raiz (encontradas ${roots.length}).`);
  const byId = new Map(def.components.map((c) => [c.id, c]));
  def.components.forEach((c, i) => {
    if (c.parentId !== null && !byId.has(c.parentId)) add(`components[${i}].parentId`, `Pai inexistente "${c.parentId}".`);
    const seen = new Set<string>([c.id]);
    let cursor = c.parentId;
    while (cursor !== null) {
      if (seen.has(cursor)) {
        add(`components[${i}]`, `Ciclo na hierarquia a partir de "${c.id}".`);
        break;
      }
      seen.add(cursor);
      cursor = byId.get(cursor)?.parentId ?? null;
    }
  });

  // Eixos: únicos, limites coerentes, home dentro do curso, componente acionado existente.
  const axisIds = new Set<string>();
  def.axes.forEach((a, i) => {
    const p = `axes[${i}]`;
    if (axisIds.has(a.id)) add(`${p}.id`, `Eixo duplicado "${a.id}".`);
    axisIds.add(a.id);
    if (!(a.limits.min < a.limits.max)) add(`${p}.limits`, `Limites inválidos no eixo ${a.id}: min deve ser < max.`);
    if (a.home < a.limits.min || a.home > a.limits.max) add(`${p}.home`, `Home do eixo ${a.id} fora do curso.`);
    a.referencePositions.forEach((r, j) => {
      if (r.value < a.limits.min || r.value > a.limits.max) add(`${p}.referencePositions[${j}]`, `Posição "${r.id}" fora do curso do eixo ${a.id}.`);
    });
    const len = Math.hypot(...a.direction);
    if (Math.abs(len - 1) > 1e-6) add(`${p}.direction`, `Direção do eixo ${a.id} não é unitária.`);
    const driven = byId.get(a.drivesComponentId);
    if (!driven) add(`${p}.drivesComponentId`, `Componente acionado inexistente "${a.drivesComponentId}".`);
    else if (driven.axisId !== a.id) add(`${p}.drivesComponentId`, `O componente "${driven.id}" não declara axisId=${a.id}.`);
  });

  // Componentes móveis têm de referir um eixo existente; fixos não podem ter eixo.
  def.components.forEach((c, i) => {
    const p = `components[${i}]`;
    if (c.motion === "moving") {
      if (!c.axisId) add(p, `Componente móvel "${c.id}" sem axisId.`);
      else if (!axisIds.has(c.axisId)) add(`${p}.axisId`, `Eixo inexistente "${c.axisId}".`);
    } else if (c.axisId) {
      add(`${p}.axisId`, `Componente fixo "${c.id}" não pode ter axisId.`);
    }
  });

  // Mapeamento CAD (opcional) só pode apontar para componentes existentes.
  if (def.cad) {
    Object.entries(def.cad.nodeToComponentId).forEach(([node, compId]) => {
      if (!byId.has(compId)) add(`cad.nodeToComponentId.${node}`, `Componente inexistente "${compId}".`);
    });
  }

  return issues;
}
