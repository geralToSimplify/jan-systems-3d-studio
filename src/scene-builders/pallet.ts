import * as THREE from "three";
import { addMesh, type ProductBuilderContext } from "./context";

export type PalletParts = { pallet: THREE.Group };

export function buildPallet(context: ProductBuilderContext): PalletParts {
  const { root, materials } = context;
  const pallet = new THREE.Group();
  pallet.name = "pallet-plate";
  root.add(pallet);
  addMesh(context, pallet, new THREE.BoxGeometry(3.8, 0.42, 3.8), materials.dark, "pallet-plate", [0, 1.25, 0]);
  for (let x = -1.5; x <= 1.5; x += 0.5) for (let z = -1.5; z <= 1.5; z += 0.5) {
    addMesh(context, pallet, new THREE.CylinderGeometry(0.055, 0.055, 0.04, 16), materials.orange, "pallet-plate", [x, 1.48, z]);
  }
  for (const x of [-1.3, 1.3]) for (const z of [-1.3, 1.3]) {
    addMesh(context, pallet, new THREE.CylinderGeometry(0.16, 0.16, 0.35, 32), materials.silver, "pallet-pins", [x, 0.94, z]);
  }
  return { pallet };
}
