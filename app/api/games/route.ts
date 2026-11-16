import { NextResponse } from "next/server";
import { createGame } from "@/lib/engine";
import { createGameRecord } from "@/lib/store";
import { errorResponse, randomCode } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const { name } = (await req.json()) as { name?: string };
    for (let i = 0; i < 10; i++) {
      const { game, player } = createGame(randomCode(), name ?? "");
      if (await createGameRecord(game)) {
        return NextResponse.json({ code: game.code, token: player.token, playerId: player.id });
      }
    }
    throw new Error("Couldn't allocate a game code, try again");
  } catch (e) {
    return errorResponse(e);
  }
}
