import { NextResponse } from "next/server";
import { createGame } from "@/lib/engine";
import { createGameRecord } from "@/lib/store";
import { errorResponse, randomCode } from "@/lib/api";
import { isVariantId } from "@/lib/variant";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const { name, variant } = (await req.json()) as { name?: string; variant?: string };
    for (let i = 0; i < 10; i++) {
      const { game, player } = createGame(randomCode(), name ?? "", isVariantId(variant) ? variant : "base");
      if (await createGameRecord(game)) {
        return NextResponse.json({ code: game.code, token: player.token, playerId: player.id });
      }
    }
    throw new Error("Couldn't allocate a game code, try again");
  } catch (e) {
    return errorResponse(e);
  }
}
