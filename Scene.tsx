import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { Product } from "./types";

type Props = {
  product: Product;
  jawOpening: number;
  exploded: number;
  weather: "clear" | "rain" | "snow" | "fog";
  intensity: number;
  wind: number;
  sunElevation: number;
  cameraPreset: string;
  selectedPart: string | null;
  onSelectPart: (id: string | null) => void;
};

type SceneApi = { update: (next: Props) => void; dispose: () => void };
type SelectableMaterial = THREE.Material & { emissive?: THREE.Color; emissiveIntensity?: number };

const ACCENT = new THREE.Color("#f26a21");

export default function Scene(props: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<SceneApi | null>(null);

  useEffect(() => {
    const host = mountRef.current;
    if (!host) return;

    let current = props;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#9aa9b8");
    scene.fog = new THREE.FogExp2("#aab7c4", 0.003);

    const width = Math.max(host.clientWidth, 1);
    const height = Math.max(host.clientHeight, 1);
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 150);
    camera.position.set(7.5, 5.5, 8.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    host.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.target.set(0, 0.8, 0);
    controls.minDistance = 4;
    controls.maxDistance = 22;
    controls.maxPolarAngle = Math.PI * 0.48;

    scene.add(new THREE.HemisphereLight("#e7f1ff", "#343b43", 2));
    const sun = new THREE.DirectionalLight("#fff1d7", 3.2);
    sun.position.set(6, 10, 5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    scene.add(sun);
    const fill = new THREE.DirectionalLight("#9eb9d8", 1.2);
    fill.position.set(-7, 4, -4);
    scene.add(fill);

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(200, 200),
      new THREE.MeshStandardMaterial({ color: "#4b545d", metalness: 0.72, roughness: 0.55 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.02;
    ground.receiveShadow = true;
    scene.add(ground);
    const grid = new THREE.GridHelper(40, 40, "#77828c", "#68737d");
    grid.position.y = 0.002;
    for (const material of Array.isArray(grid.material) ? grid.material : [grid.material]) {
      material.transparent = true;
      material.opacity = 0.25;
    }
    scene.add(grid);

    const bench = new THREE.Group();
    scene.add(bench);
    const steel = new THREE.MeshStandardMaterial({ color: "#343c45", metalness: 0.8, roughness: 0.36 });
    const benchTop = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.28, 5.2), steel);
    benchTop.position.y = 0.9;
    benchTop.castShadow = true;
    benchTop.receiveShadow = true;
    bench.add(benchTop);
    for (const x of [-3, 3]) for (const z of [-2.1, 2.1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.8, 0.25), steel);
      leg.position.set(x, -0.05, z);
      leg.castShadow = true;
      bench.add(leg);
    }

    const productRoot = new THREE.Group();
    scene.add(productRoot);
    const selectable: THREE.Mesh[] = [];
    const dynamic: Record<string, THREE.Object3D> = {};
    const materials = {
      dark: new THREE.MeshStandardMaterial({ color: "#20262d", metalness: 0.75, roughness: 0.28 }),
      orange: new THREE.MeshStandardMaterial({ color: "#f26a21", metalness: 0.35, roughness: 0.32 }),
      silver: new THREE.MeshStandardMaterial({ color: "#aeb8c2", metalness: 0.85, roughness: 0.24 }),
      steelBlue: new THREE.MeshStandardMaterial({ color: "#56616d", metalness: 0.8, roughness: 0.3 }),
    };

    function addMesh(
      parent: THREE.Object3D,
      geometry: THREE.BufferGeometry,
      material: THREE.Material,
      componentId: string,
      position: [number, number, number] = [0, 0, 0],
    ) {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(...position);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData.componentId = componentId;
      parent.add(mesh);
      selectable.push(mesh);
      return mesh;
    }

    function addBox(parent: THREE.Object3D, id: string, size: [number, number, number], position: [number, number, number], material: THREE.Material) {
      return addMesh(parent, new THREE.BoxGeometry(...size), material, id, position);
    }

    let screw: THREE.Group | null = null;
    if (props.product.kind === "vise") {
      const base = new THREE.Group();
      base.name = "base";
      productRoot.add(base);
      dynamic.base = base;
      addBox(base, "base", [4.8, 0.55, 1.65], [0, 1.25, 0], materials.dark);
      addBox(base, "base", [4.35, 0.12, 1.15], [0, 1.59, 0], materials.steelBlue);
      for (const x of [-1.65, -0.95, -0.25, 0.45, 1.15, 1.85]) addBox(base, "base", [0.035, 0.012, 1.05], [x, 1.66, 0], materials.silver);
      for (const x of [-1.8, 1.8]) addBox(base, "base", [0.28, 0.2, 1.72], [x, 1.05, 0], materials.orange);

      const left = new THREE.Group();
      left.name = "left-jaw";
      productRoot.add(left);
      dynamic["left-jaw"] = left;
      addBox(left, "left-jaw", [0.85, 0.75, 1.55], [-1.15, 1.92, 0], materials.dark);
      addBox(left, "jaw-plates", [0.16, 0.52, 1.58], [-0.66, 2.1, 0], materials.silver);
      addBox(left, "jaw-plates", [0.11, 0.07, 1.6], [-0.66, 2.39, 0], materials.orange);

      const right = new THREE.Group();
      right.name = "right-jaw";
      productRoot.add(right);
      dynamic["right-jaw"] = right;
      addBox(right, "right-jaw", [0.85, 0.75, 1.55], [1.15, 1.92, 0], materials.dark);
      addBox(right, "jaw-plates", [0.16, 0.52, 1.58], [0.66, 2.1, 0], materials.silver);
      addBox(right, "jaw-plates", [0.11, 0.07, 1.6], [0.66, 2.39, 0], materials.orange);

      screw = new THREE.Group();
      screw.name = "lead-screw";
      screw.position.set(0, 1.83, 0);
      productRoot.add(screw);
      dynamic["lead-screw"] = screw;
      const shaft = addMesh(screw, new THREE.CylinderGeometry(0.13, 0.13, 3.55, 32), materials.silver, "lead-screw");
      shaft.rotation.z = Math.PI / 2;
      for (let i = 0; i < 32; i++) {
        const ring = addMesh(screw, new THREE.TorusGeometry(0.145, 0.025, 6, 16), materials.orange, "lead-screw", [-1.65 + i * 0.106, 0, 0]);
        ring.rotation.y = Math.PI / 2;
      }
      const nut = addMesh(screw, new THREE.CylinderGeometry(0.24, 0.24, 0.5, 6), materials.orange, "lead-screw");
      nut.rotation.z = Math.PI / 2;
      for (const x of [-1.8, 1.8]) {
        const handle = addMesh(productRoot, new THREE.CylinderGeometry(0.07, 0.07, 0.45, 16), materials.silver, "fasteners", [x, 1.95, 0.8]);
        handle.rotation.x = Math.PI / 2;
      }
      for (const x of [-2, 2]) for (const z of [-0.55, 0.55]) {
        addMesh(productRoot, new THREE.CylinderGeometry(0.08, 0.08, 0.08, 16), materials.silver, "fasteners", [x, 1.59, z]);
      }
      addMesh(productRoot, new THREE.BoxGeometry(0.75, 0.018, 0.018), materials.orange, "base", [0, 1.54, 0.84]);
    } else if (props.product.kind === "zero-point") {
      const body = new THREE.Group();
      body.name = "zp-body";
      productRoot.add(body);
      dynamic["zp-body"] = body;
      addMesh(body, new THREE.CylinderGeometry(1.05, 1.05, 0.48, 64), materials.dark, "zp-body", [0, 1.25, 0]);
      addMesh(body, new THREE.CylinderGeometry(0.78, 0.78, 0.08, 64), materials.silver, "zp-ring", [0, 1.52, 0]);
      addMesh(body, new THREE.CylinderGeometry(0.35, 0.35, 0.42, 48), materials.orange, "zp-pull", [0, 1.77, 0]);
      addMesh(body, new THREE.CylinderGeometry(0.16, 0.16, 0.28, 32), materials.silver, "zp-pull", [0, 2.08, 0]);
      for (let i = 0; i < 6; i++) {
        const angle = i * Math.PI / 3;
        addMesh(body, new THREE.CylinderGeometry(0.07, 0.07, 0.1, 16), materials.silver, "zp-body", [Math.cos(angle) * 0.82, 1.54, Math.sin(angle) * 0.82]);
      }
    } else if (props.product.kind === "pallet") {
      const pallet = new THREE.Group();
      pallet.name = "pallet-plate";
      productRoot.add(pallet);
      dynamic["pallet-plate"] = pallet;
      addMesh(pallet, new THREE.BoxGeometry(3.8, 0.42, 3.8), materials.dark, "pallet-plate", [0, 1.25, 0]);
      for (let x = -1.5; x <= 1.5; x += 0.5) for (let z = -1.5; z <= 1.5; z += 0.5) {
        addMesh(pallet, new THREE.CylinderGeometry(0.055, 0.055, 0.04, 16), materials.orange, "pallet-plate", [x, 1.48, z]);
      }
      for (const x of [-1.3, 1.3]) for (const z of [-1.3, 1.3]) {
        addMesh(pallet, new THREE.CylinderGeometry(0.16, 0.16, 0.35, 32), materials.silver, "pallet-pins", [x, 0.94, z]);
      }
    } else {
      const cube = new THREE.Group();
      cube.name = "cube-body";
      productRoot.add(cube);
      dynamic["cube-body"] = cube;
      addMesh(cube, new THREE.BoxGeometry(2.2, 3.4, 1.35), materials.dark, "cube-body", [0, 2.35, 0]);
      for (const y of [1.1, 1.8, 2.5, 3.2]) for (const side of [-1, 1]) for (const x of [-0.65, 0, 0.65]) {
        addMesh(cube, new THREE.CylinderGeometry(0.07, 0.07, 0.06, 16), materials.orange, "cube-grid", [x, y, side * 0.69]);
      }
    }

    // Clone per-mesh materials so selection highlighting never leaks to sibling parts.
    const originalMaterials = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
    for (const mesh of selectable) {
      originalMaterials.set(mesh, mesh.material);
      mesh.material = Array.isArray(mesh.material) ? mesh.material.map((material) => material.clone()) : mesh.material.clone();
    }

    function syncHighlight(selectedId: string | null) {
      for (const mesh of selectable) {
        const original = originalMaterials.get(mesh);
        if (!original) continue;
        const highlighted = mesh.userData.componentId === selectedId;
        const currentMaterials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        const sourceMaterials = Array.isArray(original) ? original : [original];
        currentMaterials.forEach((material, index) => {
          const target = material as SelectableMaterial;
          const source = sourceMaterials[index] as SelectableMaterial | undefined;
          if (!target.emissive || !source?.emissive) return;
          target.emissive.copy(highlighted ? ACCENT : source.emissive);
          target.emissiveIntensity = highlighted ? 0.42 : (source.emissiveIntensity ?? 1);
        });
      }
    }
    syncHighlight(current.selectedPart);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDown: { x: number; y: number } | null = null;
    function onPointerDown(event: PointerEvent) {
      pointerDown = { x: event.clientX, y: event.clientY };
    }
    function onPointerUp(event: PointerEvent) {
      if (!pointerDown) return;
      const moved = Math.hypot(event.clientX - pointerDown.x, event.clientY - pointerDown.y);
      pointerDown = null;
      if (moved > 5) return; // Orbit/zoom gestures must not change the selected component.

      const bounds = renderer.domElement.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      pointer.set(((event.clientX - bounds.left) / bounds.width) * 2 - 1, -((event.clientY - bounds.top) / bounds.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(productRoot.children, true).find((intersection) => {
        let object: THREE.Object3D | null = intersection.object;
        while (object && object !== productRoot) {
          if (typeof object.userData.componentId === "string") return true;
          object = object.parent;
        }
        return false;
      });
      let object: THREE.Object3D | null = hit?.object ?? null;
      while (object && object !== productRoot && typeof object.userData.componentId !== "string") object = object.parent;
      const componentId = object && object !== productRoot ? object.userData.componentId as string : null;
      // Always use the latest callback; the WebGL listener itself is installed only once.
      current.onSelectPart(componentId && componentId === current.selectedPart ? null : componentId);
    }
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointerup", onPointerUp);

    const particleCount = 700;
    const positions = new Float32Array(particleCount * 3);
    const velocities = new Float32Array(particleCount);
    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 18;
      positions[i * 3 + 1] = Math.random() * 9;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 18;
      velocities[i] = 0.02 + Math.random() * 0.06;
    }
    const particleGeometry = new THREE.BufferGeometry();
    particleGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const particleMaterial = new THREE.PointsMaterial({ color: "#eaf2fa", size: 0.045, transparent: true, opacity: 0, depthWrite: false });
    scene.add(new THREE.Points(particleGeometry, particleMaterial));

    const cameraTargets: Record<string, [number, number, number]> = {
      hero: [7.5, 5.5, 8.5], front: [0, 3.7, 11], side: [11, 4, 0], top: [0, 11, 0.01],
    };
    let lastCamera = "hero";
    let frame = 0;
    let disposed = false;
    function animate() {
      if (disposed) return;
      frame = requestAnimationFrame(animate);
      const state = current;
      const elevation = state.sunElevation * Math.PI / 180;
      sun.position.set(8 * Math.cos(elevation), Math.max(1, 8 * Math.sin(elevation)), 5);
      const background = state.weather === "rain" ? "#657481" : state.weather === "snow" ? "#b8c5d1" : state.weather === "fog" ? "#aeb9c2" : "#9aa9b8";
      scene.background = new THREE.Color(background);
      (scene.fog as THREE.FogExp2).color.set(background);
      (scene.fog as THREE.FogExp2).density = state.weather === "fog" ? 0.018 * state.intensity : state.weather === "rain" ? 0.006 * state.intensity : 0.003;
      particleMaterial.opacity = state.weather === "clear" ? 0 : state.intensity * (state.weather === "fog" ? 0.12 : 0.72);
      particleMaterial.size = state.weather === "snow" ? 0.075 : 0.035;

      if (state.product.kind === "vise") {
        const halfTravel = (state.jawOpening / 160) * 1.48;
        if (dynamic["left-jaw"]) dynamic["left-jaw"].position.x = -halfTravel;
        if (dynamic["right-jaw"]) dynamic["right-jaw"].position.x = halfTravel;
        if (screw) screw.rotation.x = (halfTravel / 3.2) * Math.PI * 2;
        if (dynamic.base) dynamic.base.position.y = -state.exploded * 0.15;
        if (dynamic["left-jaw"]) dynamic["left-jaw"].position.y = state.exploded * 0.8;
        if (dynamic["right-jaw"]) dynamic["right-jaw"].position.y = state.exploded * 0.8;
        if (screw) screw.position.z = state.exploded * 1.25;
      } else {
        const root = Object.values(dynamic)[0];
        if (root) root.position.y = state.exploded * 0.6;
      }

      const positionAttribute = particleGeometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < particleCount; i++) {
        let y = positionAttribute.getY(i) - velocities[i] * (state.weather === "snow" ? 0.45 : 1) * (0.4 + state.intensity);
        const x = positionAttribute.getX(i) + state.wind * 0.018;
        if (y < 0) {
          y = 9;
          positionAttribute.setX(i, (Math.random() - 0.5) * 18);
        } else {
          positionAttribute.setX(i, x);
        }
        positionAttribute.setY(i, y);
      }
      positionAttribute.needsUpdate = true;

      if (state.cameraPreset !== lastCamera) {
        lastCamera = state.cameraPreset;
        const target = cameraTargets[state.cameraPreset] ?? cameraTargets.hero;
        camera.position.set(...target);
        controls.target.set(0, 0.8, 0);
      }
      controls.update();
      renderer.render(scene, camera);
    }

    const resizeObserver = new ResizeObserver(() => {
      if (!host.clientWidth || !host.clientHeight) return;
      camera.aspect = host.clientWidth / host.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(host.clientWidth, host.clientHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
    });
    resizeObserver.observe(host);

    const api: SceneApi = {
      update: (next) => {
        const selectionChanged = current.selectedPart !== next.selectedPart;
        current = next;
        if (selectionChanged) syncHighlight(next.selectedPart);
      },
      dispose: () => {
        disposed = true;
        cancelAnimationFrame(frame);
        resizeObserver.disconnect();
        renderer.domElement.removeEventListener("pointerdown", onPointerDown);
        renderer.domElement.removeEventListener("pointerup", onPointerUp);
        controls.dispose();
        renderer.dispose();
        if (renderer.domElement.parentElement === host) host.removeChild(renderer.domElement);
      },
    };
    apiRef.current = api;
    animate();

    return () => {
      api.dispose();
      apiRef.current = null;
      scene.traverse((object) => {
        const mesh = object as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) material.dispose();
        }
      });
    };
    // The scene is created once; React props are forwarded through the stable API below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    apiRef.current?.update(props);
  }, [props]);

  return <div className="scene-host" ref={mountRef} />;
}
