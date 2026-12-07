"use client";
import { useEffect, useState } from "react";
import { isVariantId, VARIANT_ORDER, VARIANTS, type VariantId } from "@/lib/variant";

const KEY = "treason:variant";

/**
 * The game mode chosen on the home page: remembered between visits, and settable by a link
 * (`/?mode=twins`). Starts as the base game so server and client markup agree.
 */
export function useChosenVariant(): [VariantId, (v: VariantId) => void] {
  const [variant, setVariant] = useState<VariantId>("base");
  useEffect(() => {
    try {
      const fromLink = new URLSearchParams(window.location.search).get("mode");
      const saved = isVariantId(fromLink) ? fromLink : localStorage.getItem(KEY);
      if (isVariantId(saved)) setVariant(saved);
    } catch {}
  }, []);
  const choose = (v: VariantId) => {
    setVariant(v);
    try {
      localStorage.setItem(KEY, v);
    } catch {}
  };
  return [variant, choose];
}

/** A list of every game mode, with the chosen one's rule changes spelled out. */
export function VariantPicker({
  value,
  onChange,
  disabled,
  label = "Game mode",
}: {
  value: VariantId;
  onChange: (v: VariantId) => void;
  disabled?: boolean;
  label?: string;
}) {
  const chosen = VARIANTS[value];
  return (
    <fieldset className="variant-picker" disabled={disabled}>
      <legend>{label}</legend>
      <div className="variant-options" role="radiogroup" aria-label={label}>
        {VARIANT_ORDER.map((id) => {
          const v = VARIANTS[id];
          const on = id === value;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={on}
              className={`variant-option${on ? " on" : ""}`}
              onClick={() => onChange(id)}
            >
              <strong>{v.name}</strong>
              <small>{v.blurb}</small>
            </button>
          );
        })}
      </div>
      {chosen.rules.length > 0 && (
        <ul className="variant-rules" aria-label={`${chosen.name} rules`}>
          {chosen.rules.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      )}
    </fieldset>
  );
}

/** The rule changes in play, for the reference sheet and the lobby. Nothing for the base game. */
export function VariantRules({ variant, className = "" }: { variant: VariantId; className?: string }) {
  const v = VARIANTS[variant] ?? VARIANTS.base;
  if (!v.rules.length) return null;
  return (
    <section className={`variant-note ${className}`} aria-label="Rules in this game">
      <h2>
        <span>Mode</span> {v.name}
      </h2>
      <ul>
        {v.rules.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
    </section>
  );
}
