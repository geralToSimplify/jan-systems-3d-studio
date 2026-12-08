import type { Product } from "../types";

export const SETTINGS_STORAGE_KEY = "jan-systems-3d-studio:settings:v1";

export type StudioSettings = {
  productId: string;
  tab: "mechanics" | "weather" | "technical";
  jaw: number;
  exploded: number;
  weather: "clear" | "rain" | "snow" | "fog";
  intensity: number;
  wind: number;
  sun: number;
  camera: string;
  selectedPart: string | null;
  hidden: boolean;
};

export const defaultSettings: StudioSettings = {
  productId: "hummclamp-v1",
  tab: "mechanics",
  jaw: 80,
  exploded: 0,
  weather: "clear",
  intensity: 0.55,
  wind: 0.25,
  sun: 42,
  camera: "hero",
  selectedPart: null,
  hidden: false,
};

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;
const clamp = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;

/** Safely restore a versioned settings object, ignoring malformed or outdated values. */
export function loadSettings(products: Product[]): StudioSettings {
  if (typeof window === "undefined") return defaultSettings;
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return defaultSettings;
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return defaultSettings;

    const product = products.find((candidate) => candidate.id === parsed.productId) ?? products[0];
    const tab = parsed.tab === "weather" || parsed.tab === "technical" ? parsed.tab : "mechanics";
    const weather = parsed.weather === "rain" || parsed.weather === "snow" || parsed.weather === "fog" ? parsed.weather : "clear";
    const camera = typeof parsed.camera === "string" && ["hero", "front", "side", "top"].includes(parsed.camera) ? parsed.camera : "hero";
    const requestedPart = typeof parsed.selectedPart === "string" ? parsed.selectedPart : null;

    return {
      productId: product.id,
      tab,
      jaw: clamp(parsed.jaw, 0, 160, defaultSettings.jaw),
      exploded: clamp(parsed.exploded, 0, 1, defaultSettings.exploded),
      weather,
      intensity: clamp(parsed.intensity, 0, 1, defaultSettings.intensity),
      wind: clamp(parsed.wind, 0, 1, defaultSettings.wind),
      sun: clamp(parsed.sun, 5, 85, defaultSettings.sun),
      camera,
      selectedPart: product.components.some((component) => component.id === requestedPart) ? requestedPart : null,
      hidden: parsed.hidden === true,
    };
  } catch {
    return defaultSettings;
  }
}

export function saveSettings(settings: StudioSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Storage can be disabled or full; the studio remains usable for this session.
  }
}
