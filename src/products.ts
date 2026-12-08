import type { Product } from "./types";

export const products: Product[] = [
  {
    id: "hummclamp-v1", name: "HUMMCLAMP", family: "Morsas CNC",
    kind: "vise", subtitle: "Precision 5-Axis Self-Centering Vise",
    status: "DEMO", dimensions: "Modelo conceptual · dimensões por validar",
    material: "Aço / alumínio anodizado — hipótese visual",
    components: [
      { id: "base", name: "Base / corpo", material: "Aço ferramenta ou liga de alta resistência", description: "Estrutura principal com guias de deslizamento." },
      { id: "left-jaw", name: "Maxila esquerda", material: "Aço temperado", description: "Carro móvel sincronizado pelo fuso." },
      { id: "right-jaw", name: "Maxila direita", material: "Aço temperado", description: "Carro móvel sincronizado pelo fuso." },
      { id: "lead-screw", name: "Fuso central", material: "Aço ligado", description: "Acionamento conceptual com roscas opostas." },
      { id: "jaw-plates", name: "Mordentes", material: "Aço tratado", description: "Superfícies de contacto substituíveis." },
      { id: "fasteners", name: "Parafusos", material: "Classe 12.9 (hipótese)", description: "Fixação dos subconjuntos." }
    ],
    specs: [
      { label: "Abertura representada", value: "0–160 mm (demo)" },
      { label: "Centragem", value: "Simétrica — cinemática ilustrativa" },
      { label: "Eixos", value: "Aplicação 3/4/5 eixos a validar" },
      { label: "Modelo", value: "Procedural 3D" }
    ]
  },
  {
    id: "jan-zp-96", name: "JAN ZP-96", family: "Zero-Point",
    kind: "zero-point", subtitle: "Módulo de fixação de ponto-zero",
    status: "DEMO", dimensions: "Envelope ilustrativo · sem cotas de fabrico",
    material: "Corpo metálico e elementos de contacto endurecidos (conceito)",
    components: [
      { id: "zp-body", name: "Corpo receptor", material: "Aço ligado", description: "Módulo de receção conceptual." },
      { id: "zp-ring", name: "Anel de centragem", material: "Aço tratado", description: "Referência geométrica ilustrativa." },
      { id: "zp-pull", name: "Pino de tração", material: "Aço cementado", description: "Elemento de interface conceptual." }
    ],
    specs: [
      { label: "Grelha", value: "96 mm — referência de família" },
      { label: "Acionamento", value: "Configuração por definir" },
      { label: "Compatibilidade", value: "Não validada" }
    ]
  },
  {
    id: "jan-pallet-400", name: "JAN PALLET 400", family: "Paletes",
    kind: "pallet", subtitle: "Palete modular de preparação",
    status: "DEMO", dimensions: "400 × 400 mm — envelope ilustrativo",
    material: "Alumínio ou aço — seleção por aplicação",
    components: [
      { id: "pallet-plate", name: "Placa de palete", material: "Alumínio / aço", description: "Placa base com padrão de montagem." },
      { id: "pallet-pins", name: "Pinos de tração", material: "Aço tratado", description: "Interfaces inferiores ilustrativas." }
    ],
    specs: [
      { label: "Dimensão nominal", value: "400 × 400 mm (demo)" },
      { label: "Interface", value: "Zero-Point conceptual" },
      { label: "Aplicação", value: "Preparação offline" }
    ]
  },
  {
    id: "jan-tombstone-500", name: "JAN CUBE 500", family: "Cubes / Tombstones",
    kind: "tombstone", subtitle: "Cubo modular para maquinação multi-face",
    status: "DEMO", dimensions: "500 mm — envelope ilustrativo",
    material: "Alumínio 7075-T6 ou aço — conforme cálculo",
    components: [
      { id: "cube-body", name: "Corpo do cube", material: "Alumínio / aço", description: "Estrutura vertical multi-face." },
      { id: "cube-grid", name: "Interfaces de montagem", material: "Conforme configuração", description: "Grelhas de montagem conceptuais." }
    ],
    specs: [
      { label: "Altura de referência", value: "500 mm (demo)" },
      { label: "Faces utilizáveis", value: "4" },
      { label: "Aplicação", value: "Centros horizontais / 4 eixos" }
    ]
  }
];
