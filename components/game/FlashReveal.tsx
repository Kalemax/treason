"use client";
import { CardBack, CardFace } from "@/components/cards";
import type { Flash } from "@/lib/engine";
import { ROLES } from "@/lib/roles";
import type { GameView } from "@/lib/view";

/** Full-screen moment when a player flips a card to prove a challenged claim. */
export function FlashReveal({ flash, view, onClose }: { flash: Flash; view: GameView; onClose: () => void }) {
  const name = view.players.find((p) => p.id === flash.playerId)?.name ?? "?";
  const mine = flash.playerId === view.youId;
  return (
    <div className="modal-backdrop flash" onClick={onClose}>
      <div className="flash-body">
        <div className="flip-card">
          <div className="flip-inner">
            <div className="flip-face flip-back">
              <CardBack />
            </div>
            <div className="flip-face flip-front">
              <CardFace role={flash.role} />
            </div>
          </div>
        </div>
        <h3>
          {mine ? "You reveal" : `${name} reveals`} {ROLES[flash.role].name}!
        </h3>
        <p className="muted small">
          Challenge won. The card is shuffled back into the Court and {mine ? "you draw" : "they draw"} a replacement.
        </p>
      </div>
    </div>
  );
}
