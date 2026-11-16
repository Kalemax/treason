import { NextResponse } from "next/server";
import { getVersion, loadGame, NotFoundError } from "@/lib/store";
import { viewFor } from "@/lib/view";
import { errorResponse, normalizeCode, playerIdForToken } from "@/lib/api";

export const dynamic = "force-dynamic";

// Poll endpoint. Pass ?v=<version you have> to get a tiny "unchanged" reply when nothing moved.
export async function GET(req: Request, { params }: { params: Promise<{ code: string }> }) {
  try {
    const code = normalizeCode((await params).code);
    const known = new URL(req.url).searchParams.get("v");
    if (known) {
      const v = await getVersion(code);
      if (v == null) throw new NotFoundError();
      if (String(v) === known) return NextResponse.json({ unchanged: true });
    }
    const g = await loadGame(code);
    if (!g) throw new NotFoundError();
    return NextResponse.json(viewFor(g, playerIdForToken(g, req)));
  } catch (e) {
    return errorResponse(e);
  }
}
