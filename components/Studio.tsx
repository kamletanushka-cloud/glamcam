"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  SHADES, shadeById, shadesIn, shadeRgba, finishShine, recommend, undertoneHint,
  pointsFromLandmarks, centroid, faceScale, demoLandmarks, makeLook, addLook,
  LIP_OUTER, LIP_INNER, LEFT_EYE, RIGHT_EYE, LEFT_CHEEK, RIGHT_CHEEK,
  type Category, type Pt, type Undertone, type Depth,
} from "@/lib/makeup";
import { loadLooks, saveLooks, loadSelection, saveSelection, DEFAULT_SELECTION, type Selection } from "@/lib/store";

const WASM_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm";
const MODEL_URL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

type Mode = "choose" | "camera-loading" | "camera" | "photo" | "demo";

function drawMakeup(ctx: CanvasRenderingContext2D, lm: Pt[], W: number, H: number, sel: Selection, mirror: boolean) {
  const lip = shadeById(sel.lipstick);
  const blush = shadeById(sel.blush);
  const shadow = shadeById(sel.eyeshadow);
  const scale = faceScale(lm, W);

  // Eyeshadow: soft wash above each eye
  if (shadow) {
    for (const eyeIdx of [LEFT_EYE, RIGHT_EYE]) {
      const c = centroid(pointsFromLandmarks(lm, eyeIdx, W, H, mirror));
      const rx = scale * 0.34;
      const ry = scale * 0.2;
      const g = ctx.createRadialGradient(c.x, c.y - ry * 0.5, 2, c.x, c.y - ry * 0.5, rx);
      g.addColorStop(0, shadeRgba(shadow, sel.intensity * 0.85));
      g.addColorStop(1, shadeRgba(shadow, 0));
      ctx.save();
      ctx.translate(c.x, c.y - ry * 0.45);
      ctx.scale(1, ry / rx);
      ctx.translate(-c.x, -(c.y - ry * 0.45));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(c.x, c.y - ry * 0.45, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      // Liner: dark arc along upper lid
      const upper = pointsFromLandmarks(lm, eyeIdx.slice(0, 8), W, H, mirror);
      ctx.strokeStyle = "rgba(43,24,32,0.75)";
      ctx.lineWidth = Math.max(2, scale * 0.035);
      ctx.lineCap = "round";
      ctx.beginPath();
      upper.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();
    }
  }

  // Blush: soft cheek ellipses
  if (blush) {
    for (const idx of [LEFT_CHEEK, RIGHT_CHEEK]) {
      const p = pointsFromLandmarks(lm, [idx], W, H, mirror)[0];
      if (!p) continue;
      const r = scale * 0.52;
      const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, r);
      g.addColorStop(0, shadeRgba(blush, sel.intensity * 0.75));
      g.addColorStop(1, shadeRgba(blush, 0));
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(1, 0.62);
      ctx.translate(-p.x, -p.y);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Lipstick: outer polygon minus inner mouth, finish-aware shine
  if (lip) {
    const outer = pointsFromLandmarks(lm, LIP_OUTER, W, H, mirror);
    const inner = pointsFromLandmarks(lm, LIP_INNER, W, H, mirror);
    ctx.beginPath();
    outer.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    inner.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    ctx.fillStyle = shadeRgba(lip, sel.intensity);
    ctx.fill("evenodd");
    const shine = finishShine(lip.finish) * sel.intensity;
    if (shine > 0.03) {
      const c = centroid(outer);
      const g = ctx.createRadialGradient(c.x, c.y + scale * 0.06, 1, c.x, c.y + scale * 0.06, scale * 0.34);
      g.addColorStop(0, "rgba(255,255,255," + shine.toFixed(3) + ")");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.save();
      ctx.beginPath();
      outer.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.closePath();
      ctx.clip();
      ctx.fillStyle = g;
      ctx.fillRect(c.x - scale * 0.4, c.y - scale * 0.2, scale * 0.8, scale * 0.45);
      ctx.restore();
    }
  }
}

function drawDemoFace(ctx: CanvasRenderingContext2D, W: number, H: number) {
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#f9e3dc");
  bg.addColorStop(1, "#f3cfd4");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  const cx = W / 2;
  // Hair
  ctx.fillStyle = "#4a2c33";
  ctx.beginPath();
  ctx.ellipse(cx, H * 0.44, W * 0.36, H * 0.40, 0, 0, Math.PI * 2);
  ctx.fill();
  // Face
  const skin = ctx.createRadialGradient(cx, H * 0.42, 20, cx, H * 0.48, W * 0.3);
  skin.addColorStop(0, "#f6cfae");
  skin.addColorStop(1, "#eab18c");
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(cx, H * 0.47, W * 0.29, H * 0.31, 0, 0, Math.PI * 2);
  ctx.fill();
  // Brows
  ctx.strokeStyle = "#4a2c33";
  ctx.lineWidth = Math.max(3, W * 0.008);
  ctx.lineCap = "round";
  for (const ex of [0.38, 0.62]) {
    ctx.beginPath();
    ctx.arc(W * ex, H * 0.395, W * 0.052, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }
  // Eyes
  for (const ex of [0.38, 0.62]) {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(W * ex, H * 0.42, W * 0.045, H * 0.018, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3a2229";
    ctx.beginPath();
    ctx.arc(W * ex, H * 0.42, W * 0.016, 0, Math.PI * 2);
    ctx.fill();
  }
  // Nose
  ctx.strokeStyle = "rgba(160,100,80,0.7)";
  ctx.lineWidth = Math.max(2, W * 0.005);
  ctx.beginPath();
  ctx.moveTo(cx, H * 0.46);
  ctx.quadraticCurveTo(cx + W * 0.012, H * 0.54, cx - W * 0.014, H * 0.565);
  ctx.stroke();
  // Natural lips base
  ctx.fillStyle = "#c98a84";
  ctx.beginPath();
  ctx.ellipse(cx, H * 0.68, W * 0.085, H * 0.03, 0, 0, Math.PI * 2);
  ctx.fill();
}

export default function Studio() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const landmarkerRef = useRef<{ detectForVideo: (v: HTMLVideoElement, t: number) => { faceLandmarks: Pt[][] }; detect: (img: HTMLImageElement) => { faceLandmarks: Pt[][] }; close?: () => void } | null>(null);
  const photoRef = useRef<HTMLImageElement | null>(null);
  const photoLmRef = useRef<Pt[] | null>(null);
  const selRef = useRef<Selection>(DEFAULT_SELECTION);
  const modeRef = useRef<Mode>("choose");
  const compareRef = useRef(false);
  const diagRef = useRef({ face: false, fps: 0, error: "" });

  const [mode, setMode] = useState<Mode>("choose");
  const [sel, setSel] = useState<Selection>(DEFAULT_SELECTION);
  const [tab, setTab] = useState<Category>("lipstick");
  const [message, setMessage] = useState("Pick a shade, then start the camera — or try the demo face.");
  const [diag, setDiag] = useState("camera: off · model: not loaded · face: — · — fps");
  const [lookName, setLookName] = useState("");
  const [savedMsg, setSavedMsg] = useState("");
  const [undertone, setUndertone] = useState<Undertone>("neutral");
  const [depth, setDepth] = useState<Depth>("medium");

  useEffect(() => {
    const s = loadSelection();
    setSel(s);
    selRef.current = s;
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

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);
  useEffect(() => stopCamera, [stopCamera]);

  async function loadLandmarker(runningMode: "VIDEO" | "IMAGE") {
    const vision = await import("@mediapipe/tasks-vision");
    const fileset = await vision.FilesetResolver.forVisionTasks(WASM_URL);
    const make = (delegate: "GPU" | "CPU") =>
      vision.FaceLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: MODEL_URL, delegate },
        runningMode,
        numFaces: 1,
        minFaceDetectionConfidence: 0.4,
        minFacePresenceConfidence: 0.4,
        minTrackingConfidence: 0.4,
      });
    try {
      return { lm: await make("GPU"), delegate: "GPU" };
    } catch (e) {
      const lm = await make("CPU");
      return { lm, delegate: "CPU (GPU failed: " + (e instanceof Error ? e.message : String(e)) + ")" };
    }
  }

  async function startCamera() {
    setMode("camera-loading");
    setMessage("Starting camera…");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 720 }, height: { ideal: 960 }, facingMode: "user" },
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
      setMessage("Camera on " + video.videoWidth + "×" + video.videoHeight + ". Loading face model…");
      const { lm, delegate } = await loadLandmarker("VIDEO");
      landmarkerRef.current = lm as typeof landmarkerRef.current;
      setDiag("camera: on " + video.videoWidth + "×" + video.videoHeight + " · model: ready · " + delegate + " · face: searching…");
      setMode("camera");
      setMessage("Model ready (" + delegate + "). Hold still a second — makeup follows your face. Hold Compare to see before.");
    } catch (e) {
      stopCamera();
      setMode("choose");
      const msg = e instanceof Error ? e.message : String(e);
      setDiag("camera/model error: " + msg);
      setMessage("Camera or model unavailable: " + msg + " — demo face and photo upload still work.");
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
      setDiag("photo: " + img.naturalWidth + "×" + img.naturalHeight + " · model: ready · " + delegate + " · face: " + (photoLmRef.current ? "found ✓" : "not found"));
      setMode("photo");
      setMessage(photoLmRef.current
        ? "Face found in your photo — shades apply live. Nothing was uploaded; detection is on-device."
        : "No face detected in that photo. Try a clearer front-facing selfie, or use the demo face.");
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setDiag("photo error: " + msg);
      setMessage("Photo mode failed: " + msg);
    }
  }

  function startDemo() {
    stopCamera();
    setMode("demo");
    setDiag("demo face · model: not needed · face: illustrated ✓");
    setMessage("Demo face — every shade, slider and snapshot works. Camera gives the real try-on.");
  }

  // Render loop: runs in every mode so shades preview instantly
  useEffect(() => {
    let raf = 0;
    let lastVideoTime = -1;
    let frames = 0;
    let fpsAt = performance.now();
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const W = canvas.width;
      const H = canvas.height;
      const m = modeRef.current;
      let lm: Pt[] | null = null;
      let mirror = false;

      if (m === "camera" && videoRef.current && videoRef.current.videoWidth > 0) {
        const video = videoRef.current;
        // Cover-fit mirrored video
        const scale = Math.max(W / video.videoWidth, H / video.videoHeight);
        const dw = video.videoWidth * scale;
        const dh = video.videoHeight * scale;
        ctx.save();
        ctx.translate(W, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(video, (W - dw) / 2, (H - dh) / 2, dw, dh);
        ctx.restore();
        mirror = true;
        if (landmarkerRef.current && video.currentTime !== lastVideoTime) {
          lastVideoTime = video.currentTime;
          try {
            const res = landmarkerRef.current.detectForVideo(video, performance.now());
            lm = res.faceLandmarks?.[0] ?? null;
            // Landmarks are in video space; cover-fit crop offsets are small on phones,
            // mapping normalized coords straight to canvas is the standard approximation.
            diagRef.current.face = !!lm;
            diagRef.current.error = "";
            frames++;
            const now = performance.now();
            if (now - fpsAt >= 1000) {
              diagRef.current.fps = frames;
              frames = 0;
              fpsAt = now;
              setDiag("camera: on · model: ready · face: " + (diagRef.current.face ? "found ✓" : "not found — face the camera") + " · " + diagRef.current.fps + " fps");
            }
          } catch (e) {
            const msg = e instanceof Error ? e.message : String(e);
            if (diagRef.current.error !== msg) {
              diagRef.current.error = msg;
              setDiag("tracking error: " + msg);
              setMessage("Tracking error: " + msg);
            }
          }
        }
        (canvas as unknown as { _lm?: Pt[] | null })._lm = lm ?? (canvas as unknown as { _lm?: Pt[] | null })._lm ?? null;
        lm = (canvas as unknown as { _lm?: Pt[] | null })._lm ?? null;
      } else if (m === "photo" && photoRef.current) {
        const img = photoRef.current;
        const scale = Math.max(W / img.naturalWidth, H / img.naturalHeight);
        const dw = img.naturalWidth * scale;
        const dh = img.naturalHeight * scale;
        ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
        lm = photoLmRef.current;
      } else {
        drawDemoFace(ctx, W, H);
        lm = demoLandmarks();
      }

      if (lm && !compareRef.current) {
        drawMakeup(ctx, lm, W, H, selRef.current, mirror);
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

  const recs = recommend(undertone, depth, "lipstick").slice(0, 4);

  return (
    <div className="grid gap-6 pt-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <section>
        <div className="arch gloss-card relative overflow-hidden p-2">
          <canvas ref={canvasRef} width={720} height={900} className="arch block aspect-[4/5] w-full bg-[#f9e3dc]" />
          <video ref={videoRef} playsInline muted className="hidden" />
          <span className="absolute left-5 top-5 rounded-full bg-white/85 px-3 py-1 text-xs font-bold uppercase tracking-widest text-[#a04a63]">
            {mode === "camera" ? "● Live try-on" : mode === "photo" ? "Photo try-on" : mode === "demo" ? "Demo face" : "Studio"}
          </span>
        </div>
        <p className="mt-3 rounded-2xl bg-[#3d1a26] px-4 py-2.5 font-mono text-xs leading-relaxed text-[#ffd9e2]">{diag}</p>
        <p className="mt-2 text-sm text-[#7a4353]">{message}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button onClick={startCamera} className="btn-glam bg-[#5b2432] text-[#fff3ec]">📷 Live camera</button>
          <label className="btn-glam cursor-pointer bg-white text-[#5b2432] ring-1 ring-[#e8cdd2]">
            Upload selfie
            <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && onPhoto(e.target.files[0])} />
          </label>
          <button onClick={startDemo} className="btn-glam bg-[#f7e3e0] text-[#5b2432]">Demo face</button>
          <button
            className="btn-glam bg-white text-[#5b2432] ring-1 ring-[#e8cdd2]"
            onPointerDown={() => { compareRef.current = true; }}
            onPointerUp={() => { compareRef.current = false; }}
            onPointerLeave={() => { compareRef.current = false; }}
          >
            Hold: before
          </button>
          <button onClick={snapshot} className="btn-glam bg-[#c4567a] text-white">⬇ Snapshot</button>
        </div>
      </section>

      <section className="gloss-card rounded-[28px] p-5">
        <h1 className="font-serif text-4xl leading-tight text-[#5b2432]">
          Try it on, <span className="italic text-[#c4567a]">before</span> you buy it.
        </h1>
        <p className="mt-2 text-[#7a4353]">
          Lipstick, blush and eyeshadow tracked to 478 face landmarks, live on your phone.
          Everything runs on-device — your face never leaves this page.
        </p>

        <div className="mt-5 flex gap-2">
          {(["lipstick", "blush", "eyeshadow"] as Category[]).map((c) => (
            <button
              key={c}
              onClick={() => setTab(c)}
              className={"rounded-full px-4 py-2 text-sm font-semibold capitalize transition " +
                (tab === c ? "bg-[#c4567a] text-white" : "bg-[#f7e3e0] text-[#7a4353]")}
            >
              {c} · {shadeById(sel[c])?.name}
            </button>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-4 gap-3 sm:grid-cols-6">
          {shadesIn(tab).map((s) => (
            <button key={s.id} onClick={() => updateSel({ [tab]: s.id } as Partial<Selection>)} className="group text-center">
              <span
                className={"swatch mx-auto block h-14 w-11 transition group-active:scale-95 " +
                  (sel[tab] === s.id ? "ring-[3px] ring-[#5b2432] ring-offset-2 ring-offset-[#fff8f4]" : "")}
                style={{ background: s.hex }}
              />
              <span className="mt-1 block text-[11px] font-medium leading-tight text-[#7a4353]">{s.name}</span>
              <span className="block text-[10px] uppercase tracking-wide text-[#b98a5e]">{s.finish}</span>
            </button>
          ))}
        </div>

        <label className="mt-5 block text-sm font-semibold text-[#5b2432]">
          Intensity — {Math.round(sel.intensity * 100)}%
          <input
            type="range" min={0.15} max={1} step={0.01} value={sel.intensity}
            onChange={(e) => updateSel({ intensity: Number(e.target.value) })}
            className="mt-1 w-full"
          />
        </label>

        <div className="mt-5 rounded-3xl bg-[#fdf0ea] p-4">
          <h2 className="font-serif text-xl text-[#5b2432]">Shade matchmaker</h2>
          <div className="mt-2 flex flex-wrap gap-2">
            {(["warm", "cool", "neutral"] as Undertone[]).map((u) => (
              <button key={u} onClick={() => setUndertone(u)}
                className={"rounded-full px-3 py-1.5 text-sm capitalize " + (undertone === u ? "bg-[#5b2432] text-white" : "bg-white text-[#7a4353] ring-1 ring-[#e8cdd2]")}>
                {u} undertone
              </button>
            ))}
            {(["fair", "medium", "deep"] as Depth[]).map((d) => (
              <button key={d} onClick={() => setDepth(d)}
                className={"rounded-full px-3 py-1.5 text-sm capitalize " + (depth === d ? "bg-[#b98a5e] text-white" : "bg-white text-[#7a4353] ring-1 ring-[#e8cdd2]")}>
                {d}
              </button>
            ))}
          </div>
          <p className="mt-2 text-sm text-[#7a4353]">{undertoneHint(undertone)}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {recs.map((s) => (
              <button key={s.id} onClick={() => { updateSel({ lipstick: s.id }); setTab("lipstick"); }}
                className="flex items-center gap-2 rounded-full bg-white py-1 pl-1 pr-3 text-sm font-medium text-[#5b2432] ring-1 ring-[#e8cdd2]">
                <span className="h-6 w-6 rounded-full" style={{ background: s.hex }} />
                {s.name}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          <input
            value={lookName}
            onChange={(e) => setLookName(e.target.value)}
            placeholder="Name this look — e.g. Date night"
            className="min-w-0 flex-1 rounded-full border border-[#e8cdd2] bg-white px-4 py-2.5 text-sm outline-none focus:border-[#c4567a]"
          />
          <button onClick={saveLook} className="btn-glam bg-[#5b2432] text-[#fff3ec]">Save look</button>
        </div>
        {savedMsg && <p className="mt-2 text-sm font-medium text-[#a04a63]">{savedMsg}</p>}
        <p className="mt-4 text-xs text-[#a97e8c]">
          Current look: {SHADES.filter((s) => [sel.lipstick, sel.blush, sel.eyeshadow].includes(s.id)).map((s) => s.name).join(" · ")}
        </p>
      </section>
    </div>
  );
}
