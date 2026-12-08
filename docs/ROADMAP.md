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

## EP-01 — Machine Registry

Código em `src/machines/` (sem dependências de Three.js nem do DOM):

- `types.ts` — `MachineDefinition`, `MachineAxis`, `MachineComponent`, `MachineLimits`, `DataConfidence`.
- `validate.ts` — `validateMachine()`: IDs estáveis (kebab-case), unicidade, raiz única, pais existentes, ausência de ciclos, limites `min < max`, home e posições de referência dentro do curso, direções unitárias, coerência eixo ↔ componente, mapeamento CAD.
- `registry.ts` — `MachineRegistry`: `register`, `get`/`require`, `list`, `getComponent`, `resolve("<máquina>/<componente>")`, `getRoot`, `getChildren`, `getPath`, `getAxisChain`, `getMovingComponents`, `getTree`. Definições registadas ficam imutáveis.
- `catalog.ts` — catálogo inicial: Finetech SMV-1060-H3L A e Finetech 1270 H3L (estrutura VMC: base → sela (Y) → mesa (X); base → coluna → cabeçote (Z) → fuso).

### Convenções

- Unidades: mm. Referencial máquina com Z vertical. `direction` = deslocamento físico do componente para valor de eixo positivo.
- Coordenadas estilo Fanuc: home em 0, curso negativo.
- IDs de máquina e componente são estáveis: nunca renomear nem reutilizar; o EP-03 liga os nós CAD a estes IDs.
- `confidence`: `verified` / `nominal` / `placeholder`. Os cursos das Finetech estão como `placeholder` até confirmação na placa ou no manual.

### Validação

`npm test` executa os testes do registo (também correm no workflow antes do build).
