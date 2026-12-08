import * as THREE from "three";
import { addBox, addMesh, type ProductBuilderContext } from "./context";

export type ViseParts = {
  base: THREE.Group;
  leftJaw: THREE.Group;
  rightJaw: THREE.Group;
  leadScrew: THREE.Group;
};

export function buildVise(context: ProductBuilderContext): ViseParts {
  const { root, materials } = context;

  const base = new THREE.Group();
  base.name = "base";
  root.add(base);
  addBox(context, base, "base", [4.8, 0.55, 1.65], [0, 1.25, 0], materials.dark);
  addBox(context, base, "base", [4.35, 0.12, 1.15], [0, 1.59, 0], materials.steelBlue);
  for (const x of [-1.65, -0.95, -0.25, 0.45, 1.15, 1.85]) {
    addBox(context, base, "base", [0.035, 0.012, 1.05], [x, 1.66, 0], materials.silver);
  }
  for (const x of [-1.8, 1.8]) addBox(context, base, "base", [0.28, 0.2, 1.72], [x, 1.05, 0], materials.orange);

  const leftJaw = new THREE.Group();
  leftJaw.name = "left-jaw";
  root.add(leftJaw);
  addBox(context, leftJaw, "left-jaw", [0.85, 0.75, 1.55], [-1.15, 1.92, 0], materials.dark);
  addBox(context, leftJaw, "jaw-plates", [0.16, 0.52, 1.58], [-0.66, 2.1, 0], materials.silver);
  addBox(context, leftJaw, "jaw-plates", [0.11, 0.07, 1.6], [-0.66, 2.39, 0], materials.orange);

  const rightJaw = new THREE.Group();
  rightJaw.name = "right-jaw";
  root.add(rightJaw);
  addBox(context, rightJaw, "right-jaw", [0.85, 0.75, 1.55], [1.15, 1.92, 0], materials.dark);
  addBox(context, rightJaw, "jaw-plates", [0.16, 0.52, 1.58], [0.66, 2.1, 0], materials.silver);
  addBox(context, rightJaw, "jaw-plates", [0.11, 0.07, 1.6], [0.66, 2.39, 0], materials.orange);

  const leadScrew = new THREE.Group();
  leadScrew.name = "lead-screw";
  leadScrew.position.set(0, 1.83, 0);
  root.add(leadScrew);
  const shaft = addMesh(context, leadScrew, new THREE.CylinderGeometry(0.13, 0.13, 3.55, 32), materials.silver, "lead-screw");
  shaft.rotation.z = Math.PI / 2;
  for (let i = 0; i < 32; i++) {
    const ring = addMesh(context, leadScrew, new THREE.TorusGeometry(0.145, 0.025, 6, 16), materials.orange, "lead-screw", [-1.65 + i * 0.106, 0, 0]);
    ring.rotation.y = Math.PI / 2;
  }
  const nut = addMesh(context, leadScrew, new THREE.CylinderGeometry(0.24, 0.24, 0.5, 6), materials.orange, "lead-screw");
  nut.rotation.z = Math.PI / 2;

  for (const x of [-1.8, 1.8]) {
    const handle = addMesh(context, root, new THREE.CylinderGeometry(0.07, 0.07, 0.45, 16), materials.silver, "fasteners", [x, 1.95, 0.8]);
    handle.rotation.x = Math.PI / 2;
  }
  for (const x of [-2, 2]) for (const z of [-0.55, 0.55]) {
    addMesh(context, root, new THREE.CylinderGeometry(0.08, 0.08, 0.08, 16), materials.silver, "fasteners", [x, 1.59, z]);
  }
  addMesh(context, root, new THREE.BoxGeometry(0.75, 0.018, 0.018), materials.orange, "base", [0, 1.54, 0.84]);

  return { base, leftJaw, rightJaw, leadScrew };
}
