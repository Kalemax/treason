import { NextResponse } from "next/server";
import { applyMove, GameError, type Move } from "@/lib/engine";
import { mutateGame } from "@/lib/store";
import { viewFor } from "@/lib/view";
import { errorResponse, normalizeCode, playerIdForToken } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function POST(req: Request, { params }: { params: Promise<{ code: string }> }) {
  try {
    const code = normalizeCode((await params).code);
    const move = (await req.json()) as Move;
    let me: string | null = null;
    const { game } = await mutateGame(code, (g) => {
      me = playerIdForToken(g, req);
      if (!me) throw new GameError("You aren't in this game");
      applyMove(g, me, move);
    });
    return NextResponse.json(viewFor(game, me));
  } catch (e) {
    return errorResponse(e);
  }
}
