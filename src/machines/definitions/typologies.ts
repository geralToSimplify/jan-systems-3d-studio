import { MACHINE_SCHEMA_VERSION, type MachineComponent, type MachineDefinition } from "../schemas/machine";
import type { AxisDataMap, MachineTypology } from "../schemas/typology";
import vmcFixedColumn from "../../data/machine-types/vmc-fixed-column.json";
import vmcMovingColumn from "../../data/machine-types/vmc-moving-column.json";
import hmc from "../../data/machine-types/hmc.json";
import gantryFixedBridge from "../../data/machine-types/gantry-fixed-bridge.json";
import fiveAxisTrunnion from "../../data/machine-types/5-axis-trunnion.json";
import lathe2Axis from "../../data/machine-types/lathe-2-axis.json";

/** Tipologias disponíveis. Os templates vivem em `src/data/machine-types/*.json`. */
export const machineTypologies: MachineTypology[] = [
  vmcFixedColumn,
  vmcMovingColumn,
  hmc,
  gantryFixedBridge,
  fiveAxisTrunnion,
  lathe2Axis,
] as unknown as MachineTypology[];

export function getTypology(id: string): MachineTypology | undefined {
  return machineTypologies.find((t) => t.id === id);
}

/**
 * Registo de uma máquina concreta: identificação + dados documentados.
 * A arquitetura (eixos e componentes) vem da tipologia.
 */
export type MachineRecord = Omit<MachineDefinition, "axes" | "components"> & {
  axisData?: AxisDataMap;
  /** Dados por componente (p.ex. massa), indexados pelo ID estável. */
  componentData?: Record<string, Pick<MachineComponent, "massKg">>;
};

/** Constrói a definição completa de uma máquina a partir da tipologia e dos dados documentados. */
export function buildMachine(record: MachineRecord): MachineDefinition {
  const typology = getTypology(record.typologyId);
  if (!typology) throw new Error(`Tipologia desconhecida "${record.typologyId}" na máquina "${record.id}".`);
  const { axisData = {}, componentData = {}, ...identity } = record;

  const unknownAxes = Object.keys(axisData).filter((id) => !typology.axes.some((a) => a.id === id));
  if (unknownAxes.length) throw new Error(`Eixos ${unknownAxes.join(", ")} não existem na tipologia "${typology.id}".`);
  const unknownComponents = Object.keys(componentData).filter((id) => !typology.components.some((c) => c.id === id));
  if (unknownComponents.length) throw new Error(`Componentes ${unknownComponents.join(", ")} não existem na tipologia "${typology.id}".`);

  return {
    ...identity,
    schemaVersion: MACHINE_SCHEMA_VERSION,
    axes: typology.axes.map((a) => ({ ...structuredClone(a), ...structuredClone(axisData[a.id] ?? {}) })),
    components: typology.components.map((c) => ({ ...structuredClone(c), ...structuredClone(componentData[c.id] ?? {}) })),
  };
}

/** Cria uma máquina nova só com identificação, pronta a receber dados documentados. */
export function createMachineFromTypology(
  typologyId: string,
  identity: { id: string; manufacturer: string; model: string; year?: number },
): MachineDefinition {
  return buildMachine({ schemaVersion: MACHINE_SCHEMA_VERSION, typologyId, specs: {}, references: {}, ...identity });
}
