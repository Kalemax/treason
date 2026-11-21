import { ROLES, type Role } from "@/lib/roles";
import { Emblem } from "../RoleIcon";

/** Stand-in art until a character's real portrait is drawn. Same contract as a real portrait. */
export function PlaceholderPortrait({ role }: { role: Role }) {
  const r = ROLES[role];
  return (
    <svg viewBox="0 0 200 250" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <rect width="200" height="250" fill={r.color} />
      <circle cx="100" cy="95" r="90" fill={r.accent} opacity="0.16" />
      <g transform="translate(0 -30)">
        <Emblem role={role} accent={r.accent} color={r.color} />
      </g>
    </svg>
  );
}
