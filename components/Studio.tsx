"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  SHADES, shadeById, shadesIn, finishShine, blendHex, hexToRgb, skinAwareOpacity,
  coverTransform, mapPoints, mapLandmark, smoothLandmarks, makeLook, addLook,
  DEMO_MODELS, DEFAULT_MODEL_ID, demoModelById,
  LIP_OUTER, LIP_INNER, LEFT_EYE, RIGHT_EYE, LEFT_CHEEK, RIGHT_CHEEK,
  FACE_OVAL, LEFT_BROW, RIGHT_BROW, FOREHEAD, CHIN, NOSE_BRIDGE, NOSE_TIP, LEFT_JAW, RIGHT_JAW,
  type Category, type Pt, type Shade,
} from "@/lib/makeup";
import { loadLooks, saveLooks, loadSelection, saveSelection, DEFAULT_SELECTION, type Selection } from "@/lib/store";

const WASM_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm";
const MODEL_URL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

type Mode = "choose" | "camera-loading" | "camera" | "photo" | "demo";

function rgba(hex: string, a: number): string {
  const { r, g, b } = hexToRgb(hex);
  return "rgba(" + r + "," + g + "," + b + "," + Math.min(1, Math.max(0, a)).toFixed(3) + ")";
}
function path(ctx: CanvasRenderingContext2D, pts: Pt[], close = true) {
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  if (close) ctx.closePath();
}
function centroid(pts: Pt[]): Pt {
  const s = pts.reduce((a, p) => ({ x: a.x + p.x, y: a.y + p.y }), { x: 0, y: 0 });
  return { x: s.x / Math.max(1, pts.length), y: s.y / Math.max(1, pts.length) };
}
/** Soft radial wash (blush / shadow / highlight / contour) on the makeup layer. */
function wash(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, hex: string, alpha: number, rot = 0) {
  if (alpha <= 0.003 || rx <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, rgba(hex, alpha));
  g.addColorStop(0.55, rgba(hex, alpha * 0.55));
  g.addColorStop(1, rgba(hex, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Paint makeup onto an offscreen layer, then composite with blend modes.
 * Feathering: the layer is drawn back with a blur filter for powder products,
 * so no hard polygon edges ever reach the face.
 */
function drawMakeup(
  ctx: CanvasRenderingContext2D,
  layer: HTMLCanvasElement,
  frame: HTMLCanvasElement,
  lm: Pt[], W: number, H: number, sel: Selection,
  transform: ReturnType<typeof coverTransform>, mirror: boolean, skinLum: number,
) {
  const lip = shadeById(sel.lipstick);
  const blush = shadeById(sel.blush);
  const shadow = shadeById(sel.eyeshadow);
  const P = (idx: number[]) => mapPoints(lm, idx, transform, W, mirror);
  const one = (i: number) => mapLandmark(lm[i], transform, W, mirror);
  const cheekL = one(LEFT_CHEEK), cheekR = one(RIGHT_CHEEK);
  const faceW = Math.max(40, Math.hypot(cheekR.x - cheekL.x, cheekR.y - cheekL.y) * 1.55);
  const oval = P(FACE_OVAL);
  const lctx = layer.getContext("2d")!;
  lctx.clearRect(0, 0, W, H);
  lctx.globalCompositeOperation = "source-over";

  // ---- Foundation glow / skin smoothing: blurred frame, soft-light, face-clipped ----
  if (sel.glow) {
    ctx.save();
    path(ctx, oval);
    ctx.clip();
    ctx.globalAlpha = 0.38;
    ctx.globalCompositeOperation = "soft-light";
    ctx.filter = "blur(" + Math.max(6, faceW * 0.035) + "px) brightness(1.06) saturate(1.05)";
    ctx.drawImage(frame, 0, 0);
    ctx.filter = "none";
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.restore();
    // Dewy highlight: forehead, nose bridge, cheekbones, chin
    const hi = "#fff1e0";
    const fh = one(FOREHEAD), nb = one(NOSE_BRIDGE), nt = one(NOSE_TIP), chin = one(CHIN);
    wash(lctx, fh.x, fh.y + faceW * 0.16, faceW * 0.30, faceW * 0.16, hi, 0.20);
    wash(lctx, nb.x, (nb.y + nt.y) / 2, faceW * 0.07, faceW * 0.20, hi, 0.22);
    wash(lctx, cheekL.x, cheekL.y - faceW * 0.10, faceW * 0.20, faceW * 0.10, hi, 0.18, -0.4);
    wash(lctx, cheekR.x, cheekR.y - faceW * 0.10, faceW * 0.20, faceW * 0.10, hi, 0.18, 0.4);
    wash(lctx, chin.x, chin.y - faceW * 0.10, faceW * 0.14, faceW * 0.09, hi, 0.14);
  }

  // ---- Contour: soft shadow under cheekbones + jaw ----
  if (sel.contour) {
    const jawL = one(LEFT_JAW), jawR = one(RIGHT_JAW);
    wash(lctx, cheekL.x - faceW * 0.04, cheekL.y + faceW * 0.13, faceW * 0.24, faceW * 0.10, "#8a5a44", 0.20, 0.5);
    wash(lctx, cheekR.x + faceW * 0.04, cheekR.y + faceW * 0.13, faceW * 0.24, faceW * 0.10, "#8a5a44", 0.20, -0.5);
    wash(lctx, jawL.x, jawL.y, faceW * 0.18, faceW * 0.10, "#8a5a44", 0.16, 0.7);
    wash(lctx, jawR.x, jawR.y, faceW * 0.18, faceW * 0.10, "#8a5a44", 0.16, -0.7);
  }

  // ---- Blush: diffused, apples of cheeks swept up ----
  if (blush) {
    const a = skinAwareOpacity(blush, sel.intensity, skinLum) * 0.9;
    wash(lctx, cheekL.x + faceW * 0.03, cheekL.y + faceW * 0.02, faceW * 0.27, faceW * 0.17, blush.hex, a, -0.35);
    wash(lctx, cheekR.x - faceW * 0.03, cheekR.y + faceW * 0.02, faceW * 0.27, faceW * 0.17, blush.hex, a, 0.35);
  }

  // ---- Eyeshadow: lid wash above the eye only, plus brow bone shimmer ----
  if (shadow) {
    const a = skinAwareOpacity(shadow, sel.intensity, skinLum) * 0.95;
    for (const eyeIdx of [LEFT_EYE, RIGHT_EYE]) {
      const eye = P(eyeIdx);
      const c = centroid(eye);
      const eyeW = Math.max(...eye.map((p) => p.x)) - Math.min(...eye.map((p) => p.x));
      lctx.save();
      // clip to above eye centre so shadow never covers the eyeball
      lctx.beginPath();
      lctx.rect(c.x - eyeW, c.y - eyeW * 1.1, eyeW * 2, eyeW * 1.12);
      lctx.clip();
      wash(lctx, c.x, c.y - eyeW * 0.30, eyeW * 0.72, eyeW * 0.46, shadow.hex, a);
      wash(lctx, c.x, c.y - eyeW * 0.52, eyeW * 0.55, eyeW * 0.30, blendHex(shadow.hex, "#ffffff", 0.45), a * 0.5);
      lctx.restore();
    }
  }

  // Composite powder layer: blurred feather + soft-light keeps skin texture
  ctx.save();
  ctx.globalCompositeOperation = "soft-light";
  ctx.globalAlpha = 0.95;
  ctx.filter = "blur(" + Math.max(2, faceW * 0.012) + "px)";
  ctx.drawImage(layer, 0, 0);
  ctx.filter = "none";
  ctx.globalCompositeOperation = "multiply";
  ctx.globalAlpha = 0.5;
  ctx.drawImage(layer, 0, 0);
  ctx.restore();
  lctx.clearRect(0, 0, W, H);

  // ---- Brows: soft fill along brow line ----
  for (const browIdx of [LEFT_BROW, RIGHT_BROW]) {
    const pts = P(browIdx);
    lctx.strokeStyle = rgba("#3a241c", 0.34);
    lctx.lineWidth = Math.max(2, faceW * 0.020);
    lctx.lineCap = "round";
    lctx.lineJoin = "round";
    path(lctx, pts, false);
    lctx.stroke();
  }

  // ---- Eyeliner: thin upper-lid line with a small wing ----
  if (sel.liner) {
    for (const eyeIdx of [LEFT_EYE, RIGHT_EYE]) {
      const upper = P(eyeIdx.slice(0, 8));
      const c = centroid(P(eyeIdx));
      const outer = upper.reduce((a, p) => (Math.abs(p.x - c.x) > Math.abs(a.x - c.x) ? p : a), upper[0]);
      const dir = outer.x < c.x ? -1 : 1;
      const wing = { x: outer.x + dir * faceW * 0.045, y: outer.y - faceW * 0.028 };
      lctx.strokeStyle = rgba("#221016", 0.82);
      lctx.lineWidth = Math.max(1.4, faceW * 0.009);
      lctx.lineCap = "round";
      lctx.lineJoin = "round";
      path(lctx, [...upper, wing], false);
      lctx.stroke();
    }
  }

  // ---- Lipstick: gradient (deep edge → lighter centre), feathered, gloss ----
  if (lip) {
    const outer = P(LIP_OUTER);
    const inner = P(LIP_INNER);
    const c = centroid(outer);
    const lipW = Math.max(...outer.map((p) => p.x)) - Math.min(...outer.map((p) => p.x));
    const alpha = skinAwareOpacity(lip, sel.intensity, skinLum);
    const grad = lctx.createRadialGradient(c.x, c.y, lipW * 0.05, c.x, c.y, lipW * 0.58);
    grad.addColorStop(0, rgba(blendHex(lip.hex, "#ffffff", 0.20), alpha));
    grad.addColorStop(0.65, rgba(lip.hex, alpha));
    grad.addColorStop(1, rgba(blendHex(lip.hex, "#2a0a12", 0.28), alpha));
    lctx.beginPath();
    outer.forEach((pt, i) => (i === 0 ? lctx.moveTo(pt.x, pt.y) : lctx.lineTo(pt.x, pt.y)));
    lctx.closePath();
    inner.forEach((pt, i) => (i === 0 ? lctx.moveTo(pt.x, pt.y) : lctx.lineTo(pt.x, pt.y)));
    lctx.closePath();
    lctx.fillStyle = grad;
    lctx.fill("evenodd");
    // lip liner edge, very soft
    path(lctx, outer);
    lctx.strokeStyle = rgba(blendHex(lip.hex, "#2a0a12", 0.35), alpha * 0.55);
    lctx.lineWidth = Math.max(1, faceW * 0.006);
    lctx.stroke();
    // gloss highlight on lower lip
    const shine = finishShine(lip.finish) * sel.intensity;
    if (shine > 0.03) {
      lctx.save();
      path(lctx, outer);
      lctx.clip();
      wash(lctx, c.x - lipW * 0.10, c.y + lipW * 0.10, lipW * 0.30, lipW * 0.11, "#ffffff", shine * 0.75, -0.15);
      wash(lctx, c.x + lipW * 0.16, c.y + lipW * 0.06, lipW * 0.14, lipW * 0.06, "#ffffff", shine * 0.5, -0.15);
      lctx.restore();
    }
  }

  // Composite detail layer (brows/liner/lips): slight blur = feathered edges,
  // normal blend at high alpha so colour reads true, multiply pass for depth.
  ctx.save();
  ctx.filter = "blur(" + Math.max(1, faceW * 0.004) + "px)";
  ctx.globalAlpha = 0.96;
  ctx.drawImage(layer, 0, 0);
  ctx.filter = "none";
  ctx.globalCompositeOperation = "multiply";
  ctx.globalAlpha = 0.16;
  ctx.drawImage(layer, 0, 0);
  ctx.restore();
}

export default function Studio() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const landmarkerRef = useRef<{ detectForVideo: (v: HTMLVideoElement, t: number) => { faceLandmarks: Pt[][] }; detect: (img: HTMLImageElement) => { faceLandmarks: Pt[][] } } | null>(null);
  const photoRef = useRef<HTMLImageElement | null>(null);
  const modelImgRef = useRef<HTMLImageElement | null>(null);
  const modelLmRef = useRef<Pt[] | null>(null);
  const modelIdRef = useRef(DEFAULT_MODEL_ID);
  const photoLmRef = useRef<Pt[] | null>(null);
  const smoothRef = useRef<Pt[] | null>(null);
  const skinLumRef = useRef(0.62);
  const selRef = useRef<Selection>(DEFAULT_SELECTION);
  const modeRef = useRef<Mode>("choose");
  const compareRef = useRef<number | null>(null); // 0..1 split, null = full makeup
  const layerRef = useRef<HTMLCanvasElement | null>(null);
  const frameRef = useRef<HTMLCanvasElement | null>(null);

  const [mode, setMode] = useState<Mode>("demo");
  const [sel, setSel] = useState<Selection>(DEFAULT_SELECTION);
  const [tab, setTab] = useState<Category>("lipstick");
  const [message, setMessage] = useState("Pick a model in your skin tone, try shades on her, then start the camera for your own face.");
  const [modelId, setModelId] = useState(DEFAULT_MODEL_ID);
  const [modelBusy, setModelBusy] = useState(true);
  const [diag, setDiag] = useState("model: loading real portrait…");
  const [lookName, setLookName] = useState("");
  const [savedMsg, setSavedMsg] = useState("");
  const [compare, setCompare] = useState(100); // % makeup shown

  useEffect(() => {
    // localStorage is client-only; load after mount to avoid hydration mismatch
    const s = loadSelection();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- client-only localStorage, post-hydration
    setSel(s);
    selRef.current = s;
    const q = new URLSearchParams(window.location.search);
    if (q.get("mode") === "demo") setMode("demo");
  }, []);

  const updateSel = useCallback((patch: Partial<Selection>) => {
    setSel((prev) => {
      const next = { ...prev, ...patch };
      selRef.current = next;
      saveSelection(next);
      return next;
    });
  }, []);

  useEffect(() => { modeRef.current = mode; }, [mode]);
  useEffect(() => { compareRef.current = compare >= 100 ? null : compare / 100; }, [compare]);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    smoothRef.current = null;
  }, []);
  useEffect(() => stopCamera, [stopCamera]);

  async function loadLandmarker(runningMode: "VIDEO" | "IMAGE") {
    const vision = await import("@mediapipe/tasks-vision");
    const fileset = await vision.FilesetResolver.forVisionTasks(WASM_URL);
    const make = (delegate: "GPU" | "CPU") =>
      vision.FaceLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: MODEL_URL, delegate },
        runningMode, numFaces: 1,
        minFaceDetectionConfidence: 0.4, minFacePresenceConfidence: 0.4, minTrackingConfidence: 0.4,
      });
    try {
      return { lm: await make("GPU"), delegate: "GPU" };
    } catch {
      const lm = await make("CPU");
      return { lm, delegate: "CPU" };
    }
  }

  async function startCamera() {
    setMode("camera-loading");
    setMessage("Starting camera…");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 1280 }, facingMode: "user" },
        audio: false,
      });
      streamRef.current = stream;
      const video = videoRef.current!;
      video.playsInline = true;
      video.muted = true;
      video.srcObject = stream;
      await video.play();
      await new Promise<void>((resolve, reject) => {
        const t = setTimeout(() => reject(new Error("Camera metadata timeout (8s)")), 8000);
        const check = () => {
          if (video.videoWidth > 0 && video.readyState >= 2) { clearTimeout(t); resolve(); }
          else requestAnimationFrame(check);
        };
        check();
      });
      setMessage("Camera on. Loading face model…");
      const { lm, delegate } = await loadLandmarker("VIDEO");
      landmarkerRef.current = lm as typeof landmarkerRef.current;
      smoothRef.current = null;
      setDiag("camera: " + video.videoWidth + "×" + video.videoHeight + " · model: ready · " + delegate);
      setMode("camera");
      setMessage("Live — makeup is feathered and blended, and follows you smoothly. Drag the before/after slider to compare.");
    } catch (e) {
      stopCamera();
      setMode("demo");
      const msg = e instanceof Error ? e.message : String(e);
      setDiag("camera/model error: " + msg);
      setMessage("Camera or model unavailable: " + msg + " — models and photo upload still work.");
    }
  }

  async function onPhoto(file: File) {
    try {
      setMessage("Loading photo + face model…");
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.src = url;
      await img.decode();
      photoRef.current = img;
      const { lm, delegate } = await loadLandmarker("IMAGE");
      const result = lm.detect(img);
      photoLmRef.current = result.faceLandmarks?.[0] ?? null;
      setDiag("photo: " + img.naturalWidth + "×" + img.naturalHeight + " · " + delegate + " · face: " + (photoLmRef.current ? "found ✓" : "not found"));
      setMode("photo");
      setMessage(photoLmRef.current
        ? "Face found — shades apply live. Nothing was uploaded; detection is on-device."
        : "No face detected in that photo. Try a clearer front-facing selfie, or pick a model below.");
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setDiag("photo error: " + msg);
      setMessage("Photo mode failed: " + msg);
    }
  }

  const loadModel = useCallback(async (id: string) => {
    const model = demoModelById(id);
    modelIdRef.current = model.id;
    setModelId(model.id);
    setModelBusy(true);
    setDiag("model: " + model.label + " · loading portrait + face model…");
    try {
      const img = new Image();
      img.src = model.src;
      await img.decode();
      if (modelIdRef.current !== model.id) return; // switched meanwhile
      modelImgRef.current = img;
      modelLmRef.current = null;
      const { lm, delegate } = await loadLandmarker("IMAGE");
      if (modelIdRef.current !== model.id) return;
      const result = lm.detect(img);
      modelLmRef.current = result.faceLandmarks?.[0] ?? null;
      // sample skin luminance at cheek for skin-aware opacity on this model
      if (modelLmRef.current) {
        try {
          const c = document.createElement("canvas");
          c.width = img.naturalWidth; c.height = img.naturalHeight;
          const cx = c.getContext("2d", { willReadFrequently: true })!;
          cx.drawImage(img, 0, 0);
          const cheek = modelLmRef.current[LEFT_CHEEK];
          const px = cx.getImageData(Math.min(c.width - 1, Math.max(0, (cheek.x * c.width) | 0)), Math.min(c.height - 1, Math.max(0, (cheek.y * c.height) | 0)), 1, 1).data;
          skinLumRef.current = (0.2126 * px[0] + 0.7152 * px[1] + 0.0722 * px[2]) / 255;
        } catch { /* keep previous */ }
      }
      setDiag("model: " + model.label + " skin · " + delegate + " · face: " + (modelLmRef.current ? "found ✓ makeup live" : "not found"));
      setMessage(modelLmRef.current
        ? model.label + " model on — every shade re-renders on her real face. Switch skin tones below, or start the camera for yours."
        : "Face detection missed on this model — try another skin tone or the camera.");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "face model could not load (network)";
      setDiag("model error: " + msg);
      setMessage("Model failed to load: " + msg);
    } finally {
      if (modelIdRef.current === model.id) setModelBusy(false);
    }
  }, []);

  useEffect(() => {
    // load default real model on mount (client-only image + MediaPipe)
    // eslint-disable-next-line react-hooks/set-state-in-effect -- async model load on mount
    void loadModel(DEFAULT_MODEL_ID);
  }, [loadModel]);

  function startDemo() {
    stopCamera();
    setMode("demo");
    void loadModel(modelIdRef.current);
  }

  // Render loop — canvas sized to container × DPR (capped 2), exact cover-fit mapping
  useEffect(() => {
    let raf = 0;
    let lastVideoTime = -1;
    let frames = 0;
    let fpsAt = performance.now();
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const canvas = canvasRef.current;
      const wrap = wrapRef.current;
      if (!canvas || !wrap) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const cw = wrap.clientWidth;
      const ch = Math.round(cw * 1.22);
      const W = Math.round(cw * dpr);
      const H = Math.round(ch * dpr);
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      if (!layerRef.current) layerRef.current = document.createElement("canvas");
      if (!frameRef.current) frameRef.current = document.createElement("canvas");
      const layer = layerRef.current, frame = frameRef.current;
      if (layer.width !== W || layer.height !== H) { layer.width = W; layer.height = H; }
      if (frame.width !== W || frame.height !== H) { frame.width = W; frame.height = H; }
      const ctx = canvas.getContext("2d");
      const fctx = frame.getContext("2d", { willReadFrequently: true });
      if (!ctx || !fctx) return;
      const m = modeRef.current;
      let lm: Pt[] | null = null;
      let mirror = false;
      let transform = coverTransform(W, H, W, H);

      if (m === "camera" && videoRef.current && videoRef.current.videoWidth > 0) {
        const video = videoRef.current;
        transform = coverTransform(video.videoWidth, video.videoHeight, W, H);
        fctx.save();
        fctx.translate(W, 0);
        fctx.scale(-1, 1);
        // draw in unmirrored space coordinates, flipped by transform
        fctx.drawImage(video, W - (transform.dx + transform.dw), transform.dy, transform.dw, transform.dh);
        fctx.restore();
        mirror = true;
        if (landmarkerRef.current && video.currentTime !== lastVideoTime) {
          lastVideoTime = video.currentTime;
          try {
            const res = landmarkerRef.current.detectForVideo(video, performance.now());
            const raw = res.faceLandmarks?.[0] ?? null;
            if (raw) {
              smoothRef.current = smoothLandmarks(smoothRef.current, raw, 0.45);
              // sample skin luminance at cheek for skin-aware opacity
              const cheek = mapLandmark(smoothRef.current[LEFT_CHEEK], transform, W, true);
              try {
                const px = fctx.getImageData(Math.max(0, Math.min(W - 1, cheek.x | 0)), Math.max(0, Math.min(H - 1, cheek.y | 0)), 1, 1).data;
                skinLumRef.current = skinLumRef.current * 0.9 + ((0.2126 * px[0] + 0.7152 * px[1] + 0.0722 * px[2]) / 255) * 0.1;
              } catch { /* tainted or out of bounds */ }
            }
            frames++;
            const now = performance.now();
            if (now - fpsAt >= 1000) {
              setDiag("camera: live · face: " + (raw ? "found ✓" : "not found — face the camera") + " · " + frames + " fps");
              frames = 0; fpsAt = now;
            }
          } catch (e) {
            setDiag("tracking error: " + (e instanceof Error ? e.message : String(e)));
          }
        }
        lm = smoothRef.current;
      } else if (m === "photo" && photoRef.current) {
        const img = photoRef.current;
        transform = coverTransform(img.naturalWidth, img.naturalHeight, W, H);
        fctx.drawImage(img, transform.dx, transform.dy, transform.dw, transform.dh);
        lm = photoLmRef.current;
        mirror = false;
      } else if (modelImgRef.current) {
        const img = modelImgRef.current;
        transform = coverTransform(img.naturalWidth, img.naturalHeight, W, H);
        fctx.drawImage(img, transform.dx, transform.dy, transform.dw, transform.dh);
        lm = modelLmRef.current;
        mirror = false;
      } else {
        const bg = fctx.createLinearGradient(0, 0, W, H);
        bg.addColorStop(0, "#f7e8e2"); bg.addColorStop(1, "#e9c8cf");
        fctx.fillStyle = bg; fctx.fillRect(0, 0, W, H);
        fctx.fillStyle = "#7a4a58";
        fctx.font = "600 " + Math.round(W * 0.035) + "px sans-serif";
        fctx.textAlign = "center";
        fctx.fillText("Loading model…", W / 2, H / 2);
        lm = null;
      }

      ctx.drawImage(frame, 0, 0);
      const split = compareRef.current;
      if (lm) {
        if (split === null) {
          drawMakeup(ctx, layer, frame, lm, W, H, selRef.current, transform, mirror, skinLumRef.current);
        } else {
          // before/after: makeup only right of the split line
          ctx.save();
          ctx.beginPath();
          ctx.rect(W * split, 0, W * (1 - split), H);
          ctx.clip();
          drawMakeup(ctx, layer, frame, lm, W, H, selRef.current, transform, mirror, skinLumRef.current);
          ctx.restore();
          ctx.fillStyle = "rgba(255,255,255,0.95)";
          ctx.fillRect(W * split - 1.5, 0, 3, H);
          ctx.beginPath();
          ctx.arc(W * split, H / 2, 20 * dpr, 0, Math.PI * 2);
          ctx.fillStyle = "#111111";
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.font = "bold " + 15 * dpr + "px sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("↔", W * split, H / 2);
          ctx.font = "bold " + 11 * dpr + "px sans-serif";
          ctx.fillText("BEFORE", W * split / 2, 24 * dpr);
          ctx.fillText("AFTER", W * split + (W * (1 - split)) / 2, 24 * dpr);
        }
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  function snapshot() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "glamcam-look.png";
      a.click();
      URL.revokeObjectURL(a.href);
      setSavedMsg("Snapshot downloaded 💄");
    }, "image/png");
  }

  function saveLook() {
    const look = makeLook(lookName, sel.lipstick, sel.blush, sel.eyeshadow, sel.intensity, Date.now());
    saveLooks(addLook(loadLooks(), look));
    setLookName("");
    setSavedMsg("Saved “" + look.name + "” to My Looks ✓");
  }

  const active = shadeById(sel[tab]);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <section className="min-w-0">
        <div ref={wrapRef} className="relative overflow-hidden rounded-[28px] bg-[#f3d9d7] shadow-[0_24px_60px_rgba(120,40,70,0.22)] ring-1 ring-black/10">
          <canvas ref={canvasRef} className="block aspect-[1/1.22] w-full max-w-full" />
          <video ref={videoRef} playsInline muted className="hidden" />
          <span className="absolute left-4 top-4 rounded-full bg-black px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-white">
            {mode === "camera" ? "● Live try-on" : mode === "photo" ? "Photo try-on" : "Model try-on"}
          </span>
          {active && (
            <span className="absolute bottom-4 left-4 flex items-center gap-2 rounded-full bg-white/92 py-1 pl-1 pr-3 text-sm font-semibold text-neutral-900 shadow">
              <span className="h-7 w-7 rounded-full ring-1 ring-black/15" style={{ background: active.hex }} />
              {active.name} · <span className="capitalize text-neutral-500">{active.finish}</span>
            </span>
          )}
        </div>

        <label className="mt-4 block text-xs font-bold uppercase tracking-[0.18em] text-neutral-500">
          Before / after — drag
          <input type="range" min={0} max={100} value={compare} onChange={(e) => setCompare(Number(e.target.value))} className="mt-1 w-full" aria-label="Before after comparison" />
        </label>
        <p className="mt-2 rounded-2xl bg-neutral-950 px-4 py-2.5 font-mono text-xs text-pink-200">{diag}</p>
        <p className="mt-2 text-sm text-neutral-600">{message}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button onClick={startCamera} className="btn-glam bg-black text-white">📷 Live camera</button>
          <label className="btn-glam cursor-pointer bg-white text-neutral-900 ring-1 ring-neutral-300">
            Upload selfie
            <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && onPhoto(e.target.files[0])} />
          </label>
          <button onClick={startDemo} className="btn-glam bg-pink-100 text-pink-950">Models</button>
          <button onClick={snapshot} className="btn-glam bg-[#e91e63] text-white">⬇ Snapshot</button>
        </div>

        <div className="mt-5">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-neutral-500">
            Try on a model — every skin tone {modelBusy && mode === "demo" ? "· loading…" : ""}
          </p>
          <div className="mt-2 flex gap-3 overflow-x-auto pb-1" role="radiogroup" aria-label="Model skin tone">
            {DEMO_MODELS.map((m) => (
              <button key={m.id} role="radio" aria-checked={modelId === m.id}
                onClick={() => { stopCamera(); setMode("demo"); void loadModel(m.id); }}
                className="shrink-0 text-center">
                {/* eslint-disable-next-line @next/next/no-img-element -- local model thumbs */}
                <img src={m.src} alt={m.label + " skin model"} width={64} height={64}
                  className={"h-16 w-16 rounded-full object-cover object-top transition active:scale-95 " +
                    (modelId === m.id && mode === "demo" ? "ring-[3px] ring-[#e91e63] ring-offset-2" : "ring-1 ring-black/15")} />
                <span className={"mt-1 block text-[11px] font-bold " + (modelId === m.id && mode === "demo" ? "text-[#c2185b]" : "text-neutral-500")}>{m.label}</span>
              </button>
            ))}
          </div>
          <p className="mt-1 text-xs text-neutral-400">Real models, fair to rich deep — shades adapt to each skin tone. Photos: Unsplash &amp; Pexels.</p>
        </div>
      </section>

      <section className="min-w-0 rounded-[28px] bg-white p-5 shadow-[0_18px_45px_rgba(120,40,70,0.12)] ring-1 ring-neutral-200/70 sm:p-7">
        <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-[#e91e63]">Virtual try-on studio</p>
        <h1 className="mt-1 font-serif text-4xl leading-[1.05] text-neutral-950 sm:text-5xl">
          Your face, <span className="italic text-[#e91e63]">but make it glam.</span>
        </h1>
        <p className="mt-3 text-neutral-600">
          Feathered, blended, skin-aware makeup tracked to 478 landmarks — no painted-on polygons,
          no jitter. Everything runs on your device.
        </p>

        <div className="mt-6 flex gap-2" role="tablist" aria-label="Makeup category">
          {(["lipstick", "blush", "eyeshadow"] as Category[]).map((c) => (
            <button key={c} role="tab" aria-selected={tab === c} onClick={() => setTab(c)}
              className={"flex-1 rounded-full px-3 py-2.5 text-sm font-bold capitalize transition " +
                (tab === c ? "bg-black text-white" : "bg-neutral-100 text-neutral-600 hover:bg-pink-50")}>
              {c}
              <span className="block text-[11px] font-medium normal-case opacity-70">{shadeById(sel[c])?.name}</span>
            </button>
          ))}
        </div>

        {/* NYX-style shade carousel */}
        <div className="-mx-1 mt-4 flex gap-3 overflow-x-auto px-1 pb-2" aria-label={tab + " shades"}>
          {shadesIn(tab).map((s: Shade) => (
            <button key={s.id} onClick={() => updateSel({ [tab]: s.id } as Partial<Selection>)} className="w-[72px] shrink-0 text-center">
              <span className={"swatch mx-auto block h-16 w-12 transition active:scale-95 " +
                (sel[tab] === s.id ? "ring-[3px] ring-black ring-offset-2" : "ring-1 ring-black/10")}
                style={{ background: "linear-gradient(160deg," + blendHex(s.hex, "#ffffff", 0.35) + "," + s.hex + " 55%," + blendHex(s.hex, "#000000", 0.25) + ")" }} />
              <span className="mt-1.5 block text-[11px] font-semibold leading-tight text-neutral-800">{s.name}</span>
              <span className="block text-[10px] uppercase tracking-wide text-neutral-400">{s.finish}</span>
            </button>
          ))}
        </div>
        {active && <p className="text-sm text-neutral-500">{active.name} — {active.vibe}. For {active.undertones.join("/")} undertones, {active.depths.join("/")} skin.</p>}

        <label className="mt-5 block text-sm font-bold text-neutral-900">
          Intensity — {Math.round(sel.intensity * 100)}%
          <input type="range" min={0.15} max={1} step={0.01} value={sel.intensity}
            onChange={(e) => updateSel({ intensity: Number(e.target.value) })} className="mt-1 w-full" />
        </label>

        <div className="mt-4 flex flex-wrap gap-2">
          {([["glow", "✨ Foundation glow"], ["contour", "◐ Contour + highlight"], ["liner", "〰 Eyeliner + brows"]] as const).map(([key, label]) => (
            <button key={key} onClick={() => updateSel({ [key]: !sel[key] } as Partial<Selection>)}
              aria-pressed={sel[key]}
              className={"rounded-full px-4 py-2 text-sm font-semibold transition " +
                (sel[key] ? "bg-[#e91e63] text-white" : "bg-neutral-100 text-neutral-500")}>
              {label} {sel[key] ? "on" : "off"}
            </button>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap gap-2 border-t border-neutral-100 pt-5">
          <input value={lookName} onChange={(e) => setLookName(e.target.value)}
            placeholder="Name this look — e.g. Date night"
            className="min-w-0 flex-1 rounded-full border border-neutral-300 bg-white px-4 py-2.5 text-sm text-neutral-900 outline-none focus:border-[#e91e63]" />
          <button onClick={saveLook} className="btn-glam bg-black text-white">Save look</button>
        </div>
        {savedMsg && <p className="mt-2 text-sm font-semibold text-[#c2185b]">{savedMsg} <Link href="/looks" className="underline">View My Looks →</Link></p>}
        <p className="mt-4 text-xs text-neutral-400">
          Wearing: {SHADES.filter((s) => [sel.lipstick, sel.blush, sel.eyeshadow].includes(s.id)).map((s) => s.name).join(" · ")}
          {" · "}<Link href="/match" className="font-semibold text-[#c2185b] underline">Not sure? Take the shade match quiz</Link>
        </p>
      </section>
    </div>
  );
}
