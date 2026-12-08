import type { AxisId, MachineAxis, MachineComponent, MachineReferenceKey, MachineSpecKey } from "./machine";

/**
 * Tipologia de máquina: arquitetura genérica (eixos + árvore de componentes) e
 * lista dos dados técnicos que cada máquina concreta desse tipo tem de documentar.
 * Não contém valores numéricos de cursos, mesas ou referências.
 */
export type MachineTypology = {
  /** ID estável (kebab-case), p.ex. `vmc-fixed-column`. */
  id: string;
  name: string;
  family: "fresagem" | "torneamento";
  description: string;
  /** Exemplos de aplicação, para ajudar a escolher a tipologia certa. */
  typicalUse: string[];
  /** Eixos sem limites: só identificação, direção e componente acionado. */
  axes: Pick<MachineAxis, "id" | "kind" | "direction" | "drivesComponentId">[];
  components: MachineComponent[];
  /** Especificações que cada máquina desta tipologia tem de documentar. */
  requiredSpecs: { key: MachineSpecKey; label: string; neededBy: "EP-05" | "EP-06" | "EP-07" }[];
  /** Referências geométricas exigidas pelo motor cinemático. */
  requiredReferences: { key: MachineReferenceKey; label: string }[];
};

/** Dados específicos de uma máquina concreta, por eixo. */
export type AxisData = Partial<Pick<MachineAxis, "limits" | "home" | "referencePositions" | "rapidFeed">>;
export type AxisDataMap = Partial<Record<AxisId, AxisData>>;
