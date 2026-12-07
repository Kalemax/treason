"use client";
import { RoleAvatar } from "@/components/cards";
import { ACTIONS, ROLES, type Role } from "@/lib/roles";
import { actionOf, CLASSIC_COURT, randomCourt, RIVAL_COURT, SEAT_INFO, SEAT_OF, SEATS, type Seat } from "@/lib/variants/rivalCourt";
import { roleStyle, type Send } from "../shared";

/** The few words that say what a character does, for the picker. */
function gist(r: Role): string {
  const a = actionOf(r);
  if (a) return ACTIONS[a].label;
  if (r === "castellan") return "Ransom";
  return "Blocks only";
}

const sameCourt = (a: Role[], b: Role[]) => a.length === b.length && a.every((r) => b.includes(r));

/**
 * The Rival Court, in the lobby: which five characters are in play, one per seat, classic or
 * rival. The host chooses; everyone else sees the choice as it is made.
 */
export function CourtPicker({ court, isHost, send, busy }: { court: Role[]; isHost: boolean; send: Send; busy: boolean }) {
  const pickSeat = (seat: Seat, r: Role) => send({ type: "court", court: court.map((x) => (SEAT_OF[x] === seat ? r : x)) });
  const preset = sameCourt(court, CLASSIC_COURT) ? "classic" : sameCourt(court, RIVAL_COURT) ? "rivals" : null;
  return (
    <section className="court-picker" aria-label="The Court">
      <header className="court-picker-head">
        <div>
          <h2>The Court</h2>
          <p className="muted small">
            Five characters in play, three cards each. {isHost ? "Choose one for each seat." : "The host chooses one for each seat."}
          </p>
        </div>
        {isHost && (
          <div className="court-presets" role="group" aria-label="Quick picks">
            <button className={`btn tiny${preset === "classic" ? " on" : ""}`} disabled={busy} onClick={() => send({ type: "court", court: CLASSIC_COURT })}>
              Classic
            </button>
            <button className={`btn tiny${preset === "rivals" ? " on" : ""}`} disabled={busy} onClick={() => send({ type: "court", court: RIVAL_COURT })}>
              Rivals
            </button>
            <button className="btn tiny" disabled={busy} onClick={() => send({ type: "court", court: randomCourt() })}>
              Shuffle
            </button>
          </div>
        )}
      </header>
      <ul className="court-seats">
        {SEATS.map((s) => {
          const { classic, rival, name, domain } = SEAT_INFO[s];
          return (
            <li key={s} className="court-seat">
              <span className="court-seat-name">
                {name}
                <small>{domain}</small>
              </span>
              <div className="court-choice" role="radiogroup" aria-label={`${name} seat`}>
                {[classic, rival].map((r) => {
                  const on = court.includes(r);
                  return (
                    <button
                      key={r}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      className={`court-option${on ? " on" : ""}${r === rival ? " rival" : ""}`}
                      style={roleStyle(r)}
                      disabled={!isHost || busy}
                      onClick={() => !on && pickSeat(s, r)}
                      title={[ROLES[r].action, ROLES[r].block].filter(Boolean).join(" ")}
                    >
                      <RoleAvatar role={r} size={34} />
                      <span className="court-option-text">
                        <strong>{ROLES[r].name}</strong>
                        <small>
                          {r === rival ? "Rival" : "Classic"} · {gist(r)}
                        </small>
                      </span>
                    </button>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
