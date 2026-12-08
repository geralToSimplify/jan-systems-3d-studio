import * as THREE from "three";

export type ProductBuilderContext = {
  root: THREE.Group;
  selectable: THREE.Mesh[];
  materials: {
    dark: THREE.MeshStandardMaterial;
    orange: THREE.MeshStandardMaterial;
    silver: THREE.MeshStandardMaterial;
    steelBlue: THREE.MeshStandardMaterial;
  };
};

export function createProductBuilderContext(root: THREE.Group): ProductBuilderContext {
  return {
    root,
    selectable: [],
    materials: {
      dark: new THREE.MeshStandardMaterial({ color: "#20262d", metalness: 0.75, roughness: 0.28 }),
      orange: new THREE.MeshStandardMaterial({ color: "#f26a21", metalness: 0.35, roughness: 0.32 }),
      silver: new THREE.MeshStandardMaterial({ color: "#aeb8c2", metalness: 0.85, roughness: 0.24 }),
      steelBlue: new THREE.MeshStandardMaterial({ color: "#56616d", metalness: 0.8, roughness: 0.3 }),
    },
  };
}

export function addMesh(
  context: ProductBuilderContext,
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  componentId: string,
  position: [number, number, number] = [0, 0, 0],
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData.componentId = componentId;
  parent.add(mesh);
  context.selectable.push(mesh);
  return mesh;
}

export function addBox(
  context: ProductBuilderContext,
  parent: THREE.Object3D,
  componentId: string,
  size: [number, number, number],
  position: [number, number, number],
  material: THREE.Material,
): THREE.Mesh {
  return addMesh(context, parent, new THREE.BoxGeometry(...size), material, componentId, position);
}
