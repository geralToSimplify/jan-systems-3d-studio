/**
 * EP-01 — Machine Registry: contratos de dados das máquinas CNC.
 *
 * Os tipos descrevem a máquina independentemente da geometria 3D.
 * A geometria (CAD/GLB) é associada mais tarde (EP-02/EP-03) através dos IDs estáveis.
 *
 * Regra: movimentos e limites NÃO são inventados. Qualquer valor que não conste
 * da documentação fica omitido e aparece no relatório de dados em falta.
 */

/** Versão do esquema de dados. Incrementar quando o contrato mudar de forma incompatível. */
export const MACHINE_SCHEMA_VERSION = 1 as const;

/** Unidade de comprimento canónica do registo: milímetros. */
export type Millimetres = number;

/**
 * Origem de um valor técnico.
 * - `verified`: confirmado na máquina concreta (placa, manual, medição).
 * - `documented`: catálogo ou ficha do fabricante, ainda não confirmado na máquina concreta.
 */
export type DataSource = "verified" | "documented";

export type SourcedValue<T> = {
  value: T;
  source: DataSource;
  /** Referência do documento (p.ex. "Manual Finetech, p. 12"). */
  reference?: string;
};

export type MachineType = "vmc" | "hmc" | "gantry" | "lathe" | "5-axis";

export type LinearAxisId = "X" | "Y" | "Z";
export type RotaryAxisId = "A" | "B" | "C";
export type AxisId = LinearAxisId | RotaryAxisId;

export type Vec3 = readonly [number, number, number];

export type AxisLimits = { min: number; max: number };

export type ReferencePosition = {
  /** ID estável dentro do eixo, p.ex. `home`, `tool-change`, `load`. */
  id: string;
  name: string;
  value: number;
};

export type MachineAxis = {
  id: AxisId;
  kind: "linear" | "rotary";
  /** Direção unitária do deslocamento FÍSICO do componente para valores de eixo positivos (referencial máquina, Z vertical). */
  direction: Vec3;
  /** ID do componente que este eixo desloca. */
  drivesComponentId: string;
  /** Curso em coordenadas máquina. Omitido enquanto não estiver documentado. */
  limits?: SourcedValue<AxisLimits>;
  /** Posição de referência (home). Tem de estar dentro do curso. */
  home?: SourcedValue<number>;
  referencePositions?: ReferencePosition[];
  /** Avanço rápido máximo em mm/min (linear) ou rpm (rotativo). */
  rapidFeed?: SourcedValue<number>;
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
  /** ID estável (kebab-case), único dentro da máquina. Nunca reutilizar nem renomear. */
  id: string;
  name: string;
  role: ComponentRole;
  /** Pai na hierarquia estrutural/cinemática. `null` apenas para a raiz. */
  parentId: string | null;
  /** `fixed`: solidário com o pai. `moving`: deslocado pelo eixo `axisId`. */
  motion: "fixed" | "moving";
  axisId?: AxisId;
  massKg?: SourcedValue<number>;
  description?: string;
};

export type Envelope = { x: Millimetres; y: Millimetres; z: Millimetres };

export type MachineSpecs = {
  tableSize?: SourcedValue<{ length: Millimetres; width: Millimetres }>;
  maxTableLoadKg?: SourcedValue<number>;
  tSlots?: SourcedValue<{ count: number; width: Millimetres; pitch: Millimetres }>;
  workEnvelope?: SourcedValue<Envelope>;
  spindleNoseToTable?: SourcedValue<{ min: Millimetres; max: Millimetres }>;
  spindleMaxRpm?: SourcedValue<number>;
  spindleTaper?: SourcedValue<string>;
  spindlePowerKw?: SourcedValue<number>;
  toolCapacity?: SourcedValue<number>;
};

/** Referências geométricas no referencial máquina, com todos os eixos em home. */
export type MachineReferences = {
  /** Ponto de referência da mesa (p.ex. centro da face superior). */
  tableReference?: SourcedValue<Vec3>;
  /** Centro do nariz do spindle. */
  spindleCenter?: SourcedValue<Vec3>;
};

export type MachineDefinition = {
  schemaVersion: typeof MACHINE_SCHEMA_VERSION;
  /** ID estável global (kebab-case), p.ex. `finetech-smv-1060-h3l-a`. */
  id: string;
  manufacturer: string;
  model: string;
  type: MachineType;
  year?: number;
  controller?: string;
  /** Origem da arquitetura de eixos/componentes descrita. */
  architectureSource?: DataSource;
  axes: MachineAxis[];
  components: MachineComponent[];
  specs: MachineSpecs;
  references: MachineReferences;
  /** Ligação ao modelo CAD (EP-02). Opcional: o registo não depende da geometria. */
  cad?: {
    originalFile?: string;
    url?: string;
    /** Nome do nó CAD → ID de componente (preenchido no EP-03). */
    nodeToComponentId: Record<string, string>;
  };
  notes?: string[];
};

/** Referência global e estável para um componente: `<machineId>/<componentId>`. */
export type ComponentRef = `${string}/${string}`;
