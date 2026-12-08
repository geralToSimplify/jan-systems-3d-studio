import * as THREE from "three";
import { addMesh, type ProductBuilderContext } from "./context";

export type TombstoneParts = { cube: THREE.Group };

export function buildTombstone(context: ProductBuilderContext): TombstoneParts {
  const { root, materials } = context;
  const cube = new THREE.Group();
  cube.name = "cube-body";
  root.add(cube);
  addMesh(context, cube, new THREE.BoxGeometry(2.2, 3.4, 1.35), materials.dark, "cube-body", [0, 2.35, 0]);
  for (const y of [1.1, 1.8, 2.5, 3.2]) for (const side of [-1, 1]) for (const x of [-0.65, 0, 0.65]) {
    addMesh(context, cube, new THREE.CylinderGeometry(0.07, 0.07, 0.06, 16), materials.orange, "cube-grid", [x, y, side * 0.69]);
  }
  return { cube };
}
