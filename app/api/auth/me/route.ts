import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifyToken, SESSION_COOKIE_NAME } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import type { SessionUser } from "@/features/auth/types/auth.interface";

/**
 * GET /api/auth/me
 *
 * Devuelve la sesión únicamente si el JWT es válido
 * y la cuenta continúa habilitada en PostgreSQL.
 */
export async function GET(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;

  if (!token) {
    return NextResponse.json(
      { user: null },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }

  let payload;

  try {
    payload = await verifyToken(token);
  } catch {
    return NextResponse.json(
      { user: null },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }

  const account = await prisma.users.findUnique({
    where: { id: payload.sub },
    select: {
      id: true,
      email: true,
      name: true,
      picture_url: true,
      role: true,
      suspended_until: true,
      deleted_at: true,
    },
  });

  const isDeleted = !account || account.deleted_at !== null;
  const isSuspended =
    account?.suspended_until !== null &&
    account?.suspended_until !== undefined &&
    account.suspended_until > new Date();

  if (isDeleted || isSuspended) {
    return NextResponse.json(
      { user: null },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }

  const user: SessionUser = {
    id: account.id,
    email: account.email,
    name: account.name,
    picture: account.picture_url ?? undefined,
    role: account.role,
  };

  return NextResponse.json(
    { user },
    {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    },
  );
}
