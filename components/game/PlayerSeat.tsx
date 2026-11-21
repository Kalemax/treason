"use client";
import { PlayingCard } from "@/components/cards";
import { Coins } from "@/components/Coins";
import type { PublicPlayer } from "@/lib/view";

/** An opponent at the table: name, status, coins and their two cards. */
export function PlayerSeat({
  p,
  isTurn,
  waiting,
  isHost,
  targetable,
  onPick,
}: {
  p: PublicPlayer;
  isTurn: boolean;
  /** The game is waiting on this player to respond. */
  waiting: boolean;
  isHost: boolean;
  /** You are choosing a target and this player is a legal one. */
  targetable: boolean;
  onPick: () => void;
}) {
  const content = (
    <>
      <div className="seat-head">
        <strong>{p.name}</strong>
        {p.isBot && <span className="badge bot">bot</span>}
        {isHost && <span className="badge">host</span>}
        {waiting && <span className="badge pulse">deciding</span>}
        {!p.alive && <span className="badge danger">exiled</span>}
      </div>
      <Coins n={p.coins} />
      <div className="seat-cards">
        {p.cards.map((c, i) => (
          <PlayingCard key={i} role={c.role} size="sm" lost={c.revealed} />
        ))}
      </div>
    </>
  );
  const cls = `seat${isTurn ? " turn" : ""}${!p.alive ? " out" : ""}${targetable ? " targetable" : ""}`;
  if (targetable)
    return (
      <button className={cls} onClick={onPick} aria-label={`Target ${p.name}`}>
        {content}
      </button>
    );
  return <div className={cls}>{content}</div>;
}
