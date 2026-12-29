# GlamCam 💄

**Try it on, before you buy it.** An AR makeup studio that paints lipstick, blush and
eyeshadow onto your face live on camera — tracked to 478 MediaPipe face landmarks,
entirely on-device. No uploads, no account, your face never leaves your phone.

[![CI](https://github.com/kamletanushka-cloud/glamcam/actions/workflows/ci.yml/badge.svg)](https://github.com/kamletanushka-cloud/glamcam/actions/workflows/ci.yml)

**Live demo:** https://glamcam.vercel.app

## Screenshots

| Studio | Shades |
| --- | --- |
| ![Studio](screenshots/s1-studio.png) | ![Shades](screenshots/s2-shades.png) |

| My Looks | How it works |
| --- | --- |
| ![My Looks](screenshots/s3-looks.png) | ![How it works](screenshots/s4-how-it-works.png) |

## Features

- **Live camera try-on** — lipstick follows the exact lip polygon, blush washes the
  cheeks, eyeshadow + liner sit on the lids, all moving with your face
- **24 shades** — 12 lipsticks, 6 blush, 6 eyeshadows, each with a finish:
  matte (opaque), satin (glow), gloss (sheer + shine highlight)
- **Intensity slider** and **hold-to-compare** before/after
- **Shade matchmaker** — rule-based recommendations by undertone + skin depth,
  with the tags printed on every shade card (no black box)
- **Photo mode** — try shades on an uploaded selfie, detected on-device in IMAGE mode
- **Model try-on** — 6 real models from fair to rich deep skin (Unsplash & Pexels photos in `public/models/`), MediaPipe detects each face so shades render live with no camera
- **Snapshot download** — canvas composite saved as PNG
- **Saved looks** — named shade combinations in localStorage, visible list, wear/delete
- **Visible diagnostics** — camera / model / face-found / fps line, errors surfaced
  exactly, never swallowed (a lesson learned the hard way on iPhone Safari)

## Pages

- `/` — Studio (camera, photo, demo, shades, matchmaker, save look)
- `/shades` — the full shade library, tap to apply
- `/looks` — saved looks with wear/delete/clear
- `/how-it-works` — face mesh, blending, privacy, honest limitations

## Tech

- Next.js App Router + TypeScript + Tailwind CSS
- MediaPipe Tasks Vision `FaceLandmarker` (GPU delegate, CPU fallback) —
  deliberately **not** TensorFlow.js, which proved unreliable on iPhone Safari
- Pure makeup logic in `lib/makeup.ts` (shade blending, landmark polygons,
  recommendations, look storage) with **17 Vitest tests** + GitHub Actions CI
- No environment variables, no API keys, no backend

## Privacy

The model downloads once from a CDN; after that, detection, painting, snapshots and
saved looks all happen locally. Camera frames and uploaded selfies are processed in
memory and never sent anywhere.

## Run locally

```bash
npm install --legacy-peer-deps
npm run dev
```

Camera needs HTTPS or localhost — `localhost` works out of the box.

## Future improvements

- Foundation shade matching and contour
- Lip liner and mascara layers
- Multi-face group glam
- Shade import from a product photo
