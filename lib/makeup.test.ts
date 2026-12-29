import { describe, expect, it } from "vitest";
import {
  SHADES, shadeById, shadesIn, hexToRgb, finishOpacity, finishShine, shadeRgba,
  blendHex, pointsFromLandmarks, centroid, faceScale, recommend, undertoneHint,
  makeLook, parseLooks, addLook, removeLook, DEMO_MODELS, DEFAULT_MODEL_ID, demoModelById, LIP_OUTER, LIP_INNER,
} from "./makeup";

describe("shade library", () => {
  it("has 12 lipsticks, 6 blush, 6 eyeshadow", () => {
    expect(shadesIn("lipstick")).toHaveLength(12);
    expect(shadesIn("blush")).toHaveLength(6);
    expect(shadesIn("eyeshadow")).toHaveLength(6);
    expect(SHADES).toHaveLength(24);
  });
  it("ids are unique and lookup works", () => {
    expect(new Set(SHADES.map((s) => s.id)).size).toBe(24);
    expect(shadeById("scarlet")?.name).toBe("Scarlet");
    expect(shadeById("nope")).toBeUndefined();
  });
  it("every shade has valid hex and tags", () => {
    for (const s of SHADES) {
      expect(s.hex).toMatch(/^#[0-9a-f]{6}$/i);
      expect(s.undertones.length).toBeGreaterThan(0);
      expect(s.depths.length).toBeGreaterThan(0);
    }
  });
});

describe("blending", () => {
  it("hexToRgb parses", () => {
    expect(hexToRgb("#c1122f")).toEqual({ r: 193, g: 18, b: 47 });
    expect(hexToRgb("#fff")).toEqual({ r: 255, g: 255, b: 255 });
  });
  it("matte more opaque than gloss; gloss shinier", () => {
    expect(finishOpacity("matte")).toBeGreaterThan(finishOpacity("satin"));
    expect(finishOpacity("satin")).toBeGreaterThan(finishOpacity("gloss"));
    expect(finishShine("gloss")).toBeGreaterThan(finishShine("matte"));
  });
  it("shadeRgba scales with intensity and clamps", () => {
    const s = shadeById("scarlet")!;
    expect(shadeRgba(s, 0)).toContain(",0.000)");
    expect(shadeRgba(s, 1)).toContain("rgba(193,18,47,");
    expect(shadeRgba(s, 5)).toContain(",0.950)");
  });
  it("blendHex interpolates", () => {
    expect(blendHex("#000000", "#ffffff", 0)).toBe("#000000");
    expect(blendHex("#000000", "#ffffff", 1)).toBe("#ffffff");
    expect(blendHex("#000000", "#ffffff", 0.5)).toBe("#808080");
  });
});

describe("landmarks", () => {
  const lm = Array.from({ length: 478 }, () => ({ x: 0.5, y: 0.68 }));
  LIP_OUTER.forEach((idx, k) => { const a = (k / LIP_OUTER.length) * Math.PI * 2; lm[idx] = { x: 0.5 + Math.cos(a) * 0.095, y: 0.68 + Math.sin(a) * 0.026 }; });
  lm[50] = { x: 0.345, y: 0.555 }; lm[280] = { x: 0.655, y: 0.555 };
  LIP_INNER.forEach((idx, k) => { const a = (k / LIP_INNER.length) * Math.PI * 2; lm[idx] = { x: 0.5 + Math.cos(a) * 0.07, y: 0.68 + Math.sin(a) * 0.007 }; });
  it("lip landmarks cover lip indices in frame", () => {
    const pts = pointsFromLandmarks(lm, LIP_OUTER, 400, 500, false);
    expect(pts).toHaveLength(LIP_OUTER.length);
    for (const p of pts) {
      expect(p.x).toBeGreaterThan(100);
      expect(p.x).toBeLessThan(300);
      expect(p.y).toBeGreaterThan(300);
      expect(p.y).toBeLessThan(400);
    }
  });
  it("mirror flips x", () => {
    const a = pointsFromLandmarks(lm, [50], 400, 500, false)[0];
    const b = pointsFromLandmarks(lm, [50], 400, 500, true)[0];
    expect(a.x + b.x).toBeCloseTo(400);
  });
  it("centroid of lips is mouth centre", () => {
    const c = centroid(pointsFromLandmarks(lm, LIP_INNER, 400, 500, false));
    expect(c.x).toBeCloseTo(200, 0);
    expect(c.y).toBeCloseTo(340, 0);
  });
  it("faceScale from cheeks", () => {
    expect(faceScale(lm, 400)).toBeCloseTo(0.31 * 400);
    expect(faceScale([], 400)).toBeCloseTo(72);
  });
});

describe("recommendations", () => {
  it("warm medium lipsticks include terracotta/chai, not petal pink", () => {
    const ids = recommend("warm", "medium", "lipstick").map((s) => s.id);
    expect(ids).toContain("terracotta");
    expect(ids).toContain("chai-nude");
    expect(ids).not.toContain("petal-pink");
  });
  it("cool fair blush includes baby pink", () => {
    expect(recommend("cool", "fair", "blush").map((s) => s.id)).toContain("baby-pink");
  });
  it("hints differ per undertone", () => {
    expect(undertoneHint("warm")).toContain("Gold");
    expect(undertoneHint("cool")).toContain("Silver");
    expect(undertoneHint("neutral")).toContain("both");
  });
});

describe("saved looks", () => {
  it("makeLook trims name and clamps intensity", () => {
    const l = makeLook("  Date night ", "scarlet", "rose-flush", "champagne", 2, 1000);
    expect(l.name).toBe("Date night");
    expect(l.intensity).toBe(1);
    expect(makeLook("", "a", "b", "c", 0.5, 1000).name).toBe("Untitled look");
  });
  it("parse/add/remove roundtrip", () => {
    const l1 = makeLook("One", "scarlet", "rose-flush", "champagne", 0.8, 1000);
    const l2 = makeLook("Two", "cocoa", "plum-blush", "bronze", 0.6, 2000);
    let looks = addLook(addLook([], l1), l2);
    expect(looks.map((l) => l.name)).toEqual(["Two", "One"]);
    looks = parseLooks(JSON.stringify(looks));
    expect(looks).toHaveLength(2);
    expect(removeLook(looks, l2.id).map((l) => l.name)).toEqual(["One"]);
  });
  it("parseLooks survives garbage", () => {
    expect(parseLooks(null)).toEqual([]);
    expect(parseLooks("not json")).toEqual([]);
    expect(parseLooks("{}")).toEqual([]);
  });
});

import { coverTransform, mapLandmark, smoothLandmarks, skinAwareOpacity, luminance } from "./makeup";
describe("cover-fit mapping", () => {
  it("centres and crops the long axis", () => {
    const t = coverTransform(1280, 720, 720, 900); // landscape video into portrait canvas
    expect(t.dh).toBeCloseTo(900);
    expect(t.dw).toBeGreaterThan(720);
    expect(t.dx).toBeLessThan(0);
    expect(t.dy).toBeCloseTo(0);
  });
  it("centre landmark maps to canvas centre, mirror flips", () => {
    const t = coverTransform(720, 960, 720, 900);
    const c = mapLandmark({ x: 0.5, y: 0.5 }, t, 720, false);
    expect(c.x).toBeCloseTo(360);
    const m = mapLandmark({ x: 0.25, y: 0.5 }, t, 720, true);
    const u = mapLandmark({ x: 0.25, y: 0.5 }, t, 720, false);
    expect(m.x + u.x).toBeCloseTo(720);
  });
  it("cropped edge landmark lands off-canvas (not squashed)", () => {
    const t = coverTransform(1280, 720, 720, 900);
    expect(mapLandmark({ x: 0, y: 0.5 }, t, 720, false).x).toBeLessThan(0);
  });
});
describe("temporal smoothing + skin-aware opacity", () => {
  it("EMA moves partway and converges", () => {
    let prev = [{ x: 0, y: 0 }];
    prev = smoothLandmarks(prev, [{ x: 1, y: 1 }], 0.5);
    expect(prev[0].x).toBeCloseTo(0.5);
    for (let i = 0; i < 20; i++) prev = smoothLandmarks(prev, [{ x: 1, y: 1 }], 0.5);
    expect(prev[0].x).toBeCloseTo(1, 3);
    expect(smoothLandmarks(null, [{ x: 0.2, y: 0.3 }])[0]).toEqual({ x: 0.2, y: 0.3 });
  });
  it("pale shade boosted on deep skin, deep shade softened on fair skin", () => {
    const petal = shadeById("petal-pink")!;
    expect(skinAwareOpacity(petal, 1, 0.25)).toBeGreaterThan(skinAwareOpacity(petal, 1, 0.85) * 0.9);
    const wine = shadeById("wine-night")!;
    expect(skinAwareOpacity(wine, 1, 0.9)).toBeLessThan(finishOpacity(wine.finish));
    expect(luminance("#ffffff")).toBeCloseTo(1);
    expect(luminance("#000000")).toBeCloseTo(0);
  });
});

describe("demo models", () => {
  it("six real models spanning skin tones, default tan", () => {
    expect(DEMO_MODELS).toHaveLength(6);
    expect(DEMO_MODELS.map((m) => m.label)).toEqual(["Fair", "Light", "Medium", "Tan", "Deep", "Rich deep"]);
    expect(DEFAULT_MODEL_ID).toBe("tan");
    expect(demoModelById("deep").src).toBe("/models/model-deep.jpg");
    expect(demoModelById("nope").id).toBe("tan");
    for (const m of DEMO_MODELS) expect(m.src.startsWith("/models/model-")).toBe(true);
  });
});
