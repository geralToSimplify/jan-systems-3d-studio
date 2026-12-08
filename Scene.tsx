import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { Product } from "./types";
import { buildPallet } from "./scene-builders/pallet";
import { createProductBuilderContext } from "./scene-builders/context";
import { loadCadModel } from "./scene-builders/cadModel";
import { buildTombstone } from "./scene-builders/tombstone";
import { buildVise } from "./scene-builders/vise";
import { buildZeroPoint } from "./scene-builders/zeroPoint";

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
type HighlightMaterial = THREE.Material & { emissive?: THREE.Color; emissiveIntensity?: number };
const HIGHLIGHT = new THREE.Color("#f26a21");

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

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: "#4b545d", metalness: 0.72, roughness: 0.55 }));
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
    const top = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.28, 5.2), steel);
    top.position.y = 0.9;
    top.castShadow = true;
    top.receiveShadow = true;
    bench.add(top);
    for (const x of [-3, 3]) for (const z of [-2.1, 2.1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.8, 0.25), steel);
      leg.position.set(x, -0.05, z);
      leg.castShadow = true;
      bench.add(leg);
    }

    const productRoot = new THREE.Group();
    scene.add(productRoot);
    const proceduralRoot = new THREE.Group();
    proceduralRoot.name = "procedural-fallback";
    productRoot.add(proceduralRoot);
    const builderContext = createProductBuilderContext(proceduralRoot);
    let dynamic: Record<string, THREE.Object3D>;
    let screw: THREE.Group | null = null;
    switch (props.product.kind) {
      case "vise": {
        const parts = buildVise(builderContext);
        dynamic = { base: parts.base, "left-jaw": parts.leftJaw, "right-jaw": parts.rightJaw, "lead-screw": parts.leadScrew };
        screw = parts.leadScrew;
        break;
      }
      case "zero-point": {
        const parts = buildZeroPoint(builderContext);
        dynamic = { "zp-body": parts.body };
        break;
      }
      case "pallet": {
        const parts = buildPallet(builderContext);
        dynamic = { "pallet-plate": parts.pallet };
        break;
      }
      case "tombstone": {
        const parts = buildTombstone(builderContext);
        dynamic = { "cube-body": parts.cube };
        break;
      }
    }

    const selectable = [...builderContext.selectable];
    const originalMaterials = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
    function registerSelectableMesh(mesh: THREE.Mesh) {
      if (originalMaterials.has(mesh)) return;
      originalMaterials.set(mesh, mesh.material);
      mesh.material = Array.isArray(mesh.material) ? mesh.material.map((material) => material.clone()) : mesh.material.clone();
      selectable.push(mesh);
    }
    for (const mesh of builderContext.selectable) registerSelectableMesh(mesh);

    function syncHighlight(selectedId: string | null) {
      for (const mesh of selectable) {
        const originals = originalMaterials.get(mesh);
        if (!originals) continue;
        const source = Array.isArray(originals) ? originals : [originals];
        const currentMaterials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        currentMaterials.forEach((material, index) => {
          const target = material as HighlightMaterial;
          const original = source[index] as HighlightMaterial | undefined;
          if (!target.emissive || !original?.emissive) return;
          const active = mesh.userData.componentId === selectedId;
          target.emissive.copy(active ? HIGHLIGHT : original.emissive);
          target.emissiveIntensity = active ? 0.42 : (original.emissiveIntensity ?? 1);
        });
      }
    }
    syncHighlight(current.selectedPart);

    let activeModel: "procedural" | "cad" = "procedural";
    let loadedCadRoot: THREE.Group | null = null;
    let disposed = false;
    if (props.product.cadModel) {
      const { url, nodeToComponentId } = props.product.cadModel;
      loadCadModel(url, nodeToComponentId, new Set(props.product.components.map((component) => component.id)))
        .then((cadRoot) => {
          if (disposed) {
            disposeObjectTree(cadRoot);
            return;
          }
          cadRoot.name = "cad-model";
          cadRoot.traverse((object) => {
            const mesh = object as THREE.Mesh;
            if (mesh.isMesh && typeof mesh.userData.componentId === "string") registerSelectableMesh(mesh);
          });
          loadedCadRoot = cadRoot;
          productRoot.add(cadRoot);
          proceduralRoot.visible = false;
          activeModel = "cad";
          syncHighlight(current.selectedPart);
        })
        .catch((error: unknown) => {
          if (!disposed) console.warn(`[CAD] Could not load ${url}; keeping procedural model as fallback.`, error);
        });
    }

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDown: { x: number; y: number } | null = null;
    function onPointerDown(event: PointerEvent) { pointerDown = { x: event.clientX, y: event.clientY }; }
    function onPointerUp(event: PointerEvent) {
      if (!pointerDown) return;
      const moved = Math.hypot(event.clientX - pointerDown.x, event.clientY - pointerDown.y);
      pointerDown = null;
      if (moved > 5) return;
      const bounds = renderer.domElement.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      pointer.set(((event.clientX - bounds.left) / bounds.width) * 2 - 1, -((event.clientY - bounds.top) / bounds.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(productRoot.children, true).find(({ object }) => {
        let currentObject: THREE.Object3D | null = object;
        while (currentObject && currentObject !== productRoot) {
          if (typeof currentObject.userData.componentId === "string") return true;
          currentObject = currentObject.parent;
        }
        return false;
      });
      let object: THREE.Object3D | null = hit?.object ?? null;
      while (object && object !== productRoot && typeof object.userData.componentId !== "string") object = object.parent;
      const componentId = object && object !== productRoot ? object.userData.componentId as string : null;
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

    const cameraTargets: Record<string, [number, number, number]> = { hero: [7.5, 5.5, 8.5], front: [0, 3.7, 11], side: [11, 4, 0], top: [0, 11, 0.01] };
    let lastCamera = "hero";
    let frame = 0;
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
      if (activeModel === "procedural" && state.product.kind === "vise") {
        const halfTravel = (state.jawOpening / 160) * 1.48;
        dynamic["left-jaw"].position.x = -halfTravel;
        dynamic["right-jaw"].position.x = halfTravel;
        if (screw) screw.rotation.x = (halfTravel / 3.2) * Math.PI * 2;
        dynamic.base.position.y = -state.exploded * 0.15;
        dynamic["left-jaw"].position.y = state.exploded * 0.8;
        dynamic["right-jaw"].position.y = state.exploded * 0.8;
        if (screw) screw.position.z = state.exploded * 1.25;
      } else if (activeModel === "procedural") {
        const productGroup = Object.values(dynamic)[0];
        if (productGroup) productGroup.position.y = state.exploded * 0.6;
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
        camera.position.set(...(cameraTargets[state.cameraPreset] ?? cameraTargets.hero));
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
        const changed = current.selectedPart !== next.selectedPart;
        current = next;
        if (changed) syncHighlight(next.selectedPart);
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
      if (loadedCadRoot) disposeObjectTree(loadedCadRoot);
      scene.traverse((object) => {
        if (object === loadedCadRoot) return;
        const mesh = object as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) material.dispose();
      });
    };
    // The scene is created once; updated props are forwarded through the stable API.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { apiRef.current?.update(props); }, [props]);
  return <div className="scene-host" ref={mountRef} />;
}

function disposeObjectTree(root: THREE.Object3D) {
  root.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    if (mesh.material) for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) material.dispose();
  });
}
