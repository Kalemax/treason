import { useId } from "react";

/**
 * Shade, Knife in the Dark: a hooded assassin on a night rooftop under a blood moon,
 * a slim dagger held upright beside her face. See README.md for the drawing contract.
 */
export function ShadePortrait() {
  const id = useId();
  const u = (n: string) => `${id}-${n}`;
  const url = (n: string) => `url(#${u(n)})`;
  const face =
    "M100 42c17 0 29 12 30 30 1 15-4 29-12 38-6 7-12 11-18 11s-12-4-18-11c-8-9-13-23-12-38 1-18 13-30 30-30z";
  const eyeL = "M78.5 77.8c4.5-4 11.5-4.2 16.5-1.8-4 3.6-12 4.4-16.5 1.8z";
  const eyeR = "M121.5 77.8c-4.5-4-11.5-4.2-16.5-1.8 4 3.6 12 4.4 16.5 1.8z";
  return (
    <svg viewBox="0 0 200 250" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <defs>
        <linearGradient id={u("sky")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0d1120" />
          <stop offset="0.55" stopColor="#1c2236" />
          <stop offset="1" stopColor="#2a1f2a" />
        </linearGradient>
        <radialGradient id={u("vignette")} cx="0.5" cy="0.42" r="0.75">
          <stop offset="0.55" stopColor="#05060b" stopOpacity="0" />
          <stop offset="1" stopColor="#05060b" stopOpacity="0.85" />
        </radialGradient>
        <radialGradient id={u("moon")} cx="0.38" cy="0.36" r="0.7">
          <stop offset="0" stopColor="#f6e6da" />
          <stop offset="0.6" stopColor="#e7b9a6" />
          <stop offset="1" stopColor="#c9675a" />
        </radialGradient>
        <radialGradient id={u("halo")} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#e9a08e" stopOpacity="0.45" />
          <stop offset="1" stopColor="#e0413a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={u("glow")} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#e0413a" stopOpacity="0.5" />
          <stop offset="1" stopColor="#e0413a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={u("cloak")} x1="0" y1="0" x2="1" y2="0.3">
          <stop offset="0" stopColor="#4a4d5e" />
          <stop offset="0.45" stopColor="#2c2e3a" />
          <stop offset="1" stopColor="#16171e" />
        </linearGradient>
        <linearGradient id={u("hood")} x1="0" y1="0" x2="1" y2="0.2">
          <stop offset="0" stopColor="#5d6073" />
          <stop offset="0.5" stopColor="#343645" />
          <stop offset="1" stopColor="#1b1c25" />
        </linearGradient>
        <radialGradient id={u("hollow")} cx="0.45" cy="0.6" r="0.6">
          <stop offset="0" stopColor="#1a1416" />
          <stop offset="1" stopColor="#07070a" />
        </radialGradient>
        <linearGradient id={u("skin")} x1="0" y1="0" x2="1" y2="0.15">
          <stop offset="0" stopColor="#f0e0d6" />
          <stop offset="0.55" stopColor="#d7c2bb" />
          <stop offset="1" stopColor="#a68d96" />
        </linearGradient>
        <linearGradient id={u("hoodShadow")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0b0a0e" stopOpacity="0.95" />
          <stop offset="0.6" stopColor="#24161c" stopOpacity="0.6" />
          <stop offset="1" stopColor="#24161c" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={u("mask")} x1="0" y1="0" x2="1" y2="0.2">
          <stop offset="0" stopColor="#424556" />
          <stop offset="0.5" stopColor="#272934" />
          <stop offset="1" stopColor="#14151b" />
        </linearGradient>
        <linearGradient id={u("steel")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#f2f4f8" />
          <stop offset="0.48" stopColor="#b9c0cc" />
          <stop offset="0.52" stopColor="#6c7383" />
          <stop offset="1" stopColor="#3b404c" />
        </linearGradient>
        <linearGradient id={u("glove")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5f5a66" />
          <stop offset="0.5" stopColor="#3a3740" />
          <stop offset="1" stopColor="#1e1d23" />
        </linearGradient>
        <linearGradient id={u("fog")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8b93ad" stopOpacity="0" />
          <stop offset="0.5" stopColor="#8b93ad" stopOpacity="0.28" />
          <stop offset="1" stopColor="#8b93ad" stopOpacity="0" />
        </linearGradient>
        <clipPath id={u("eyeL")}>
          <path d={eyeL} />
        </clipPath>
        <clipPath id={u("eyeR")}>
          <path d={eyeR} />
        </clipPath>
        <clipPath id={u("faceClip")}>
          <path d={face} />
        </clipPath>
      </defs>

      {/* background: night sky, blood moon, spires, rooftops, fog */}
      <g>
        <rect width="200" height="250" fill={url("sky")} />
        <circle cx="150" cy="54" r="64" fill={url("halo")} />
        <circle cx="150" cy="54" r="38" fill={url("moon")} />
        <path d="M128 34c8-6 20-8 30-4-10 2-18 8-22 18-4-4-6-9-8-14z" fill="#fff4ea" opacity="0.35" />
        <circle cx="162" cy="66" r="6" fill="#c98a7c" opacity="0.35" />
        <circle cx="170" cy="42" r="3" fill="#c98a7c" opacity="0.3" />
        <path d="M0 150V120l8-4V96l4-14 4 14v20l10 4v-8l6-10 6 10v16l12 6V200H0z" fill="#1e2337" />
        <path d="M200 150v-34l-8-6V82l-5-20-5 20v26l-12 10v-14l-7-9-7 9v24l-10 8V200h54z" fill="#1e2337" />
        <rect x="185.6" y="92" width="2.4" height="4" rx="1.2" fill="#e0413a" opacity="0.7" />
        <rect x="166" y="124" width="2.4" height="3.4" rx="1.2" fill="#e8a060" opacity="0.6" />
        <rect x="11" y="102" width="2" height="3.4" rx="1" fill="#e8a060" opacity="0.5" />
        <path d="M0 170l24-16 22 12v-6h8v10l14 6V250H0z" fill="#10121c" />
        <path d="M200 166l-26-18-28 18v-6h-8v12l-10 6V250h72z" fill="#10121c" />
        <rect x="-10" y="136" width="220" height="14" fill={url("fog")} />
        <rect x="-10" y="158" width="220" height="10" fill={url("fog")} opacity="0.7" />
        <circle cx="100" cy="74" r="84" fill={url("glow")} />
      </g>

      {/* body: cloak over the shoulders, strap, throat clasp */}
      <g>
        <path
          d="M0 250V196c4-24 20-38 44-48 12-5 22-14 28-24h56c6 10 16 19 28 24 24 10 40 24 44 48v54z"
          fill={url("cloak")}
        />
        <path d="M76 150c8 10 16 16 24 16s16-6 24-16l6 100H70z" fill="#1a1b22" />
        <path d="M112 250l22-94 8 3-20 91z" fill="#2b272c" />
        <path d="M40 154c-6 20-8 50-6 96h-8c-2-40 2-72 14-96z" fill="#5c6072" opacity="0.45" />
        <path d="M162 154c8 24 10 54 8 96h8c2-40-2-72-16-96z" fill="#0c0d12" opacity="0.6" />
        <path d="M156 148c24 10 40 24 44 48v-6c-6-20-20-34-42-44z" fill="#e0413a" opacity="0.85" />
      </g>

      {/* hood: outer silhouette with a soft peak, folds, dark hollow */}
      <g>
        <path
          d="M101 9c20 4 40 20 45 46 4 22 0 44 6 64 4 14 12 24 24 32-28 4-54-2-76-2s-48 6-76 2c12-8 20-18 24-32 6-20 2-42 6-64 5-28 26-42 47-46z"
          fill={url("hood")}
        />
        {/* drape folds */}
        <path d="M101 9c-14 8-24 18-30 34 8-10 18-18 30-22z" fill="#6e7286" opacity="0.7" />
        <path d="M101 9c10 10 20 18 30 22-6-10-16-18-30-22z" fill="#16171e" opacity="0.6" />
        <path d="M58 90c-2 20-4 36-10 50 6-4 12-12 14-20z" fill="#16171e" opacity="0.5" />
        <path d="M144 96c0 18 4 32 12 44-8-4-14-14-16-26z" fill="#0d0e13" opacity="0.6" />
        {/* cowl folds around the throat */}
        <path d="M66 130c10 12 22 20 34 22 12-2 24-10 34-22-6 14-18 26-34 28-16-2-28-14-34-28z" fill="#16171e" opacity="0.75" />
        <path d="M70 140c8 8 18 14 30 16-12 2-24-4-30-16z" fill="#5d6073" opacity="0.5" />
        {/* hollow */}
        <path d="M100 30c22 0 38 16 39 38 1 24-5 44-15 60l-24 18-24-18c-10-16-16-36-15-60 1-22 17-38 39-38z" fill={url("hollow")} />
      </g>

      {/* head: face, hair under the hood, cast shadow */}
      <g>
        <path d={face} fill={url("skin")} />
        <g clipPath={url("faceClip")}>
          {/* shadow plane down her left (our right) side */}
          <path d="M113 40c10 6 18 18 18 32 0 16-4 30-12 40l-8 6c6-14 8-28 6-44-1-14-2-26-4-34z" fill="#866d7b" opacity="0.75" />
          <path d="M129 60c2 8 2 18 0 26l-2.4-0.6c1.6-8 1.6-16 0-24z" fill="#e0413a" opacity="0.75" />
          {/* forehead + cheekbone highlights */}
          <path d="M80 66c4-6 10-8 16-8-6 3-10 6-12 10z" fill="#fbf1ea" opacity="0.55" />
          <path d="M73 84c3 4 7 6 12 6-4 3-9 2-12-1z" fill="#fbf1ea" opacity="0.5" />
          {/* under-eye socket shading */}
          <path d="M78 79c6 3 12 3.6 17 2-4 3-12 3-17-2z" fill="#b39ca4" opacity="0.25" />
          {/* socket shadow under the brow on the shadow side */}
          <path d="M104 72c6-2 14-1 20 3l1-6c-6-2-14-2-21 0z" fill="#5c4652" opacity="0.45" />
          {/* hood's cast shadow over the brow */}
          <rect x="60" y="40" width="80" height="30" fill={url("hoodShadow")} />
          {/* dark hair swept beneath the hood */}
          <path d="M66 70c0-18 14-30 34-30 18 0 30 10 32 24-8-8-18-12-28-10-12 2-22 8-30 22-2-4-5-6-8-6z" fill="#17121a" />
          <path d="M80 60c7-7 16-10 26-10-9 2-17 6-23 13z" fill="#352a33" />
          <path d="M92 52c8-3 18-3 26 1-8-1-16 0-24 3z" fill="#2c232b" />
          <path d="M66 68c-1 10 1 22 6 30l2-2c-3-8-4-18-3-26z" fill="#17121a" />
          <path d="M131 64c1 10-1 22-6 30l-2-1c3-8 4-18 3-27z" fill="#0f0c11" />
        </g>
      </g>

      {/* face: eyes, brows, nose bridge, scar */}
      <g>
        {/* left eye (lit side): heavy upper lid over the iris for a level stare */}
        <path d="M78 75.4c5-3.6 12-3.8 17.6-1.2l-0.6 1.6c-5-2-11-2-16.4 0.6z" fill="#b89ca2" opacity="0.7" />
        <path d={eyeL} fill="#d9d8d5" />
        <g clipPath={url("eyeL")}>
          <circle cx="87.4" cy="76.9" r="3.3" fill="#3b4d44" />
          <circle cx="87.4" cy="76.9" r="2.6" fill="#86a493" />
          <circle cx="87.4" cy="76.9" r="1.25" fill="#0f1312" />
          <circle cx="86.3" cy="75.9" r="0.75" fill="#ffffff" />
          <path d="M78 74h18v2.2c-6-1-12-1-18 0.8z" fill="#5a4a50" opacity="0.5" />
        </g>
        <path d="M77.6 78c5-4.8 12.4-5.2 18.4-2l-0.9 0.9c-5.4-2.4-11.6-2.2-16.6 1.5z" fill="#140e11" />
        {/* right eye (shadow side) */}
        <path d="M122 75.4c-5-3.6-12-3.8-17.6-1.2l0.6 1.6c5-2 11-2 16.4 0.6z" fill="#7a6370" opacity="0.7" />
        <path d={eyeR} fill="#bdb8ba" />
        <g clipPath={url("eyeR")}>
          <circle cx="112.6" cy="76.9" r="3.3" fill="#34443c" />
          <circle cx="112.6" cy="76.9" r="2.6" fill="#728d7f" />
          <circle cx="112.6" cy="76.9" r="1.25" fill="#0f1312" />
          <circle cx="111.5" cy="75.9" r="0.75" fill="#ffffff" />
          <path d="M104 74h18v3c-6-1.4-12-1.4-18-0.8z" fill="#3a2e34" opacity="0.55" />
        </g>
        <path d="M122.4 78c-5-4.8-12.4-5.2-18.4-2l0.9 0.9c5.4-2.4 11.6-2.2 16.6 1.5z" fill="#140e11" />
        {/* brows: low, level, tapered, inner ends pressed down */}
        <path d="M75.5 71c6-2.8 13.4-3.4 19.6-1.2l-0.4 1.8c-6-1-12.4-0.6-19.2-0.6z" fill="#221719" />
        <path d="M124.5 71c-6-2.8-13.4-3.4-19.6-1.2l0.4 1.8c6-1 12.4-0.6 19.2-0.6z" fill="#221719" />
        {/* scar through her left brow */}
        <path d="M116.4 63.6c1.4 4 2.6 8 3.4 12.4l-0.7 0.2c-1-4.4-2-8.4-3.4-12.4z" fill="#e2cfcd" />
        <path d="M117.4 66c0.9 2.8 1.6 5.6 2.1 8.4l-0.4 0.1c-0.6-2.8-1.2-5.6-2.1-8.4z" fill="#8e4d57" opacity="0.6" />
        {/* nose bridge */}
        <path d="M102.5 76c1 4 2.4 8 4.5 12h-4.4c-1-4-1.2-8-0.1-12z" fill="#977d89" opacity="0.75" />
        <path d="M98.4 79c0.3 3 0.2 6-0.6 9h2c0.2-3 0-6-1.4-9z" fill="#fbf1ea" opacity="0.7" />
      </g>

      {/* mask: dark cloth over nose and mouth, draped over the nose */}
      <g>
        <path
          d="M69 85c10 4 21 4 31 1 10 3 21 3 31-1 0 15-5 27-13 35-6 7-12 11-18 12-6-1-12-5-18-12-8-8-13-20-13-35z"
          fill={url("mask")}
        />
        <path d="M70 85.5c10 4 20 4 30 1v2.4c-10 3-20 3-29.6-0.8z" fill="#62667a" />
        {/* nose ridge under the cloth, shadow falling to the right */}
        <path d="M99.4 88.5c-1.6 4-2.6 8-3 11.5 1 0.4 2 0.4 3 0 0.4-4 0.4-8 0-11.5z" fill="#565a6c" opacity="0.8" />
        <path d="M101 88c2 4 5 8 8 11-3 1.6-6 2-9 1.4 1.2-4 1.4-8 1-12.4z" fill="#15161c" opacity="0.55" />
        {/* soft folds sagging toward the chin */}
        <path d="M88 100c-1 8 0 16 4 24l-2 0.4c-4-8-4-16-2-24.4z" fill="#15161c" opacity="0.6" />
        <path d="M112 100c2 8 1 14-2 22l1.8 0.6c3-8 3-15 0.2-22.6z" fill="#0d0e12" opacity="0.7" />
        <path d="M82 96c3 6 6 12 10 16-5-3-9-9-10-16z" fill="#555869" opacity="0.5" />
        <path d="M73 92c2 9 6 16 11 22l-2 0.2c-6-6-9-14-9-22z" fill="#6a6e82" opacity="0.6" />
        <path d="M130 87c-1 13-5 23-12 31l2 1.4c7-8 11-19 12-32z" fill="#e0413a" opacity="0.9" />
      </g>

      {/* hood lighting: lit turned-back lip on the left, red rim light on the right */}
      <g>
        <path d="M61 70c1-24 17-40 39-40 10 0 18 3 25 8-7-3-15-4-23-3-18 2-32 16-34 36-1 20 4 40 12 57l-5 1c-9-16-15-36-14-59z" fill="#7c8097" opacity="0.85" />
        <path d="M63 60c2-8 6-14 12-20-4 8-6 14-7 22z" fill="#a4a8bb" opacity="0.6" />
        <path d="M133 30c8 8 12 16 13 26 3 22-1 44 5 64 4 14 12 24 24 32l-4 1c-12-9-20-20-24-34-5-20-2-42-5-62-1-11-4-19-9-27z" fill="#e0413a" opacity="0.95" />
      </g>

      {/* prop: gloved fist holding a slim dagger upright */}
      <g>
        {/* forearm and bracer, rising from the cloak */}
        <path d="M27 140c6-2 14-2 20 0 6 18 12 40 22 62-12 6-26 8-40 6-2-24-4-48-2-68z" fill="#2a2c38" />
        <path d="M30 160c0 16 0 32 2 46h-4c-2-16-2-32 2-46z" fill="#4a4d5e" opacity="0.6" />
        <path d="M44 160c6 14 10 28 18 44l-4 1c-6-14-10-28-14-45z" fill="#15161c" opacity="0.6" />
        <path d="M27 139c6-2 14-2 20 0l2 12c-8-2-16-2-23 0z" fill="#3e3a42" />
        <path d="M27 144.4c7-1.6 14-1.6 21 0" stroke="#1a191e" strokeWidth="0.8" fill="none" />
        <path d="M46 139l3 12 1.6-0.4-2.6-11.6z" fill="#e0413a" opacity="0.8" />
        {/* blade */}
        <path d="M42 38l4.8 16-0.4 54h-8.8l-0.4-54z" fill={url("steel")} />
        <path d="M42 38l0.5 70h-1z" fill="#ffffff" opacity="0.5" />
        <path d="M46.8 54l-0.4 54h-1.3l0.5-52z" fill="#e0413a" />
        <path d="M37.8 56l4.2-18 0.8 14z" fill="#ffffff" opacity="0.9" />
        <path d="M45.4 58l1.4 4-0.2 14z" fill="#ff9a90" />
        {/* guard and pommel */}
        <path d="M28 108c4 2 10 2 14 2s10 0 14-2l1 3c-4 3-10 4-15 4s-11-1-15-4z" fill="#77685d" />
        <path d="M28 108c4 2 10 2 14 2s10 0 14-2v1.4c-4 2-10 2.4-14 2.4s-10-0.4-14-2.4z" fill="#c4b196" />
        <circle cx="42" cy="146" r="3.4" fill="#77685d" />
        <circle cx="41" cy="145" r="1.2" fill="#c4b196" />
        {/* back of the hand / heel of the palm */}
        <path d="M37 114c-5 0-9 4-9 10v12c0 6 4 10 9 10h6v-32z" fill="#2e2c34" />
        <path d="M30 122c0-4 2-6 5-7-2 3-3 6-3 10v10c0 3 1 6 3 8-3-1-5-4-5-8z" fill="#615c69" opacity="0.8" />
        {/* fingers curled round the grip, each with a rounded knuckle */}
        <path d="M35 115.6h16.6c3.4 0 5.4 2 5.4 4.2s-2 4.2-5.4 4.2H35z" fill={url("glove")} />
        <path d="M34.6 122.8h18c3.6 0 5.4 2.2 5.4 4.4s-1.8 4.4-5.4 4.4h-18z" fill={url("glove")} />
        <path d="M34.6 130.2h17.4c3.4 0 5.2 2 5.2 4.2s-1.8 4.2-5.2 4.2H34.6z" fill={url("glove")} />
        <path d="M35.4 137.2h15c3 0 4.6 1.8 4.6 3.8s-1.6 3.8-4.6 3.8h-15z" fill={url("glove")} />
        <path d="M35 122.6h17.6c2 0 3.4 0.6 4 1.6-1-0.4-2.4-0.6-4-0.6H35zM35 130h17.4c2 0 3.4 0.6 4 1.6-1-0.4-2.4-0.6-4-0.6H35zM35.4 137h15.2c1.8 0 3 0.6 3.6 1.4-1-0.3-2-0.4-3.6-0.4H35.4z" fill="#141318" />
        <path d="M37 116.6h14c2 0 3.4 0.6 4 1.4M37 123.8h15.4c2 0 3.4 0.6 4 1.4M37 131.2h15c2 0 3.2 0.6 3.8 1.4M37.4 138.2h12.8" stroke="#8a8490" strokeWidth="0.8" fill="none" opacity="0.85" />
        {/* thumb pressed along the top of the grip */}
        <path d="M29 120c3-5 11-7 19-6.4 3.4 0.2 4.6 2.6 2.6 4.4-6 0.8-12 2-17 5z" fill="#4e4a56" />
        <path d="M32 117c5-2.4 11-3 16-2.6" stroke="#9a94a0" strokeWidth="0.9" fill="none" />
        {/* red rim light along the knuckles */}
        <path d="M56 117.4c1.6 1.6 1.8 3.6 1.2 5.6 1.4 1.6 1.6 4 0.8 6 1.2 1.6 1.2 4 0.2 5.8 0.8 1.6 0.4 4-1.2 5.6 0.4 1.4-0.2 2.8-1.2 3.6" stroke="#e0413a" strokeWidth="1" fill="none" strokeLinecap="round" opacity="0.9" />
      </g>

      {/* frame darkening */}
      <rect width="200" height="250" fill={url("vignette")} />
    </svg>
  );
}
