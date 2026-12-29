export default function HowItWorks() {
  const steps = [
    {
      title: "478 landmarks, every frame",
      body: "MediaPipe's FaceLandmarker maps 478 points on your face — lip outline, eyelids, cheeks, jaw — many times per second, entirely inside your browser. GlamCam reads the lip polygon, cheek points and eye contours from that mesh and paints makeup exactly where your features are, so it moves when you move.",
    },
    {
      title: "Finish-aware blending",
      body: "Matte shades render opaque, satin adds a soft glow, gloss goes sheer with a shine highlight on the lower lip. Makeup is painted on an offscreen layer, feathered with a blur, then composited in soft-light and multiply so skin texture shows through. Lipstick is a gradient — deep at the edge, lighter in the centre — with a gloss highlight. Opacity adapts to your sampled skin tone, landmarks are temporally smoothed to kill jitter, and cover-fit mapping is exact, so nothing floats or offsets.",
    },
    {
      title: "Shade matchmaker",
      body: "Recommendations are simple, honest rules: each shade is tagged with the undertones (warm, cool, neutral) and skin depths (fair, medium, deep) it flatters, and the matchmaker ranks by fit. No black box — the tags are printed on every shade card.",
    },
    {
      title: "Private by design",
      body: "There is no server and no upload. The model file downloads once from a CDN, then detection, painting, snapshots and saved looks all happen on your device. Uploaded selfies are processed in memory and never sent anywhere. Close the tab and the camera feed is gone.",
    },
  ];
  return (
    <div className="pt-8">
      <h1 className="font-serif text-5xl text-[#171217]">How <span className="italic text-[#e91e63]">GlamCam</span> works</h1>
      <p className="mt-3 max-w-2xl text-[#52525b]">
        The same MediaPipe family that powers hand tracking in PosePlay — this time a face mesh,
        chosen because it runs reliably on iPhone Safari where older TensorFlow.js models struggled.
      </p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {steps.map((s, i) => (
          <article key={s.title} className="bg-white ring-1 ring-neutral-200/80 shadow-[0_14px_36px_rgba(120,40,70,0.10)] rounded-[24px] p-6">
            <span className="font-serif text-4xl italic text-[#e0a3b5]">0{i + 1}</span>
            <h2 className="mt-2 font-serif text-2xl text-[#171217]">{s.title}</h2>
            <p className="mt-2 leading-relaxed text-[#52525b]">{s.body}</p>
          </article>
        ))}
      </div>
      <div className="bg-white ring-1 ring-neutral-200/80 shadow-[0_14px_36px_rgba(120,40,70,0.10)] mt-6 rounded-[24px] p-6">
        <h2 className="font-serif text-2xl text-[#171217]">Honest limitations</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-[#52525b]">
          <li>Screen colour is not pigment — a shade here is a preview, not a promise. Lighting changes everything.</li>
          <li>Very low light or extreme angles can drop tracking; the diagnostics line in the Try-On studio tells you exactly what state things are in.</li>
          <li>One face at a time — GlamCam is a solo vanity, not a group filter.</li>
          <li>Foundation glow and contour are soft-light washes, not full-coverage base — deliberately, so skin still looks like skin.</li>
        </ul>
      </div>
    </div>
  );
}
