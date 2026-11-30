import { timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { env } from "@/lib/env";
import { requireAdminSessionUser } from "@/lib/admin-session-auth";
import { AdminAuthError } from "@/lib/admin-auth-error";

export { AdminAuthError } from "@/lib/admin-auth-error";

/**
 * Guard de rutas admin por token compartido (header `x-admin-token`).
 * Se conserva para las rutas que explícitamente lo utilizan.
 */
export function requireAdminToken(req: Request): void {
  const expected = env.ADMIN_API_TOKEN;
  if (!expected) {
    throw new AdminAuthError("ADMIN_API_TOKEN no está configurado");
  }

  const given = req.headers.get("x-admin-token") ?? "";
  const givenBuf = Buffer.from(given);
  const expectedBuf = Buffer.from(expected);

  if (givenBuf.length !== expectedBuf.length || !timingSafeEqual(givenBuf, expectedBuf)) {
    throw new AdminAuthError("Token de administración inválido");
  }
}

/**
 * Autentica al administrador mediante una sesión humana válida
 * y comprueba sus privilegios actuales en PostgreSQL.
 */
export async function requireAdminUser(
  req: Request | NextRequest,
): Promise<{ sub: string; email: string; name: string; role: "ADMIN" }> {
  const user = await requireAdminSessionUser(req);

  return {
    sub: user.id,
    email: user.email,
    name: user.name,
    role: "ADMIN",
  };
}
