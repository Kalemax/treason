import { DevTable } from "@/components/dev/DevTable";

// /dev/table?s=<fixture key>[&flash=1][&bare=1]   — see lib/devFixtures.ts for the keys.
export default async function DevTablePage({ searchParams }: { searchParams: Promise<{ s?: string; flash?: string; bare?: string }> }) {
  const { s = "myTurn", flash, bare } = await searchParams;
  return <DevTable key={s} state={s} flash={flash === "1"} bare={bare === "1"} />;
}
