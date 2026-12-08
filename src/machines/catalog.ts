import { MACHINE_SCHEMA_VERSION, type MachineAxis, type MachineComponent, type MachineDefinition } from "./types";
import { MachineRegistry } from "./registry";

/**
 * Convenção do referencial máquina (independente do Three.js):
 * - Z vertical (positivo para cima), X longitudinal da mesa, Y transversal (positivo para a coluna).
 * - `direction` é o deslocamento FÍSICO do componente para um valor de eixo positivo.
 *   Num centro vertical, a mesa move-se em sentido oposto ao movimento relativo da ferramenta.
 * - Coordenadas máquina estilo Fanuc: home em 0, curso em negativo.
 */

/** Estrutura cinemática típica de um centro de maquinação vertical (VMC) de coluna fixa. */
function vmcComponents(): MachineComponent[] {
  return [
    { id: "base", name: "Base / barramento", role: "base", parentId: null, motion: "fixed", description: "Estrutura de referência da máquina." },
    { id: "saddle", name: "Carro transversal (sela)", role: "saddle", parentId: "base", motion: "moving", axisId: "Y", description: "Desliza nas guias da base no eixo Y." },
    { id: "table", name: "Mesa", role: "table", parentId: "saddle", motion: "moving", axisId: "X", description: "Desliza sobre a sela no eixo X; recebe os sistemas de fixação." },
    { id: "column", name: "Coluna", role: "column", parentId: "base", motion: "fixed", description: "Estrutura vertical solidária com a base." },
    { id: "spindle-head", name: "Cabeçote", role: "spindle-head", parentId: "column", motion: "moving", axisId: "Z", description: "Desliza na coluna no eixo Z." },
    { id: "spindle", name: "Árvore / fuso principal", role: "spindle", parentId: "spindle-head", motion: "fixed", description: "Nariz do fuso e cone porta-ferramentas." },
    { id: "tool-changer", name: "Trocador de ferramentas", role: "tool-changer", parentId: "column", motion: "fixed", description: "Magazine ATC." },
    { id: "enclosure", name: "Carenagem", role: "enclosure", parentId: "base", motion: "fixed", description: "Proteção exterior." },
  ];
}

function vmcAxes(travel: { x: number; y: number; z: number }, confidence: MachineAxis["confidence"]): MachineAxis[] {
  return [
    {
      id: "X", kind: "linear", direction: [-1, 0, 0], limits: { min: -travel.x, max: 0 }, home: 0,
      referencePositions: [{ id: "home", name: "Referência máquina", value: 0 }, { id: "load", name: "Carga/descarga", value: -travel.x / 2 }],
      drivesComponentId: "table", confidence,
    },
    {
      id: "Y", kind: "linear", direction: [0, -1, 0], limits: { min: -travel.y, max: 0 }, home: 0,
      referencePositions: [{ id: "home", name: "Referência máquina", value: 0 }, { id: "load", name: "Carga/descarga", value: -travel.y }],
      drivesComponentId: "saddle", confidence,
    },
    {
      id: "Z", kind: "linear", direction: [0, 0, 1], limits: { min: -travel.z, max: 0 }, home: 0,
      referencePositions: [{ id: "home", name: "Referência máquina", value: 0 }, { id: "tool-change", name: "Troca de ferramenta", value: 0 }],
      drivesComponentId: "spindle-head", confidence,
    },
  ];
}

const PLACEHOLDER_NOTE = "Cursos provisórios para desenvolvimento (classe da máquina). Confirmar na placa/manual antes de uso técnico ou comercial.";

export const machineCatalog: MachineDefinition[] = [
  {
    schemaVersion: MACHINE_SCHEMA_VERSION,
    id: "finetech-smv-1060-h3l-a",
    manufacturer: "Finetech",
    model: "SMV-1060-H3L A",
    type: "vmc",
    year: 2017,
    axes: vmcAxes({ x: 1000, y: 600, z: 600 }, "placeholder"),
    components: vmcComponents(),
    limits: { confidence: "placeholder" },
    notes: [PLACEHOLDER_NOTE, "Em falta: dimensões da mesa, carga admissível, potência do fuso."],
  },
  {
    schemaVersion: MACHINE_SCHEMA_VERSION,
    id: "finetech-1270-h3l",
    manufacturer: "Finetech",
    model: "1270 H3L",
    type: "vmc",
    axes: vmcAxes({ x: 1200, y: 700, z: 600 }, "placeholder"),
    components: vmcComponents(),
    limits: { confidence: "placeholder" },
    notes: [PLACEHOLDER_NOTE],
  },
];

/** Registo por omissão da aplicação, pré-carregado com o catálogo. */
export function createDefaultRegistry(): MachineRegistry {
  const registry = new MachineRegistry();
  machineCatalog.forEach((m) => registry.register(m));
  return registry;
}

export const machineRegistry = createDefaultRegistry();
