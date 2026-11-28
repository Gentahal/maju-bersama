import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { listApplications } from "@/lib/db/counselor-application-store";
import { APPLICATION_STATUSES, type ApplicationStatus } from "@/lib/schemas/counselor-application";

/** GET: antrean lamaran psikolog untuk diverifikasi admin. `?status=DIAJUKAN,DITINJAU` memfilter. */
export async function GET(req: NextRequest) {
  const auth = await requireRole(req, ["ADMIN"]);
  if (!auth.ok) return auth.response;

  const raw = req.nextUrl.searchParams.get("status");
  const statuses = raw
    ? (raw
        .split(",")
        .map((s) => s.trim())
        .filter((s): s is ApplicationStatus =>
          (APPLICATION_STATUSES as ReadonlyArray<string>).includes(s),
        ))
    : undefined;

  const applications = await listApplications({ statuses });
  return NextResponse.json({ applications }, { headers: { "Cache-Control": "no-store" } });
}
