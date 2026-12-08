# JAN Systems — HUMMCLAMP 3D Studio

Aplicação web React + TypeScript + Three.js. MVP multi-produto para visualização e exploração técnica conceptual.

## Requisitos
- Node.js 20+
- npm

## Executar localmente
```bash
npm install
npm run dev
```
Abrir o endereço indicado pelo Vite (normalmente http://localhost:5173).

## Build
```bash
npm run build
npm run preview
```

## O que já está implementado
- Catálogo multi-produto com quatro famílias demonstradoras.
- Visualizador Three.js com órbita, zoom e câmaras predefinidas.
- Construtores procedurais separados para HUMMCLAMP, Zero-Point, palete e tombstone.
- Carregamento opcional de modelos glTF/GLB via `GLTFLoader`, com mapeamento de nós CAD para IDs de componentes e fallback procedural.
- Abertura simétrica ilustrativa da morsa e rotação conceptual do fuso.
- Vista explodida básica.
- Presets atmosféricos Clear, Rain, Snow e Fog.
- Controlos de intensidade, vento e elevação solar.
- Inspector de especificações e componentes.
- Exportação de resumo técnico em TXT.

## Importante — limitações de engenharia
Os modelos e valores incluídos são demonstradores conceptuais. Não são desenhos de fabrico, não comprovam tolerâncias, forças de aperto, segurança, compatibilidade ou cinemática real. Antes da utilização industrial, validar tudo com engenharia e documentação aprovada.

## Preparar um modelo CAD para carregamento
O navegador não importa STEP diretamente. Converta o STEP para GLB/glTF numa ferramenta CAD/server-side e guarde o ficheiro, por exemplo, em `public/models/`. O caminho público correspondente será `/models/nome-do-modelo.glb`.

Na definição do produto, configure `cadModel.url` e associe os nomes exatos dos nós exportados aos IDs já presentes em `components`:

```ts
{
  // restantes propriedades do produto...
  cadModel: {
    url: "/models/hummclamp.glb",
    nodeToComponentId: {
      "CAD_Base": "base",
      "CAD_Jaw_Left": "left-jaw",
      "CAD_Jaw_Right": "right-jaw",
      "CAD_Screw": "lead-screw"
    }
  }
}
```

O mapa usa o nome exato do nó glTF como chave e o ID estável do componente como valor. Os IDs são validados contra `components`; nomes inexistentes são reportados na consola. Um carregamento falhado ou um mapa sem malhas válidas mantém o modelo procedural visível como fallback. Sem `cadModel`, o produto continua totalmente procedural.

## Arquitetura
- `products.ts`: catálogo e metadados dos produtos.
- `Scene.tsx`: motor Three.js, seleção, highlighting e renderização.
- `scene-builders/context.ts`: materiais e contexto de construção partilhados.
- `scene-builders/{vise,zeroPoint,pallet,tombstone}.ts`: construtores por produto.
- `scene-builders/cadModel.ts`: carregamento GLTF e associação de IDs CAD.
- `public/models/`: modelos GLB aprovados (adicionar ao projeto quando disponíveis).
- `App.tsx`: interface, estado e fluxos de utilização.
- `types.ts`: contratos de dados.

## Próximas entregas recomendadas
1. Adicionar cotas e secções técnicas.
2. Adicionar persistência de configurações e BOM exportável.
3. Implementar testes de performance e recuperação WebGL.
