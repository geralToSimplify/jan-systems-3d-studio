import * as THREE from "three";
import { addMesh, type ProductBuilderContext } from "./context";

export type ZeroPointParts = { body: THREE.Group };

export function buildZeroPoint(context: ProductBuilderContext): ZeroPointParts {
  const { root, materials } = context;
  const body = new THREE.Group();
  body.name = "zp-body";
  root.add(body);
  addMesh(context, body, new THREE.CylinderGeometry(1.05, 1.05, 0.48, 64), materials.dark, "zp-body", [0, 1.25, 0]);
  addMesh(context, body, new THREE.CylinderGeometry(0.78, 0.78, 0.08, 64), materials.silver, "zp-ring", [0, 1.52, 0]);
  addMesh(context, body, new THREE.CylinderGeometry(0.35, 0.35, 0.42, 48), materials.orange, "zp-pull", [0, 1.77, 0]);
  addMesh(context, body, new THREE.CylinderGeometry(0.16, 0.16, 0.28, 32), materials.silver, "zp-pull", [0, 2.08, 0]);
  for (let i = 0; i < 6; i++) {
    const angle = i * Math.PI / 3;
    addMesh(context, body, new THREE.CylinderGeometry(0.07, 0.07, 0.1, 16), materials.silver, "zp-body", [Math.cos(angle) * 0.82, 1.54, Math.sin(angle) * 0.82]);
  }
  return { body };
}
