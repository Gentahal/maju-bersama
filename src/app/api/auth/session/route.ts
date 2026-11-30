import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  authenticateConnectedUser,
  DEFAULT_DEMO_PASSWORD,
  DEMO_ACCOUNTS,
  deleteConnectedUserAccount,
  isDemoLoginEnabled,
  updateConnectedUserProfile,
} from "@/lib/db/connected-store";
import { isPostgresConfigured } from "@/lib/db/prisma";
import {
  createSessionToken,
  getSessionUserFromRequest,
  SESSION_COOKIE_NAME,
  sessionCookieOptions,
} from "@/lib/auth/session";
import { clientIp, consumeRateLimit, LIMITS } from "@/lib/safety/shared-rate-limit";

const LoginRequestSchema = z.object({
  role: z.enum(["STUDENT", "COUNSELOR", "ADMIN"]).optional(),
  email: z.string().max(160).optional(),
  password: z.string().max(160).optional(),
  name: z.string().max(120).optional(),
  faculty: z.string().max(120).optional(),
});

const UpdateProfileSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  faculty: z.string().max(120).optional(),
});

export async function GET(req: NextRequest) {
  const user = await getSessionUserFromRequest(req);
  return NextResponse.json(
    {
      mode: user ? "CONNECTED" : "SIGNED_OUT",
      user,
      // Akun demo dan kata sandinya hanya diumumkan bila login demo sengaja diaktifkan.
      ...(isDemoLoginEnabled()
        ? { demoAccounts: DEMO_ACCOUNTS, defaultDemoPassword: DEFAULT_DEMO_PASSWORD }
        : {}),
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

  // Batas per IP dan per email (anti tebak sandi, termasuk dari banyak IP), dibagi antar instance.
  const ipCheck = await consumeRateLimit(`auth:${clientIp(req)}`, LIMITS.login.limit, LIMITS.login.windowMs);
  const emailCheck = parsed.data.email
    ? await consumeRateLimit(
        `auth-email:${parsed.data.email.trim().toLowerCase()}`,
        LIMITS.loginPerEmail.limit,
        LIMITS.loginPerEmail.windowMs,
      )
    : { allowed: true };
  if (!ipCheck.allowed || !emailCheck.allowed) {
    return NextResponse.json(
      {
        errorCode: "RATE_LIMITED",
        message: "Terlalu banyak percobaan masuk. Tunggu beberapa menit.",
      },
      { status: 429 },
    );
  }

  let token: string;
  let user;
  try {
    const authResult = await authenticateConnectedUser(parsed.data);
    if (!authResult.ok) {
      return NextResponse.json(
        {
          errorCode: authResult.errorCode,
          message: authResult.message,
        },
        { status: 401, headers: { "Cache-Control": "no-store" } },
      );
    }
    user = authResult.user;
    token = createSessionToken(user.id, user.role);
  } catch (error) {
    console.error("[auth] Gagal membuat sesi:", error);
    return NextResponse.json(
      {
        errorCode: "SESSION_UNAVAILABLE",
        message:
          "Layanan akun sedang tidak tersedia. Coba lagi sebentar lagi.",
      },
      { status: 503 },
    );
  }

  const res = NextResponse.json(
    {
      mode: "CONNECTED",
      user,
    },
    { headers: { "Cache-Control": "no-store" } },
  );

  res.cookies.set(SESSION_COOKIE_NAME, token, sessionCookieOptions());

  return res;
}

export async function PATCH(req: NextRequest) {
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json(
      { errorCode: "UNAUTHENTICATED", message: "Belum masuk ke akun." },
      { status: 401 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { errorCode: "BAD_REQUEST", message: "Format pembaruan profil tidak valid." },
      { status: 400 },
    );
  }

  const parsed = UpdateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { errorCode: "VALIDATION_ERROR", message: "Input profil tidak valid." },
      { status: 400 },
    );
  }

  const updated = await updateConnectedUserProfile({
    userId: user.id,
    ...parsed.data,
  });

  return NextResponse.json(
    { user: updated },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function DELETE(req: NextRequest) {
  const action = req.nextUrl.searchParams.get("action") || "logout";
  const user = await getSessionUserFromRequest(req);

  let erasedSummary: { deletedCheckIns: number; deletedTickets: number } | null =
    null;
  if (action === "erase" && user) {
    erasedSummary = await deleteConnectedUserAccount(user.id);
  }

  const res = NextResponse.json(
    {
      mode: "SIGNED_OUT",
      user: null,
      erased: erasedSummary,
    },
    { headers: { "Cache-Control": "no-store" } },
  );

  res.cookies.delete(SESSION_COOKIE_NAME);
  return res;
}
