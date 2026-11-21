import { DevLobby } from "@/components/dev/DevTable";

// /dev/lobby?s=host|alone|full|guest|join[&bare=1]
export default async function DevLobbyPage({ searchParams }: { searchParams: Promise<{ s?: string; bare?: string }> }) {
  const { s = "host", bare } = await searchParams;
  return <DevLobby key={s} state={s} bare={bare === "1"} />;
}
