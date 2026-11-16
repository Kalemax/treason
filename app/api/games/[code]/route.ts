import { NextResponse } from "next/server";
import { runBots } from "@/lib/bots";
import { idleLobbyPlayers, removeFromLobby, type Game } from "@/lib/engine";
import { getVersion, loadGame, mutateGame, NO_CHANGE, NotFoundError, touchPresence } from "@/lib/store";
import { viewFor } from "@/lib/view";
import { errorResponse, normalizeCode, playerIdForToken } from "@/lib/api";

export const dynamic = "force-dynamic";

// Poll endpoint. Pass ?v=<version you have> to get a tiny "unchanged" reply when nothing moved.
// Clients in the lobby also pass ?lobby=1 so the server can record that they're still here and
// drop players who have closed the page. Polls are also what drive the bots: when bots are due
// to move, the first poll to notice makes their moves.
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
    }

    const info = g ? { version: g.version, botDueAt: g.botDueAt ?? null } : await getVersion(code);
    if (!info) throw new NotFoundError();
    let version = info.version;
    if (info.botDueAt && info.botDueAt <= Date.now()) {
      g = (await mutateGame(code, (game) => (runBots(game) ? true : NO_CHANGE))).game;
      version = g.version;
    }

    if (known && String(version) === known) return NextResponse.json({ unchanged: true });

    g ??= await loadGame(code);
    if (!g) throw new NotFoundError();
    return NextResponse.json(viewFor(g, playerIdForToken(g, req)));
  } catch (e) {
    return errorResponse(e);
  }
}
