import { MACHINE_SCHEMA_VERSION, type MachineDefinition } from "./machine";

/** IDs estáveis: kebab-case, minúsculas, dígitos e hífenes; começam por letra. */
export const STABLE_ID_PATTERN = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;

export type ValidationIssue = { path: string; message: string };

/**
 * Valida a coerência estrutural de uma definição (lista vazia = válida).
 * Dados em falta NÃO são erros — ver `getDataGaps`. Só se valida o que foi declarado.
 */
export function validateMachine(def: MachineDefinition): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const add = (path: string, message: string) => issues.push({ path, message });

  if (def.schemaVersion !== MACHINE_SCHEMA_VERSION) add("schemaVersion", `Versão de esquema não suportada: ${def.schemaVersion}.`);
  if (!STABLE_ID_PATTERN.test(def.id)) add("id", `ID de máquina inválido "${def.id}" (usar kebab-case).`);
  if (!def.manufacturer?.trim()) add("manufacturer", "Fabricante em falta.");
  if (!def.model?.trim()) add("model", "Modelo em falta.");

  const componentIds = new Set<string>();
  def.components.forEach((c, i) => {
    const p = `components[${i}]`;
    if (!STABLE_ID_PATTERN.test(c.id)) add(`${p}.id`, `ID de componente inválido "${c.id}".`);
    if (componentIds.has(c.id)) add(`${p}.id`, `ID de componente duplicado "${c.id}".`);
    componentIds.add(c.id);
  });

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

  const axisIds = new Set<string>();
  def.axes.forEach((a, i) => {
    const p = `axes[${i}]`;
    if (axisIds.has(a.id)) add(`${p}.id`, `Eixo duplicado "${a.id}".`);
    axisIds.add(a.id);
    if (Math.abs(Math.hypot(...a.direction) - 1) > 1e-6) add(`${p}.direction`, `Direção do eixo ${a.id} não é unitária.`);

    const lim = a.limits?.value;
    if (lim && !(lim.min < lim.max)) add(`${p}.limits`, `Limites inválidos no eixo ${a.id}: min deve ser < max.`);
    if (a.home && !lim) add(`${p}.home`, `Home do eixo ${a.id} declarado sem curso documentado.`);
    if (a.home && lim && (a.home.value < lim.min || a.home.value > lim.max)) add(`${p}.home`, `Home do eixo ${a.id} fora do curso.`);
    a.referencePositions?.forEach((r, j) => {
      if (!lim) add(`${p}.referencePositions[${j}]`, `Posição "${r.id}" declarada sem curso documentado no eixo ${a.id}.`);
      else if (r.value < lim.min || r.value > lim.max) add(`${p}.referencePositions[${j}]`, `Posição "${r.id}" fora do curso do eixo ${a.id}.`);
    });

    const driven = byId.get(a.drivesComponentId);
    if (!driven) add(`${p}.drivesComponentId`, `Componente acionado inexistente "${a.drivesComponentId}".`);
    else if (driven.axisId !== a.id) add(`${p}.drivesComponentId`, `O componente "${driven.id}" não declara axisId=${a.id}.`);
  });

  def.components.forEach((c, i) => {
    const p = `components[${i}]`;
    if (c.motion === "moving") {
      if (!c.axisId) add(p, `Componente móvel "${c.id}" sem axisId.`);
      else if (!axisIds.has(c.axisId)) add(`${p}.axisId`, `Eixo inexistente "${c.axisId}".`);
    } else if (c.axisId) {
      add(`${p}.axisId`, `Componente fixo "${c.id}" não pode ter axisId.`);
    }
  });

  if (def.cad) {
    Object.entries(def.cad.nodeToComponentId).forEach(([node, compId]) => {
      if (!byId.has(compId)) add(`cad.nodeToComponentId.${node}`, `Componente inexistente "${compId}".`);
    });
  }

  return issues;
}

/** Item da lista de informação necessária (secção 11 do plano). */
export type DataGap = {
  /** Chave estável do item. */
  key:
    | "cad-file"
    | "architecture"
    | `travel-${string}`
    | "table-reference"
    | "spindle-center"
    | "table-size"
    | "work-envelope"
    | `mass-${string}`;
  label: string;
  /** `blocking`: impede a entrega indicada; `optional`: útil mas não bloqueia. */
  severity: "blocking" | "optional";
  /** Entrega que precisa deste dado. */
  neededBy: "EP-02" | "EP-04" | "EP-05" | "EP-07";
};

/** Lista a informação ainda em falta para avançar com uma integração real da máquina. */
export function getDataGaps(def: MachineDefinition): DataGap[] {
  const gaps: DataGap[] = [];
  if (!def.cad?.originalFile && !def.cad?.url) gaps.push({ key: "cad-file", label: "Ficheiro CAD original", severity: "blocking", neededBy: "EP-02" });
  if (def.architectureSource === undefined) gaps.push({ key: "architecture", label: "Arquitetura dos eixos confirmada", severity: "blocking", neededBy: "EP-04" });
  def.axes.forEach((a) => {
    if (!a.limits) gaps.push({ key: `travel-${a.id.toLowerCase()}`, label: `Curso do eixo ${a.id}`, severity: "blocking", neededBy: "EP-04" });
  });
  if (!def.references.tableReference) gaps.push({ key: "table-reference", label: "Posição de referência da mesa", severity: "blocking", neededBy: "EP-04" });
  if (!def.references.spindleCenter) gaps.push({ key: "spindle-center", label: "Referência do centro do spindle", severity: "blocking", neededBy: "EP-04" });
  if (!def.specs.tableSize) gaps.push({ key: "table-size", label: "Dimensões da mesa", severity: "blocking", neededBy: "EP-05" });
  if (!def.specs.workEnvelope) gaps.push({ key: "work-envelope", label: "Envelope de trabalho", severity: "blocking", neededBy: "EP-05" });
  def.components
    .filter((c) => c.motion === "moving" && !c.massKg)
    .forEach((c) => gaps.push({ key: `mass-${c.id}`, label: `Massa: ${c.name}`, severity: "optional", neededBy: "EP-07" }));
  return gaps;
}
