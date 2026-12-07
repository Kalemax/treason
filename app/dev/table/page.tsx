import { DevTable } from "@/components/dev/DevTable";

// /dev/table?s=<fixture key>[&flash=1|2][&bare=1]   — see lib/devFixtures.ts for the keys.
// flash=2 shows a proven pair (Twins: two cards).
export default async function DevTablePage({ searchParams }: { searchParams: Promise<{ s?: string; flash?: string; bare?: string }> }) {
  const { s = "myTurn", flash, bare } = await searchParams;
  return <DevTable key={s} state={s} flash={flash === "1" || flash === "2" ? Number(flash) : 0} bare={bare === "1"} />;
}
