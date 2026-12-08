# PROMPT — Google AI Studio Build
Build and maintain the existing project "JAN Systems — HUMMCLAMP 3D Studio" as a React + TypeScript + Vite application using Three.js.

Primary goal:
Create a multi-product industrial 3D visualization and product exploration platform for JAN Systems. The first demonstration product is the HUMMCLAMP precision self-centering CNC vise. The architecture must support future products: zero-point clamping modules, pallets, modular plates, cubes/tombstones, fixtures and other CNC workholding products.

Core requirements:
1. Preserve the existing React + TypeScript + Vite architecture and Three.js renderer.
2. Keep the 3D viewport interactive: orbit, zoom, camera presets, responsive resize, controlled DPR, shadows and graceful WebGL context-loss handling.
3. HUMMCLAMP procedural model: base, synchronized left/right jaw carriages, jaw plates, central opposing-thread lead screw, fasteners and selectable component groups. Jaw travel must be driven by a configurable mechanical parameter set (thread lead, handedness, travel limits, zero position), not hardcoded visual guesses. Clearly mark all demo dimensions as unvalidated.
4. Exploded view must be independently controlled from jaw travel and use per-component assembly vectors.
5. Weather studio: Clear, Rain, Snow and Fog presets, intensity, wind and sun elevation. Weather affects environment only; preserve product materials.
6. Product catalog: use a data-driven product registry. Support product kinds vise, zero-point, pallet and tombstone. Every product includes product metadata, specs, component tree, model source and validation status.
7. Product inspector: select components in the scene and in the component tree; synchronize highlighting and display material, description, part number and validation status.
8. Technical panel: dimensions, materials, interface, revision, model status and warnings. Never invent validated engineering values.
9. CAD pipeline: add GLTFLoader support for GLB/glTF models. Do not claim browser-native STEP support. Provide a clear future adapter interface for STEP-to-GLB conversion and component-node mapping.
10. Export: generate a technical summary and BOM in CSV/JSON; PDF can be a later phase.
11. Accessibility and responsive UI: desktop-first industrial control dock, usable tablet/mobile fallback, keyboard shortcuts, visible focus states.
12. Performance: dispose geometries/materials/textures, avoid React re-rendering the render loop, cap DPR, support reduced particle count and handle context lost/restored.
13. Add tests for mechanical mapping, product schema, state transitions and export formatting.
14. Keep a prominent engineering disclaimer: procedural models and demo specs are for visualization only; not approved for manufacturing or safety-critical use until engineering validation.

Design:
Premium industrial product studio, graphite UI, orange accent (#EA580C), clear hierarchy, restrained typography, large 3D viewport, single bottom control dock, right technical inspector and left product catalog. Avoid clutter and floating cards over the model.

Do not remove existing functionality unless replaced with an equivalent or better implementation. Do not deploy/publish without explicit approval. At completion, run typecheck/build/tests and report exactly what passed, what remains incomplete, and any assumptions.
