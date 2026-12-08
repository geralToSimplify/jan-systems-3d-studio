# JAN Systems 3D Studio — Plano de implementação

Oito entregas, cada uma validada no fim antes de avançar para a seguinte.

| Entrega | Âmbito | Critério de aceitação | Estado |
|---|---|---|---|
| EP-01 | Machine Registry e estrutura de dados (crítica) | Uma máquina pode ser registada e consultada sem depender da geometria 3D | Em validação |
| EP-02 | CAD Import Pipeline (STEP/IGES/Parasolid → GLB, nomes, hierarquia, unidades, relatório) | Carregar uma máquina real e identificar os seus subconjuntos | Por iniciar |
| EP-03 | CAD Structure Mapper (nós CAD → IDs, fixos/móveis, referências, correção) | Selecionar um componente na árvore e destacá-lo no visualizador | Por iniciar |
| EP-04 | Kinematics Engine X/Y/Z (crítica) | Movimentar os três eixos de forma independente e reproduzível, dentro dos cursos | Por iniciar |
| EP-05 | Machine Workspace (envelope, mesa, referencial, limites, transparência/isolamento) | Visualizar o espaço de trabalho e a posição dos subconjuntos móveis | Por iniciar |
| EP-06 | JAN Systems Component Integration (ponto-zero, paletes, morsas, fixtures) | Montar um sistema JAN Systems na CNC e guardar a configuração | Por iniciar |
| EP-07 | Collision & Interference Engine | Identificar interferências geométricas em posições de teste conhecidas | Por iniciar |
| EP-08 | Engineering Export (BOM, relatório técnico, configuração, vistas) | Produzir um dossier de configuração da máquina e do setup | Por iniciar |

## Estrutura-alvo

A estrutura atual evolui gradualmente para esta arquitetura. As pastas só são criadas quando a entrega correspondente as usar.

```
src/
├── app/            (App.tsx, routes/)
├── components/     (machine/, assembly/, inspector/, controls/)
├── engine/         (core/, camera/, interaction/, animation/, collision/)
├── cad/            (import/, conversion/, mapping/, validation/)
├── machines/       (registry/, schemas/, definitions/, kinematics/)
├── products/       (zero-point/, pallets/, vises/, fixtures/, accessories/)
├── assembly/       (interfaces/, constraints/, setup/)
├── engineering/    (units/, validation/, export/)
└── data/           (machines/, products/)
public/models/      (machines/, products/)
```

## Tecnologias

| Necessidade | Tecnologia |
|---|---|
| Aplicação | React + TypeScript |
| Visualização 3D | Three.js |
| Formato de visualização | GLB / glTF |
| Conversão CAD | Open CASCADE ou exportação CAD |
| Importação de glTF | GLTFLoader |
| Transformações | Three.js Object3D / Matrix4 |
| Colisões iniciais | Three.js Box3 / BVH |
| Validação de geometria | Pipeline CAD antes da conversão |
| Testes | Vitest + Playwright |
| Persistência inicial | JSON e IndexedDB |
| Exportação técnica | PDF / CSV / JSON |

A deteção de colisões evolui de caixas envolventes para testes geométricos mais rigorosos. A verificação visual não substitui uma simulação CNC validada nem um sistema de prevenção de colisões certificado.

## EP-01 — Machine Registry

Implementado em `src/machines/` e `src/data/machines/` (sem dependências de Three.js nem do DOM):

- `machines/schemas/machine.ts` — `MachineDefinition`, `MachineAxis`, `MachineComponent`, `MachineSpecs`, `MachineReferences`. Cada valor técnico é `SourcedValue` com origem `verified` ou `documented` e referência ao documento.
- `machines/schemas/validate.ts` — `validateMachine()` (coerência estrutural) e `getDataGaps()` (informação em falta).
- `machines/registry/MachineRegistry.ts` — `register`, `get`/`require`, `list`, `getComponent`, `resolve("<máquina>/<componente>")`, `getRoot`, `getChildren`, `getPath`, `getAxisChain`, `getMovingComponents`, `getTree`, `getDataGaps`. Definições registadas ficam imutáveis.
- `machines/definitions/catalog.ts` — carrega e regista as definições JSON.
- `data/machines/*.json` — Finetech SMV-1060-H3L A e Finetech 1270 H3L.

### Regra: não inventar dados

Movimentos e limites só entram quando constam da documentação. Campos não documentados ficam omitidos e aparecem em `getDataGaps()`. A validação rejeita home ou posições de referência declaradas sem curso documentado.

Nas Finetech, apenas a estrutura de componentes está descrita, como hipótese VMC de coluna fixa (mesa X sobre sela Y; cabeçote Z), marcada como não confirmada.

### Informação necessária (EP-01/EP-02)

| Item | Necessário para | Finetech SMV-1060-H3L A |
|---|---|---|
| Modelo e fabricante | EP-01 | Registado |
| Ficheiro CAD original | EP-02 | Em falta |
| Arquitetura dos eixos | EP-04 | Hipótese por confirmar |
| Cursos X, Y, Z | EP-04 | Em falta |
| Posição de referência da mesa | EP-04 | Em falta |
| Referência do centro do spindle | EP-04 | Em falta |
| Dimensões da mesa | EP-05 | Em falta |
| Envelope de trabalho | EP-05 | Em falta |
| Massa dos subconjuntos | EP-07 (opcional) | Em falta |

### Convenções

- Unidades: mm. Referencial máquina com Z vertical. `direction` = deslocamento físico do componente para valor de eixo positivo.
- IDs de máquina e componente são estáveis: nunca renomear nem reutilizar; o EP-03 liga os nós CAD a estes IDs.

### Validação

`npm test` executa os testes (também correm no workflow antes do build). O critério de aceitação é verificado com uma máquina de teste fictícia, que existe apenas nos testes.
