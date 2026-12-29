// GlamCam pure makeup logic — shades, blending, landmarks, recommendations, looks.

export type Finish = "matte" | "satin" | "gloss";
export type Category = "lipstick" | "blush" | "eyeshadow";
export type Undertone = "warm" | "cool" | "neutral";
export type Depth = "fair" | "medium" | "deep";

export type Shade = {
  id: string;
  name: string;
  hex: string;
  finish: Finish;
  category: Category;
  undertones: Undertone[];
  depths: Depth[];
  vibe: string;
};

export const SHADES: Shade[] = [
  // Lipsticks
  { id: "rosewood", name: "Rosewood", hex: "#9e3d4e", finish: "satin", category: "lipstick", undertones: ["cool", "neutral"], depths: ["fair", "medium", "deep"], vibe: "Everyday polished rose" },
  { id: "cherry-cola", name: "Cherry Cola", hex: "#7a1f2b", finish: "gloss", category: "lipstick", undertones: ["cool", "neutral"], depths: ["medium", "deep"], vibe: "Deep glossy cherry" },
  { id: "terracotta", name: "Terracotta", hex: "#b4552d", finish: "matte", category: "lipstick", undertones: ["warm", "neutral"], depths: ["medium", "deep"], vibe: "Warm brick matte" },
  { id: "nude-peach", name: "Nude Peach", hex: "#d99a7c", finish: "satin", category: "lipstick", undertones: ["warm", "neutral"], depths: ["fair", "medium"], vibe: "Soft peachy nude" },
  { id: "mauve-dream", name: "Mauve Dream", hex: "#a86a7d", finish: "matte", category: "lipstick", undertones: ["cool"], depths: ["fair", "medium"], vibe: "Dusty mauve matte" },
  { id: "scarlet", name: "Scarlet", hex: "#c1122f", finish: "satin", category: "lipstick", undertones: ["cool", "warm", "neutral"], depths: ["fair", "medium", "deep"], vibe: "Classic true red" },
  { id: "berry-stain", name: "Berry Stain", hex: "#6d2a4a", finish: "gloss", category: "lipstick", undertones: ["cool"], depths: ["medium", "deep"], vibe: "Juicy berry gloss" },
  { id: "coral-pop", name: "Coral Pop", hex: "#e86a5a", finish: "satin", category: "lipstick", undertones: ["warm"], depths: ["fair", "medium"], vibe: "Bright coral energy" },
  { id: "cocoa", name: "Cocoa", hex: "#6b3a2a", finish: "matte", category: "lipstick", undertones: ["warm", "neutral"], depths: ["deep", "medium"], vibe: "Rich cocoa matte" },
  { id: "petal-pink", name: "Petal Pink", hex: "#e58bb1", finish: "gloss", category: "lipstick", undertones: ["cool", "neutral"], depths: ["fair"], vibe: "Ballet pink gloss" },
  { id: "wine-night", name: "Wine Night", hex: "#571c2e", finish: "matte", category: "lipstick", undertones: ["cool", "neutral"], depths: ["deep", "medium"], vibe: "After-dark wine" },
  { id: "chai-nude", name: "Chai Nude", hex: "#b07a5b", finish: "satin", category: "lipstick", undertones: ["warm"], depths: ["medium", "deep"], vibe: "Warm chai nude" },
  // Blush
  { id: "peach-glow", name: "Peach Glow", hex: "#f2a07b", finish: "satin", category: "blush", undertones: ["warm", "neutral"], depths: ["fair", "medium"], vibe: "Sun-kissed peach" },
  { id: "rose-flush", name: "Rose Flush", hex: "#e58aa5", finish: "satin", category: "blush", undertones: ["cool", "neutral"], depths: ["fair", "medium"], vibe: "Romantic rose flush" },
  { id: "berry-blush", name: "Berry Blush", hex: "#b84a6e", finish: "matte", category: "blush", undertones: ["cool"], depths: ["medium", "deep"], vibe: "Bold berry cheek" },
  { id: "terracotta-blush", name: "Terracotta Flush", hex: "#c96f4a", finish: "matte", category: "blush", undertones: ["warm"], depths: ["medium", "deep"], vibe: "Earthy warm flush" },
  { id: "baby-pink", name: "Baby Pink", hex: "#f4b8c9", finish: "gloss", category: "blush", undertones: ["cool"], depths: ["fair"], vibe: "Doll-like pink" },
  { id: "plum-blush", name: "Plum Glow", hex: "#8e4a63", finish: "satin", category: "blush", undertones: ["cool", "neutral"], depths: ["deep"], vibe: "Plum radiance" },
  // Eyeshadow
  { id: "champagne", name: "Champagne", hex: "#e8c99a", finish: "gloss", category: "eyeshadow", undertones: ["warm", "cool", "neutral"], depths: ["fair", "medium", "deep"], vibe: "Bubbly shimmer wash" },
  { id: "rose-gold", name: "Rose Gold", hex: "#d99a8a", finish: "gloss", category: "eyeshadow", undertones: ["warm", "neutral"], depths: ["fair", "medium"], vibe: "Metallic rose" },
  { id: "smoky-plum", name: "Smoky Plum", hex: "#6a4a63", finish: "matte", category: "eyeshadow", undertones: ["cool"], depths: ["medium", "deep"], vibe: "Soft smoky plum" },
  { id: "bronze", name: "Bronze", hex: "#a9743f", finish: "gloss", category: "eyeshadow", undertones: ["warm"], depths: ["medium", "deep"], vibe: "Molten bronze" },
  { id: "lilac-haze", name: "Lilac Haze", hex: "#b9a3d9", finish: "satin", category: "eyeshadow", undertones: ["cool"], depths: ["fair"], vibe: "Dreamy lilac" },
  { id: "espresso", name: "Espresso", hex: "#4a3226", finish: "matte", category: "eyeshadow", undertones: ["warm", "neutral"], depths: ["medium", "deep"], vibe: "Deep espresso smoke" },
];

export function shadeById(id: string): Shade | undefined {
  return SHADES.find((s) => s.id === id);
}
export function shadesIn(category: Category): Shade[] {
  return SHADES.filter((s) => s.category === category);
}

// ---- Colour blending ----
export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

/** Base opacity by finish: matte most opaque, gloss sheerest. */
export function finishOpacity(finish: Finish): number {
  return finish === "matte" ? 0.82 : finish === "satin" ? 0.68 : 0.5;
}
/** Shine highlight strength by finish. */
export function finishShine(finish: Finish): number {
  return finish === "gloss" ? 0.55 : finish === "satin" ? 0.25 : 0.05;
}

/** rgba string for a shade at user intensity 0..1. */
export function shadeRgba(shade: Shade, intensity: number): string {
  const { r, g, b } = hexToRgb(shade.hex);
  const a = Math.min(0.95, Math.max(0, finishOpacity(shade.finish) * intensity));
  return "rgba(" + r + "," + g + "," + b + "," + a.toFixed(3) + ")";
}

/** Blend two hex colours, t=0 → a, t=1 → b. */
export function blendHex(a: string, b: string, t: number): string {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const mix = (x: number, y: number) => Math.round(x + (y - x) * Math.min(1, Math.max(0, t)));
  const toHex = (v: number) => v.toString(16).padStart(2, "0");
  return "#" + toHex(mix(ca.r, cb.r)) + toHex(mix(ca.g, cb.g)) + toHex(mix(ca.b, cb.b));
}

// ---- Face mesh landmark indices (MediaPipe 478-point face landmarker) ----
export const LIP_OUTER = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146];
export const LIP_INNER = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95];
export const LEFT_EYE = [33, 246, 161, 160, 159, 158, 157, 173, 133, 155, 154, 153, 145, 144, 163, 7];
export const RIGHT_EYE = [263, 466, 388, 387, 386, 385, 384, 398, 362, 382, 381, 380, 374, 373, 390, 249];
export const LEFT_CHEEK = 50;
export const RIGHT_CHEEK = 280;
export const NOSE_TIP = 1;

export type Pt = { x: number; y: number };

/** Extract pixel points for indices from normalized landmarks. Mirror flips x (selfie view). */
export function pointsFromLandmarks(
  landmarks: Pt[],
  indices: number[],
  width: number,
  height: number,
  mirror = true,
): Pt[] {
  return indices
    .filter((i) => landmarks[i])
    .map((i) => ({
      x: (mirror ? 1 - landmarks[i].x : landmarks[i].x) * width,
      y: landmarks[i].y * height,
    }));
}

export function centroid(points: Pt[]): Pt {
  if (!points.length) return { x: 0, y: 0 };
  const s = points.reduce((a, p) => ({ x: a.x + p.x, y: a.y + p.y }), { x: 0, y: 0 });
  return { x: s.x / points.length, y: s.y / points.length };
}

/** Face width estimate from cheek landmarks (for blush size). */
export function faceScale(landmarks: Pt[], width: number): number {
  const l = landmarks[LEFT_CHEEK];
  const r = landmarks[RIGHT_CHEEK];
  if (!l || !r) return width * 0.18;
  return Math.abs(r.x - l.x) * width;
}

// ---- Recommendations (rule-based) ----
export function recommend(undertone: Undertone, depth: Depth, category: Category): Shade[] {
  return shadesIn(category)
    .map((s) => ({
      shade: s,
      score: (s.undertones.includes(undertone) ? 2 : 0) + (s.depths.includes(depth) ? 2 : 0),
    }))
    .sort((a, b) => b.score - a.score)
    .filter((x) => x.score >= 3)
    .map((x) => x.shade);
}

export function undertoneHint(undertone: Undertone): string {
  if (undertone === "warm") return "Gold jewellery and peachy, terracotta, bronze tones love you.";
  if (undertone === "cool") return "Silver jewellery and rose, berry, mauve tones love you.";
  return "Lucky — both gold and silver work; rosewood and champagne are your neutrals.";
}

// ---- Saved looks ----
export type Look = {
  id: string;
  name: string;
  lipstick: string;
  blush: string;
  eyeshadow: string;
  intensity: number;
  createdAt: number;
};

export function makeLook(name: string, lipstick: string, blush: string, eyeshadow: string, intensity: number, now: number): Look {
  return {
    id: "look-" + now.toString(36),
    name: name.trim() || "Untitled look",
    lipstick, blush, eyeshadow,
    intensity: Math.min(1, Math.max(0.1, intensity)),
    createdAt: now,
  };
}

export function parseLooks(raw: string | null): Look[] {
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr.filter((l) => l && typeof l.id === "string" && typeof l.name === "string");
  } catch {
    return [];
  }
}

export function addLook(looks: Look[], look: Look): Look[] {
  return [look, ...looks.filter((l) => l.id !== look.id)].slice(0, 50);
}
export function removeLook(looks: Look[], id: string): Look[] {
  return looks.filter((l) => l.id !== id);
}

// ---- Demo face (illustrated fallback, normalized key points) ----
/** Synthetic landmarks for demo mode: a centred illustrated face. */
export function demoLandmarks(): Pt[] {
  const pts: Pt[] = Array.from({ length: 478 }, () => ({ x: 0.5, y: 0.5 }));
  const set = (i: number, x: number, y: number) => { pts[i] = { x, y }; };
  // Lips: ellipse-ish ring around (0.5, 0.68)
  LIP_OUTER.forEach((idx, k) => {
    const a = (k / LIP_OUTER.length) * Math.PI * 2;
    set(idx, 0.5 + Math.cos(a) * 0.095, 0.655 + Math.sin(a) * 0.026);
  });
  LIP_INNER.forEach((idx, k) => {
    const a = (k / LIP_INNER.length) * Math.PI * 2;
    set(idx, 0.5 + Math.cos(a) * 0.07, 0.655 + Math.sin(a) * 0.007);
  });
  // Eyes
  LEFT_EYE.forEach((idx, k) => {
    const a = (k / LEFT_EYE.length) * Math.PI * 2;
    set(idx, 0.38 + Math.cos(a) * 0.045, 0.42 + Math.sin(a) * 0.018);
  });
  RIGHT_EYE.forEach((idx, k) => {
    const a = (k / RIGHT_EYE.length) * Math.PI * 2;
    set(idx, 0.62 + Math.cos(a) * 0.045, 0.42 + Math.sin(a) * 0.018);
  });
  set(LEFT_CHEEK, 0.345, 0.555);
  set(RIGHT_CHEEK, 0.655, 0.555);
  set(NOSE_TIP, 0.5, 0.55);
  // Face oval + brows + anchors (indices defined below; literal rings here)
  const oval = [10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109];
  oval.forEach((idx, k) => {
    const a = (k / oval.length) * Math.PI * 2 - Math.PI / 2;
    set(idx, 0.5 + Math.cos(a) * 0.285, 0.465 + Math.sin(a) * 0.305);
  });
  [70,63,105,66,107].forEach((idx, k) => set(idx, 0.325 + k * 0.028, 0.375 - Math.sin((k / 4) * Math.PI) * 0.012));
  [336,296,334,293,300].forEach((idx, k) => set(idx, 0.565 + k * 0.028, 0.375 - Math.sin((k / 4) * Math.PI) * 0.012));
  set(168, 0.5, 0.44);
  return pts;
}

// ---- Cover-fit mapping (fixes landmark offset bug) ----
export type CoverTransform = { scale: number; dx: number; dy: number; dw: number; dh: number };
/** Exact object-fit:cover transform from source (video/photo) to canvas. */
export function coverTransform(srcW: number, srcH: number, W: number, H: number): CoverTransform {
  const scale = Math.max(W / srcW, H / srcH);
  const dw = srcW * scale, dh = srcH * scale;
  return { scale, dw, dh, dx: (W - dw) / 2, dy: (H - dh) / 2 };
}
/** Map a normalized landmark through cover-fit (+mirror for selfie) to canvas px. */
export function mapLandmark(p: Pt, t: CoverTransform, W: number, mirror: boolean): Pt {
  const x = t.dx + p.x * t.dw;
  return { x: mirror ? W - x : x, y: t.dy + p.y * t.dh };
}
export function mapPoints(lm: Pt[], indices: number[], t: CoverTransform, W: number, mirror: boolean): Pt[] {
  return indices.filter((i) => lm[i]).map((i) => mapLandmark(lm[i], t, W, mirror));
}

// ---- Temporal smoothing (EMA) — stops makeup jitter ----
export function smoothLandmarks(prev: Pt[] | null, next: Pt[], alpha = 0.45): Pt[] {
  if (!prev || prev.length !== next.length) return next.map((p) => ({ ...p }));
  const a = Math.min(1, Math.max(0.05, alpha));
  return next.map((p, i) => ({ x: prev[i].x + (p.x - prev[i].x) * a, y: prev[i].y + (p.y - prev[i].y) * a }));
}

// ---- Skin-tone-aware opacity ----
/** Relative luminance 0..1 of a hex colour. */
export function luminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}
/**
 * Opacity adjusted so pale shades still show on deep skin and deep shades
 * don't look painted-on on fair skin. skinLum = sampled skin luminance 0..1.
 */
export function skinAwareOpacity(shade: Shade, intensity: number, skinLum: number): number {
  const base = finishOpacity(shade.finish) * intensity;
  const shadeLum = luminance(shade.hex);
  const contrast = Math.abs(skinLum - shadeLum);
  const factor = contrast < 0.18 ? 1.25 : contrast > 0.55 ? 0.82 : 1;
  return Math.min(0.92, Math.max(0, base * factor));
}

// Extra landmark groups for glow/contour/brows
export const FACE_OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
export const LEFT_BROW = [70, 63, 105, 66, 107];
export const RIGHT_BROW = [336, 296, 334, 293, 300];
export const FOREHEAD = 10;
export const CHIN = 152;
export const NOSE_BRIDGE = 168;
export const LEFT_JAW = 172;
export const RIGHT_JAW = 397;
