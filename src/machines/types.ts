/**
 * EP-01 — Machine Registry: contratos de dados das máquinas CNC.
 *
 * Estes tipos descrevem a máquina de forma independente da geometria 3D.
 * A geometria (procedural ou CAD/GLB) é associada mais tarde (EP-02/EP-03)
 * através dos IDs estáveis definidos aqui.
 */

/** Versão do esquema de dados. Incrementar quando o contrato mudar de forma incompatível. */
export const MACHINE_SCHEMA_VERSION = 1 as const;

/** Unidade de comprimento canónica do registo: milímetros. */
export type Millimetres = number;

/**
 * Grau de confiança de um valor técnico.
 * - `verified`: confirmado em placa, manual ou documentação do fabricante.
 * - `nominal`: valor de catálogo do fabricante, ainda não confirmado na máquina concreta.
 * - `placeholder`: valor provisório para desenvolvimento — NÃO usar em propostas ou engenharia.
 */
export type DataConfidence = "verified" | "nominal" | "placeholder";

export type MachineType = "vmc" | "hmc" | "gantry" | "lathe" | "5-axis";

/** Eixos lineares suportados neste momento (EP-04 implementa X/Y/Z). Rotativos ficam reservados. */
export type LinearAxisId = "X" | "Y" | "Z";
export type RotaryAxisId = "A" | "B" | "C";
export type AxisId = LinearAxisId | RotaryAxisId;

export type Vec3 = readonly [number, number, number];

/** Limites de curso de um eixo, em coordenadas máquina (mm ou graus). */
export type AxisLimits = {
  min: number;
  max: number;
};

export type ReferencePosition = {
  /** ID estável dentro do eixo, p.ex. `home`, `tool-change`, `load`. */
  id: string;
  name: string;
  value: number;
};

export type MachineAxis = {
  id: AxisId;
  kind: "linear" | "rotary";
  /** Direção unitária do movimento positivo, no referencial da máquina. */
  direction: Vec3;
  limits: AxisLimits;
  /** Posição de referência (máquina em zero / home). Tem de estar dentro dos limites. */
  home: number;
  referencePositions: ReferencePosition[];
  /** Avanço rápido máximo em mm/min (linear) ou rpm (rotativo). */
  rapidFeed?: number;
  /** ID do componente que este eixo desloca. */
  drivesComponentId: string;
  confidence: DataConfidence;
};

export type ComponentRole =
  | "base"
  | "column"
  | "saddle"
  | "table"
  | "spindle-head"
  | "spindle"
  | "tool-changer"
  | "enclosure"
  | "other";

export type MachineComponent = {
  /** ID estável e legível (kebab-case), único dentro da máquina. Nunca reutilizar nem renomear. */
  id: string;
  name: string;
  role: ComponentRole;
  /** Componente pai na hierarquia estrutural/cinemática. `null` apenas para a raiz (base). */
  parentId: string | null;
  /** `fixed`: solidário com o pai. `moving`: deslocado por um eixo (`axisId`). */
  motion: "fixed" | "moving";
  axisId?: AxisId;
  description?: string;
};

export type Envelope = {
  x: Millimetres;
  y: Millimetres;
  z: Millimetres;
};

export type MachineLimits = {
  /** Dimensões úteis da mesa (comprimento × largura). */
  tableSize?: { length: Millimetres; width: Millimetres };
  /** Carga máxima admissível na mesa, em kg. */
  maxTableLoadKg?: number;
  /** Ranhuras em T: número × largura × passo. */
  tSlots?: { count: number; width: Millimetres; pitch: Millimetres };
  /** Distância nariz do fuso → mesa (mín./máx.). */
  spindleNoseToTable?: { min: Millimetres; max: Millimetres };
  spindleMaxRpm?: number;
  spindleTaper?: string;
  spindlePowerKw?: number;
  toolCapacity?: number;
  confidence: DataConfidence;
};

export type MachineDefinition = {
  schemaVersion: typeof MACHINE_SCHEMA_VERSION;
  /** ID estável global da máquina (kebab-case), p.ex. `finetech-smv-1060-h3l-a`. */
  id: string;
  manufacturer: string;
  model: string;
  type: MachineType;
  year?: number;
  controller?: string;
  axes: MachineAxis[];
  components: MachineComponent[];
  limits: MachineLimits;
  /** Ligação futura ao modelo CAD (EP-02). Opcional: o registo não depende da geometria. */
  cad?: {
    url: string;
    /** Nome do nó CAD → ID de componente (preenchido no EP-03). */
    nodeToComponentId: Record<string, string>;
  };
  notes?: string[];
};

/** Referência global e estável para um componente: `<machineId>/<componentId>`. */
export type ComponentRef = `${string}/${string}`;
