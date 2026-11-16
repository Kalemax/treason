import { NextResponse } from "next/server";
import { idleLobbyPlayers, removeFromLobby, type Game } from "@/lib/engine";
import { getVersion, loadGame, mutateGame, NotFoundError, touchPresence } from "@/lib/store";
import { viewFor } from "@/lib/view";
import { errorResponse, normalizeCode, playerIdForToken } from "@/lib/api";

export const dynamic = "force-dynamic";

// Poll endpoint. Pass ?v=<version you have> to get a tiny "unchanged" reply when nothing moved.
// Clients in the lobby also pass ?lobby=1 so the server can record that they're still here and
// drop players who have closed the page.
export async function GET(req: Request, { params }: { params: Promise<{ code: string }> }) {
  try {
    const code = normalizeCode((await params).code);
    const sp = new URL(req.url).searchParams;
    const known = sp.get("v");
    const token = req.headers.get("x-player-token");

    let g: Game | null = null;
    if (sp.get("lobby") === "1" && token) {
      const seen = await touchPresence(code, token);
      g = await loadGame(code);
      if (!g) throw new NotFoundError();
      if (idleLobbyPlayers(g, seen).length > 0) {
        g = (
          await mutateGame(code, (game) => {
            for (const id of idleLobbyPlayers(game, seen)) removeFromLobby(game, id, "left");
          })
        ).game;
      }
      if (known && String(g.version) === known) return NextResponse.json({ unchanged: true });
    } else if (known) {
      const v = await getVersion(code);
      if (v == null) throw new NotFoundError();
      if (String(v) === known) return NextResponse.json({ unchanged: true });
    }

    g ??= await loadGame(code);
    if (!g) throw new NotFoundError();
    return NextResponse.json(viewFor(g, playerIdForToken(g, req)));
  } catch (e) {
    return errorResponse(e);
  }
}
