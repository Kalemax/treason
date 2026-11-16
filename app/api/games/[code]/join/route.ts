import { NextResponse } from "next/server";
import { joinGame } from "@/lib/engine";
import { mutateGame } from "@/lib/store";
import { errorResponse, normalizeCode } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function POST(req: Request, { params }: { params: Promise<{ code: string }> }) {
  try {
    const code = normalizeCode((await params).code);
    const { name } = (await req.json()) as { name?: string };
    const { result: player } = await mutateGame(code, (g) => joinGame(g, name ?? ""));
    return NextResponse.json({ code, token: player.token, playerId: player.id });
  } catch (e) {
    return errorResponse(e);
  }
}
