import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

/**
 * Loads a CAD-converted glTF/GLB and tags mapped nodes with application component IDs.
 * `nodeToComponentId` maps exact glTF node names to product component IDs.
 */
export async function loadCadModel(
  url: string,
  nodeToComponentId: Record<string, string>,
  validComponentIds: ReadonlySet<string>,
): Promise<THREE.Group> {
  const gltf = await new GLTFLoader().loadAsync(url);
  const root = gltf.scene;
  let mappedMeshCount = 0;
  const matchedNodeNames = new Set<string>();

  root.traverse((node) => {
    const componentId = nodeToComponentId[node.name];
    if (!componentId) return;
    if (!validComponentIds.has(componentId)) {
      throw new Error(`CAD node "${node.name}" maps to unknown component ID "${componentId}".`);
    }

    node.userData.componentId = componentId;
    matchedNodeNames.add(node.name);
    if ((node as THREE.Mesh).isMesh) mappedMeshCount += 1;
  });

  if (mappedMeshCount === 0) {
    const configuredNames = Object.keys(nodeToComponentId);
    throw new Error(`CAD model "${url}" has no mapped mesh nodes. Configured names: ${configuredNames.join(", ") || "(none)"}.`);
  }

  root.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh) return;

    // CAD exports often place the ID on an assembly/group node rather than on each mesh.
    let ancestor: THREE.Object3D | null = mesh;
    while (ancestor && ancestor !== root.parent && typeof ancestor.userData.componentId !== "string") {
      ancestor = ancestor.parent;
    }
    if (ancestor && typeof ancestor.userData.componentId === "string") {
      mesh.userData.componentId = ancestor.userData.componentId;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
  });

  const missingNames = Object.keys(nodeToComponentId).filter((name) => !matchedNodeNames.has(name));
  if (missingNames.length > 0) {
    console.warn(`[CAD] Nodes not found in ${url}: ${missingNames.join(", ")}`);
  }

  return root;
}
