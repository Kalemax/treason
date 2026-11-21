/** A single coin. Sized by the surrounding font-size (1em) unless `size` (px) is given. */
export function Coin({ size }: { size?: number }) {
  return <span className="coin" style={size ? { width: size, height: size } : undefined} aria-hidden="true" />;
}

/** A player's treasury: coin art plus the count. */
export function Coins({ n, size = "md" }: { n: number; size?: "sm" | "md" | "lg" }) {
  return (
    <div className={`coins coins-${size}`} title={`${n} coin${n === 1 ? "" : "s"}`}>
      <Coin /> {n}
    </div>
  );
}
