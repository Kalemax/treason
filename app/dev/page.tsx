import Link from "next/link";
import { LOBBY_FIXTURES, TABLE_FIXTURES } from "@/lib/devFixtures";

export default function DevIndex() {
  return (
    <main style={{ padding: 24, maxWidth: 720, margin: "0 auto" }}>
      <h1>Treason UI previews</h1>
      <p>
        <Link href="/dev/cards">Card and coin art gallery</Link> · <Link href="/dev/coins">Coin animations</Link> ·{" "}
        <Link href="/dev/fx">Effects harness (herald, sound, reveal, celebration)</Link>
      </p>
      <h3>Table states</h3>
      <ul>
        {Object.entries(TABLE_FIXTURES).map(([k, f]) => (
          <li key={k}>
            <Link href={`/dev/table?s=${k}`}>{f.label}</Link> <span className="muted small">({k})</span>
          </li>
        ))}
        <li>
          <Link href="/dev/table?s=theirTurn&flash=1">Challenge reveal overlay</Link>
        </li>
        <li>
          <Link href="/dev/table?s=rtPilferClean&flash=1">Rose &amp; Thorn: Pilfer challenged and clean, whole hand shown</Link>
        </li>
      </ul>
      <h3>Lobby states</h3>
      <ul>
        {Object.entries(LOBBY_FIXTURES).map(([k, f]) => (
          <li key={k}>
            <Link href={`/dev/lobby?s=${k}`}>{f.label}</Link>
          </li>
        ))}
        <li>
          <Link href="/dev/lobby?s=join">Join by invite link</Link>
        </li>
      </ul>
    </main>
  );
}
