import { Look, parseLooks } from "./makeup";

const LOOKS_KEY = "glamcam-looks";
const SELECTION_KEY = "glamcam-selection";

export type Selection = {
  lipstick: string; blush: string; eyeshadow: string; intensity: number;
  glow: boolean; contour: boolean; liner: boolean;
};
export const DEFAULT_SELECTION: Selection = {
  lipstick: "rosewood", blush: "rose-flush", eyeshadow: "champagne",
  intensity: 0.8, glow: true, contour: true, liner: true,
};

export function loadLooks(): Look[] {
  try { return parseLooks(localStorage.getItem(LOOKS_KEY)); } catch { return []; }
}
export function saveLooks(looks: Look[]) {
  try { localStorage.setItem(LOOKS_KEY, JSON.stringify(looks)); } catch { /* private mode */ }
}
export function loadSelection(): Selection {
  try {
    const raw = localStorage.getItem(SELECTION_KEY);
    if (!raw) return DEFAULT_SELECTION;
    return { ...DEFAULT_SELECTION, ...JSON.parse(raw) };
  } catch { return DEFAULT_SELECTION; }
}
export function saveSelection(sel: Selection) {
  try { localStorage.setItem(SELECTION_KEY, JSON.stringify(sel)); } catch { /* ignore */ }
}
