export type ProductKind = "vise" | "zero-point" | "pallet" | "tombstone";
export type Product = {
  id: string;
  name: string;
  family: string;
  kind: ProductKind;
  subtitle: string;
  status: "DEMO" | "CAD READY";
  dimensions: string;
  material: string;
  components: { id: string; name: string; material: string; description: string }[];
  specs: { label: string; value: string }[];
};
