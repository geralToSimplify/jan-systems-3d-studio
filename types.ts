export type ProductKind = "vise" | "zero-point" | "pallet" | "tombstone";
export type ProductComponent = { id: string; name: string; material: string; description: string };
export type Product = {
  id: string;
  name: string;
  family: string;
  kind: ProductKind;
  subtitle: string;
  status: "DEMO" | "CAD READY";
  dimensions: string;
  material: string;
  components: ProductComponent[];
  specs: { label: string; value: string }[];
  /** Optional GLB/glTF asset and exact glTF node-name to component-ID mapping. */
  cadModel?: {
    url: string;
    nodeToComponentId: Record<string, string>;
  };
};
