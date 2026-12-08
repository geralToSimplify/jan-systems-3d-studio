import type { MachineDefinition } from "../schemas/machine";
import { MachineRegistry } from "../registry/MachineRegistry";
import { buildMachine, type MachineRecord } from "./typologies";
import finetechSmv1060 from "../../data/machines/finetech-smv-1060-h3l-a.json";
import finetech1270 from "../../data/machines/finetech-1270-h3l.json";

/**
 * Catálogo de máquinas concretas (`src/data/machines/*.json`).
 * Cada registo indica a tipologia e só contém valores documentados;
 * o que falta é reportado por `getDataGaps`.
 */
export const machineRecords: MachineRecord[] = [finetechSmv1060, finetech1270] as unknown as MachineRecord[];

export const machineCatalog: MachineDefinition[] = machineRecords.map(buildMachine);

/** Registo por omissão da aplicação, pré-carregado com o catálogo. */
export function createDefaultRegistry(): MachineRegistry {
  const registry = new MachineRegistry();
  machineCatalog.forEach((m) => registry.register(m));
  return registry;
}

export const machineRegistry = createDefaultRegistry();
