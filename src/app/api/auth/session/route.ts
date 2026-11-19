import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  authenticateConnectedUser,
  DEFAULT_DEMO_PASSWORD,
  DEMO_ACCOUNTS,
  deleteConnectedUserAccount,
} from "@/lib/db/connected-store";
import { isPostgresConfigured } from "@/lib/db/prisma";
import {
  getSessionUserFromRequest,
  SESSION_COOKIE_NAME,
} from "@/lib/auth/session";

const LoginRequestSchema = z.object({
  role: z.enum(["STUDENT", "COUNSELOR", "ADMIN"]).optional(),
  email: z.string().max(160).optional(),
  password: z.string().max(160).optional(),
  name: z.string().max(120).optional(),
  faculty: z.string().max(120).optional(),
});

export async function GET(req: NextRequest) {
  const user = getSessionUserFromRequest(req);
  return NextResponse.json(
    {
      mode: user ? "CONNECTED" : "GUEST",
      user,
      demoAccounts: DEMO_ACCOUNTS,
      defaultDemoPassword: DEFAULT_DEMO_PASSWORD,
      prismaConfigured: isPostgresConfigured(),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { errorCode: "BAD_REQUEST", message: "Format login tidak valid." },
      { status: 400 },
    );
  }

  const parsed = LoginRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { errorCode: "VALIDATION_ERROR", message: "Data akun tidak valid." },
      { status: 400 },
    );
  }

  const authResult = authenticateConnectedUser(parsed.data);
  if (!authResult.ok) {
    return NextResponse.json(
      {
        errorCode: authResult.errorCode,
        message: authResult.message,
      },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  const { user } = authResult;
  const res = NextResponse.json(
    {
      mode: "CONNECTED",
      user,
    },
    { headers: { "Cache-Control": "no-store" } },
  );

  res.cookies.set(SESSION_COOKIE_NAME, user.id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  return res;
}

export async function DELETE(req: NextRequest) {
  const action = req.nextUrl.searchParams.get("action") || "logout";
  const user = getSessionUserFromRequest(req);

  let erasedSummary: { deletedCheckIns: number; deletedTickets: number } | null =
    null;
  if (action === "erase" && user) {
    erasedSummary = deleteConnectedUserAccount(user.id);
  }

  const res = NextResponse.json(
    {
      mode: "GUEST",
      user: null,
      erased: erasedSummary,
    },
    { headers: { "Cache-Control": "no-store" } },
  );

  res.cookies.delete(SESSION_COOKIE_NAME);
  return res;
}
