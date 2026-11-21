import type { CSSProperties } from "react";
import { ROLES, type Role } from "@/lib/roles";
import { PORTRAITS } from "./portraits";

/** A character's emblem glyph, drawn in a 200x280 space (occupies roughly x 46-154, y 54-202). */
export function Emblem({ role, accent, color }: { role: Role; accent: string; color: string }) {
  switch (role) {
    case "magnate":
      return (
        <g>
          <ellipse cx="100" cy="176" rx="40" ry="9" fill="#b8892a" />
          <ellipse cx="100" cy="168" rx="40" ry="9" fill={accent} stroke="#8a6418" strokeWidth="1.5" />
          <ellipse cx="100" cy="158" rx="40" ry="9" fill={accent} stroke="#8a6418" strokeWidth="1.5" />
          <path d="M58 132 L64 88 L82 110 L100 76 L118 110 L136 88 L142 132 Z" fill={accent} stroke="#8a6418" strokeWidth="2" />
          <rect x="58" y="130" width="84" height="14" rx="2" fill="#d7a63a" stroke="#8a6418" strokeWidth="2" />
          <circle cx="64" cy="86" r="5" fill={accent} />
          <circle cx="100" cy="73" r="6" fill={accent} />
          <circle cx="136" cy="86" r="5" fill={accent} />
          <circle cx="100" cy="137" r="4" fill={color} />
          <circle cx="80" cy="137" r="3" fill="#c0392b" />
          <circle cx="120" cy="137" r="3" fill="#c0392b" />
        </g>
      );
    case "shade":
      return (
        <g>
          <circle cx="100" cy="120" r="58" fill={accent} opacity="0.12" />
          <path d="M128 62 A42 42 0 1 0 128 150 A34 34 0 1 1 128 62 Z" fill={accent} opacity="0.55" />
          <path d="M100 192 L89 112 L100 104 L111 112 Z" fill="#d9dde3" stroke="#7d848f" strokeWidth="1.5" />
          <line x1="100" y1="108" x2="100" y2="186" stroke="#9aa1ab" strokeWidth="1.5" />
          <rect x="74" y="98" width="52" height="8" rx="3" fill={accent} />
          <rect x="95" y="68" width="10" height="30" rx="2" fill="#3b3d47" stroke={accent} strokeWidth="1.5" />
          <circle cx="100" cy="63" r="7" fill={accent} />
        </g>
      );
    case "corsair":
      return (
        <g fill="none" stroke={accent} strokeWidth="9" strokeLinecap="round">
          <circle cx="100" cy="70" r="12" strokeWidth="7" />
          <line x1="100" y1="82" x2="100" y2="178" />
          <line x1="76" y1="98" x2="124" y2="98" />
          <path d="M58 146 Q100 202 142 146" />
          <path d="M50 152 L58 140 L70 150" strokeWidth="7" strokeLinejoin="round" />
          <path d="M150 152 L142 140 L130 150" strokeWidth="7" strokeLinejoin="round" />
        </g>
      );
    case "envoy":
      return (
        <g>
          <rect x="66" y="78" width="68" height="100" fill="#efe3c2" stroke="#8a7a4e" strokeWidth="2" />
          <ellipse cx="100" cy="78" rx="38" ry="8" fill="#e2d2a6" stroke="#8a7a4e" strokeWidth="2" />
          <ellipse cx="100" cy="178" rx="38" ry="8" fill="#e2d2a6" stroke="#8a7a4e" strokeWidth="2" />
          {[98, 110, 122, 134, 146].map((y) => (
            <line key={y} x1="76" y1={y} x2={y === 146 ? 106 : 124} y2={y} stroke="#8a7a4e" strokeWidth="2.5" strokeLinecap="round" />
          ))}
          <path d="M112 160 L106 196 L116 188 L124 198 L124 160 Z" fill={accent} />
          <circle cx="118" cy="160" r="12" fill="#b0302a" stroke="#7a1d18" strokeWidth="2" />
          <circle cx="118" cy="160" r="5" fill="none" stroke="#e8a59f" strokeWidth="1.5" />
        </g>
      );
    case "warden":
      return (
        <g>
          <path d="M100 64 L144 80 L139 136 Q126 172 100 186 Q74 172 61 136 L56 80 Z" fill={accent} stroke="#9a9384" strokeWidth="3" />
          <path d="M100 76 L134 88 L130 134 Q120 162 100 174 Q80 162 70 134 L66 88 Z" fill={color} />
          <circle cx="100" cy="114" r="12" fill={accent} />
          <path d="M94 120 L106 120 L110 150 L90 150 Z" fill={accent} />
        </g>
      );
  }
}

/** Tiny emblem glyph for inline use next to text (buttons, chips). */
export function RoleIcon({ role }: { role: Role }) {
  const r = ROLES[role];
  return (
    <svg viewBox="46 54 108 148" className="role-icon" aria-hidden="true">
      <Emblem role={role} accent={r.accent} color={r.color} />
    </svg>
  );
}

/** Brass-ringed medallion showing the character's face, cropped from the card portrait. Best at 28px and up. */
export function RoleAvatar({ role, size = 32 }: { role: Role; size?: number }) {
  const r = ROLES[role];
  const Portrait = PORTRAITS[role];
  return (
    <span
      className="role-avatar"
      title={r.name}
      style={{ width: size, ["--av"]: `${size}px`, ["--role"]: r.color, ["--role-accent"]: r.accent } as CSSProperties}
    >
      <span className="role-avatar-face">
        <Portrait />
      </span>
    </span>
  );
}
