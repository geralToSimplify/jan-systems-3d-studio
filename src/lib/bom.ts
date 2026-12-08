import type { Product } from "../types";

function csvCell(value: string | number): string {
  const text = String(value);
  return `"${text.replaceAll('"', '""')}"`;
}

/** Build a spreadsheet-friendly BOM. Component quantities are 1 unless modeled otherwise. */
export function buildBomCsv(product: Product): string {
  const rows: (string | number)[][] = [
    ["Product ID", "Product", "Component ID", "Component", "Quantity", "Material", "Description"],
    ...product.components.map((component) => [product.id, product.name, component.id, component.name, 1, component.material, component.description]),
  ];
  return `\uFEFF${rows.map((row) => row.map(csvCell).join(",")).join("\r\n")}`;
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}
