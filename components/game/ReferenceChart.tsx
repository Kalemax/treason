"use client";
import { useEffect, useState, type ReactNode } from "react";
import { RoleIcon } from "@/components/cards";
import { MUST_COUP_AT, ROLES, type Role } from "@/lib/roles";

const none = <span className="ref-x">✕</span>;
const dash = <span className="ref-dash">—</span>;

const ROWS: { role?: Role; action: ReactNode; effect: ReactNode; counter: ReactNode }[] = [
  { action: "Income", effect: "Take 1 coin", counter: none },
  { action: "Foreign Aid", effect: "Take 2 coins", counter: none },
  {
    action: "Coup",
    effect: (
      <>
        Pay 7 coins
        <em>Choose player to lose influence</em>
      </>
    ),
    counter: none,
  },
  { role: "magnate", action: "Tax", effect: "Take 3 coins", counter: "Blocks Foreign Aid" },
  {
    role: "shade",
    action: "Assassinate",
    effect: (
      <>
        Pay 3 coins
        <em>Choose player to lose influence</em>
      </>
    ),
    counter: none,
  },
  { role: "envoy", action: "Exchange", effect: "Exchange cards with Court deck", counter: "Blocks stealing" },
  { role: "corsair", action: "Steal", effect: "Take 2 coins from another player", counter: "Blocks stealing" },
  { role: "warden", action: none, effect: none, counter: "Blocks assassination" },
];

/** The rules at a glance: every action, its effect, and what counters it. */
export function ReferenceChart() {
  return (
    <div className="reference-card">
      <h2>Play</h2>
      <p className="ref-sub">
        Take one action <span className="muted">(if you have {MUST_COUP_AT}+ coins you must launch a Coup)</span>
      </p>
      <div className="ref-table-wrap">
        <table className="ref-table">
          <thead>
            <tr>
              <th>Character</th>
              <th>Action</th>
              <th>Effect</th>
              <th>Counteraction</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((r, i) => (
              <tr key={i}>
                <td>
                  {r.role ? (
                    <span className="ref-role" style={{ background: ROLES[r.role].color, borderColor: ROLES[r.role].accent }}>
                      <RoleIcon role={r.role} />
                      {ROLES[r.role].name}
                    </span>
                  ) : (
                    dash
                  )}
                </td>
                <td className="ref-action">{r.action}</td>
                <td className="ref-effect">{r.effect}</td>
                <td>{r.counter}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const HIDE_KEY = "treason:hideReference";

/** The chart as it sits in the table sidebar: shown by default, can be tucked away. */
export function ReferencePanel() {
  const [open, setOpen] = useState(true);
  useEffect(() => {
    try {
      if (localStorage.getItem(HIDE_KEY) === "1") setOpen(false);
    } catch {
      /* ignore */
    }
  }, []);
  const toggle = () => {
    setOpen((o) => {
      try {
        localStorage.setItem(HIDE_KEY, o ? "1" : "0");
      } catch {
        /* ignore */
      }
      return !o;
    });
  };
  return (
    <div className="reference-panel">
      <button className="btn tiny ghost reference-toggle" onClick={toggle} aria-expanded={open}>
        {open ? "Hide" : "Show"} reference
      </button>
      {open && <ReferenceChart />}
    </div>
  );
}

/** The chart as a dismissible sheet, opened from the top bar on screens too narrow for the sidebar. */
export function ReferenceSheet({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal reference-sheet" onClick={(e) => e.stopPropagation()}>
        <ReferenceChart />
      </div>
    </div>
  );
}
