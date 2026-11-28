import { NextRequest, NextResponse } from "next/server";
import { GOOGLE_PENDING_COOKIE } from "@/lib/auth/google";
import { verifyTransient } from "@/lib/auth/token";

const NO_STORE = { "Cache-Control": "no-store" };

/** GET: identitas Google yang menunggu dilengkapi lamaran psikolog (untuk mengisi formulir). */
export async function GET(req: NextRequest) {
  const pending = verifyTransient<{ sub: string; email: string; name: string }>(
    req.cookies.get(GOOGLE_PENDING_COOKIE)?.value,
  );
  if (!pending) {
    return NextResponse.json({ pending: null }, { status: 404, headers: NO_STORE });
  }
  return NextResponse.json(
    { pending: { email: pending.email, name: pending.name } },
    { headers: NO_STORE },
  );
}

/** DELETE: batalkan dan buang identitas Google yang menunggu. */
export async function DELETE() {
  const res = NextResponse.json({ ok: true }, { headers: NO_STORE });
  res.cookies.delete({ name: GOOGLE_PENDING_COOKIE, path: "/api/auth" });
  return res;
}
