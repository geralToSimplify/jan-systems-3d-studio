import type { MachineDefinition } from "../schemas/machine";
import { MachineRegistry } from "../registry/MachineRegistry";
import finetechSmv1060 from "../../data/machines/finetech-smv-1060-h3l-a.json";
import finetech1270 from "../../data/machines/finetech-1270-h3l.json";

/**
 * Catálogo de máquinas. As definições vivem em JSON (`src/data/machines/`) e são
 * validadas ao registar.
 *
 * Convenção do referencial máquina (independente do Three.js):
 * - Unidades em mm; Z vertical (positivo para cima).
 * - `direction` é o deslocamento FÍSICO do componente para valores de eixo positivos.
 *
 * Só entram valores documentados; o que falta é reportado por `getDataGaps`.
 */
export const machineCatalog: MachineDefinition[] = [
  finetechSmv1060 as unknown as MachineDefinition,
  finetech1270 as unknown as MachineDefinition,
];

/** Registo por omissão da aplicação, pré-carregado com o catálogo. */
export function createDefaultRegistry(): MachineRegistry {
  const registry = new MachineRegistry();
  machineCatalog.forEach((m) => registry.register(m));
  return registry;
}

export const machineRegistry = createDefaultRegistry();
