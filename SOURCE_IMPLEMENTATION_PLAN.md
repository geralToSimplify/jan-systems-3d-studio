# Interactive 3D HUMMCLAMP Vise & Weather Studio

A full-bleed interactive 3D product showcase featuring a procedurally crafted **HUMMCLAMP CNC precision vise** mounted on an industrial steel workbench beneath an open sky, complete with articulated lead-screw clamping, an exploded assembly inspector, and real-time atmospheric weather controls.

---

### User Review & Critical Decisions

> [!IMPORTANT] All core interaction, environment, and weather scope decisions have been aligned from your answers and are reflected in the architecture below.

- **Confirmed Decision 1 — Mechanical Interactions**: Supports both **synchronized jaw clamping** (via rotating central Acme lead screw and opposing jaw carriages) and a smooth **exploded assembly view** with interactive part inspection.
- **Confirmed Decision 2 — Staging Environment**: Staged on a grounded **industrial steel workbench under an open sky**, surrounded by a continuous procedural sky dome and horizon-matched atmospheric fog.
- **Confirmed Decision 3 — Weather & Atmosphere Controls**: Provides **quick weather presets** (`Clear`, `Rain`, `Snow`, `Fog`) alongside continuous **Intensity**, **Wind**, and **Sun Angle** sliders.
- **Confirmed Decision 4 — Surface Finish Posture**: Keeps the precision vise's anodized, brushed steel, and engraved materials **clean and crisp**, focusing weather effects on surrounding precipitation, wind motion, sky color, fog density, and directional sunlight.

---

### 1. Overview & Core Concept

- **What It Does**: Users orbit, zoom, and inspect a detailed multi-part 3D model of the HUMMCLAMP self-centering CNC vise on a heavy steel workbench. They can open/close the jaws by turning the lead screw, separate the mechanical sub-assemblies in an exploded view, jump between calibrated camera angles, and transform the outdoor atmosphere with live rain, snow, fog, wind, and sun-angle controls.
- **Target Audience / Persona**: Industrial designers, mechanical engineers, machinists, and product showcase visitors evaluating both mechanical tolerances and 3D lighting behavior across outdoor atmospheric conditions.
- **Key Value**: Delivers tactile CAD-grade mechanical articulation alongside responsive outdoor weather cinematography inside a single unobstructed, high-framerate 3D viewport.

---

### 2. User Experience & Visual Design

- **Key User Flows**:
  1. **Immediate Inspection (Zero-State)**: Opens directly to a full-bleed `100vw × 100vh` 3D viewport with the HUMMCLAMP vise seated flush on an industrial T-slot steel workbench under clear daylight. Smooth damped `OrbitControls` let the user drag to orbit and scroll to zoom immediately.
  2. **Mechanical Manipulation**: Using the **Mechanics** controls in the bottom dock (or by clicking parts directly in 3D), the user slides the **Jaw Opening** control to watch the hex drive nut and threaded Acme lead screw rotate while both precision jaws glide symmetrically along the base ways. Toggling or sliding **Exploded View** smoothly separates the base, jaws, serrated plates, fasteners, and lead screw along their assembly axes, with hover/click callouts identifying each component.
  3. **Weather & Lighting Choreography**: Switching to **Weather** lets the user select `Clear`, `Rain`, `Snow`, or `Fog` presets, then fine-tune **Intensity**, **Wind**, and **Sun Angle**. Sky gradients, directional sun position/color temperature, hemisphere fill, exponential horizon fog, and GPU-friendly precipitation particles transition smoothly via exponential damping.
  4. **Cinema / Unobstructed View**: Clicking **Hide Controls** (or pressing `H`) slides the bottom dock cleanly off-screen for full-viewport inspection and clean visual framing.

- **Visual Identity & Theme**:
  - *Aesthetic Direction*: Precision industrial showcase—clean dark graphite HUD over a bright-to-moody open-air workshop atmosphere that lets the brushed stainless steel, matte black anodized aluminum, and signature orange HUMMCLAMP branding stand out.
  - *Color Palette & Mood*:
    - `--background`: Dynamic open-sky horizon (`#DDE6F0` clear daylight, `#6E7B88` overcast rain, `#BAC6D4` crisp snow, `#CBD3DA` dense fog).
    - `--surface`: Solid/high-opacity dark graphite dock (`rgba(18, 20, 24, 0.92)`) with subtle hairline border (`rgba(255, 255, 255, 0.12)`)—using solid/translucent `rgba` surfaces without `backdrop-filter` over WebGL to avoid compositing stalls.
    - `--foreground`: Crisp `#F4F5F7` primary text and `#9CA3AF` secondary labels.
    - `--accent`: Signature HUMMCLAMP safety orange (`#EA580C` / `#F97316`) used strictly for active presets, slider thumbs, and primary focus rings.
  - *Typography & Hierarchy*: `Plus Jakarta Sans` for clean geometric titles and UI labels paired with `JetBrains Mono` (`tabular-nums`) for millimeter jaw opening readouts, wind speed, and sun elevation angles.
  - *Component Styling & Layout*:
    - **Top-Left Title Block**: Minimal unboxed typographic mark (`HUMMCLAMP` + quiet subtitle `Precision 5-Axis Vise`) with zero pill capsules, zero status dots, and zero mechanical code prefixes.
    - **Single Collapsible Bottom Dock**: All mechanical, camera, and weather controls live inside one compact horizontal bottom-center dock (`<= 15%` viewport height) with a clean `Mechanics | Weather` mode switch, compact inline camera preset buttons, and a `Hide Controls` collapse tab. No floating side cards occluding the center viewport.

- **Interactive Feedback & Motion**:
  - Camera presets (`3/4 Hero`, `Front Screw`, `Side Scale`, `Top Jaw`), jaw travel, exploded offsets, and weather transitions interpolate smoothly via frame-rate-independent exponential damping (`THREE.MathUtils.damp`), cancelling scripted camera motion immediately on user drag.
  - Clicking or hovering a vise sub-assembly highlights its subtle edge/emissive state and displays a compact component name & material specification badge in the dock header.

---

### 3. Key Product Decisions & Trade-Offs

- **Decision 1 — 100% Procedural Geometry & Canvas Textures vs. External Asset Files**
  - *Chosen Approach*: Build the entire HUMMCLAMP vise, its millimeter ruler scale, hummingbird emblem, brushed metal grain, hex fasteners, and Acme screw threads procedurally in Three.js (`ExtrudeGeometry` with bevels, `LatheGeometry`, `InstancedMesh`, and high-anisotropy `CanvasTexture` decals).
  - *Why*: Eliminates external network/404 risks, keeps mechanical jaw motion and exploded-view kinematics exact to millimeter tolerances, and matches the reference photo's proportions and orange/charcoal/brushed-steel finish.
  - *Alternatives Considered*: Loading a static `.glb` model, which would prevent crisp procedural millimeter scale markings and parametric lead-screw articulation without external rigging.

- **Decision 2 — Isolated Canvas Ref & Render Loop Architecture**
  - *Chosen Approach*: Mount the WebGL `<canvas>` inside an isolated container `ref` managed outside React re-renders, paired with `RoomEnvironment` PMREM reflections, `ACESFilmicToneMapping`, software-WebGL pacing detection (`isSoftwareGl`), and pre-allocated scratch vectors inside `requestAnimationFrame`.
  - *Why*: Guarantees smooth 60fps orbit, mechanical damping, and weather particle simulation without React state updates tearing down WebGL state or causing frame hitches.
  - *Alternatives Considered*: Declarative React-Three-Fiber wrappers, which add unnecessary abstraction and risk unnecessary dependency/version friction with React 19.

- **Decision 3 — Clean Vise Surfaces with Rich Surrounding Atmosphere**
  - *Chosen Approach*: Keep the vise's PBR materials clean (brushed stainless steel with anisotropic highlights, matte anodized charcoal base, machined screw threads) while driving dynamic rain streaks, drifting snow flakes, wind tilt, fog depth, sky dome shaders, and sun elevation lighting around the workbench.
  - *Why*: Directly honors your preference to preserve the clarity of the HUMMCLAMP product finish while still delivering unmistakable, dramatic weather controls.

---

### 4. Technical Architecture & Data Strategy *(Technical Reference)*

- **Architecture & Component Diagram**:

```
┌─────────────────────────────────────────────────────────────────────────┐
│                          Application Root                               │
│  Holds UI state (Mechanics / Weather / Camera / Selected Part / HUD)    │
└───────────────┬─────────────────────────────────────────┬───────────────┘
                │ Props & Callbacks                       │ Mutable State Ref
                ▼                                         ▼
┌───────────────────────────────┐         ┌───────────────────────────────┐
│     Floating Viewport HUD     │         │    3D WebGL Viewport Host     │
│  - Top-Left Minimal Brand     │         │  - Isolated <div ref> Mount   │
│  - Part Spec Callout (Active) │         │  - WebGL Context Lost Guard   │
│  - Collapsible Bottom Dock:   │         │  - ResizeObserver / DPR Cap   │
│    • Mechanics Tab (Jaw/Exp.) │         └───────────────┬───────────────┘
│    • Weather Tab (Presets/    │                         │
│      Intensity/Wind/Sun)      │                         ▼
│    • Camera Presets & Hide    │         ┌───────────────────────────────┐
└───────────────────────────────┘         │     Three.js Scene Engine     │
                                          │                               │
  ┌───────────────────────────────────────┼───────────────────────────────┤
  │                                       │                               │
  ▼                                       ▼                               ▼
┌─────────────────────┐   ┌─────────────────────────────┐   ┌─────────────────────────┐
│  HUMMCLAMP Vise     │   │  Industrial Workbench & Sky │   │  Weather & Lighting Rig │
│  Composite Assembly │   │                             │   │                         │
│  - Anodized Base    │   │  - Brushed Steel Bench Top  │   │  - Sun Key Light (Cast) │
│    + MM Scale Decal │   │  - Machined T-Slot Channels │   │  - Cool Hemisphere Fill │
│    + Orange Emblem  │   │  - Heavy Steel Frame & Legs │   │  - Rim / Softbox Accent │
│  - Moving Left/Right│   │  - Soft Contact Shadow      │   │  - Horizon FogExp2      │
│    Jaw Carriages    │   │  - Procedural Sky Dome      │   │  - Rain Streaks System  │
│  - Serrated Top     │   │    Shader (Sun + Weather)   │   │  - Swirling Snow System │
│    Jaw Plates +     │   └─────────────────────────────┘   └─────────────────────────┘
│    Socket Cap Screws│
│  - Rotating Acme    │
│    Lead Screw + Hex │
│  - T-Slot Clamps    │
└─────────────────────┘
```

- **Data Model & State**:
  - **Mechanical State**:
    - `jawOpeningMm` (`0` to `160` mm): Synchronizes symmetric inward/outward translation of both jaw assemblies and proportional helical rotation of the central lead screw (`angle = travel * pitchFactor`).
    - `explodedFactor` (`0` to `1`): Smoothly offsets each sub-assembly along its mechanical disassembly vector (top jaw plates lift `+Y`, socket screws lift further `+Y`, carriages slide outward `±X`, lead screw slides forward `+Z` / `-Z`, base stays anchored).
    - `selectedPartId`: Optional identifier (`base`, `left-jaw`, `right-jaw`, `jaw-plates`, `lead-screw`, `fasteners`) updated via throttled pointer hover/click raycasting on a dedicated layer.
  - **Weather & Atmosphere State**:
    - `preset`: `'clear' | 'rain' | 'snow' | 'fog'`
    - `intensity`: `0` to `1` (scales particle visibility/density, rain/snow velocity, and fog thickness)
    - `windSpeed`: `0` to `1` (controls lateral drift angle for rain streaks and horizontal turbulence/swirl for snowflakes)
    - `sunElevation`: `5°` to `85°` (positions the warm directional key light, updates shadow length/angle, and modulates sky dome gradient + color temperature)
  - **Camera & HUD State**:
    - `cameraPreset`: `'hero' | 'screw' | 'scale' | 'top'`
    - `dockCollapsed`: `boolean` (toggled via button or `H` key)
    - `activeTab`: `'mechanics' | 'weather'`

- **Interactive Component & State Mapping**:
  - **Dock Sliders & Presets → Three.js Engine**: React updates pass into a stable mutable target ref inside the Three.js scene controller so the `requestAnimationFrame` loop smoothly damps current mechanical, weather, and camera values toward targets without re-creating geometries or interrupting orbit inertia.
  - **3D Raycasting → Spec Callout**: Clicking or hovering any vise sub-assembly raycasts against tagged vise groups and surfaces clean component metadata (e.g., `Hardened Serrated Jaw Plates · 58 HRC Tool Steel`) in the dock header without blocking the canvas.
  - **Dependency Plan**: Install `three` and `@types/three` in a single package installation call once the plan is approved, keeping all textures, shaders, and geometry procedural with zero external network asset dependencies.
