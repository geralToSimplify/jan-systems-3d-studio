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
- Geometria procedural para HUMMCLAMP, módulo Zero-Point, palete e tombstone.
- Abertura simétrica ilustrativa da morsa e rotação conceptual do fuso.
- Vista explodida básica.
- Presets atmosféricos Clear, Rain, Snow e Fog.
- Controlos de intensidade, vento e elevação solar.
- Inspector de especificações e componentes.
- Exportação de resumo técnico em TXT.

## Importante — limitações de engenharia
Os modelos e valores incluídos são demonstradores conceptuais. Não são desenhos de fabrico, não comprovam tolerâncias, forças de aperto, segurança, compatibilidade ou cinemática real. Antes de utilização industrial, substituir/validar geometria, materiais, tratamentos, dimensões, interfaces e cálculos com documentação de engenharia.

## Preparação para CAD STEP
O navegador não importa STEP diretamente nesta versão. Fluxo recomendado:
1. Importar STEP num conversor CAD/server-side (por exemplo, OpenCascade).
2. Converter para GLB/glTF.
3. Guardar o GLB em `public/models/`.
4. Integrar `GLTFLoader` no `Scene.tsx` e associar IDs de componentes aos nós do modelo.
5. Manter a geometria procedural como fallback.

## Arquitetura sugerida para evolução
- `src/products.ts`: catálogo e metadados dos produtos.
- `src/Scene.tsx`: motor Three.js e construtores procedurais.
- `src/App.tsx`: interface, estados e fluxos de utilização.
- `src/types.ts`: contratos de dados.
- `public/models/`: modelos GLB aprovados.
- Próxima camada: API/backend, autenticação, base de dados de produtos, versionamento CAD, permissões e armazenamento de documentos.

## Próximas entregas recomendadas
1. Corrigir/validar a sincronização de seleção de componentes e highlighting.
2. Extrair construtores 3D para módulos separados por produto.
3. Implementar GLTFLoader com mapa de IDs CAD.
4. Adicionar cotas e secções técnicas.
5. Adicionar persistência de configurações e BOM exportável.
6. Implementar testes de performance e recuperação WebGL.
