import crypto from "node:crypto";
import { redirect } from "react-router";
import { or } from "@prisma/orm-postgres/orm-client";
import { db } from "~/../src/prisma/db"; // sesuaikan alias tsconfig jika ada

export type AuthUser = {
  id: string;
  email: string;
  username: string | null;
  fullName: string;
  companyId: string | null;
  roles: string[];
  permissions: string[];
};

export type PermissionMode = "all" | "any";

function normalizePermissions(permissions: string | string[]): string[] {
  return Array.isArray(permissions) ? permissions : [permissions];
}

export function hasPermissions(
  user: AuthUser | null | undefined,
  permissions: string | string[],
  mode: PermissionMode = "all",
): boolean {
  if (!user) return false;
  if (user.roles.includes("SUPER_ADMIN")) return true;

  const list = normalizePermissions(permissions);
  if (list.length === 0) return true;

  return mode === "any"
    ? list.some((code) => user.permissions.includes(code))
    : list.every((code) => user.permissions.includes(code));
}

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}


/**
 * Verifikasi password.
 * Catatan: jika di prisma/seed.ts masih memakai plain/scrypt/bcrypt,
 * sesuaikan fungsi verifyPassword ini dengan format hash yang dipakai saat seed.
 */
export function verifyPassword(plain: string, storedHash: string): boolean {
  // Contoh dukungan format "scrypt:<salt>:<hex>" (bawaan Node.js crypto tanpa dependency tambahan)
  if (storedHash.startsWith("scrypt:")) {
    const [, salt, keyHex] = storedHash.split(":");
    if (!salt || !keyHex) return false;
    const derived = crypto.scryptSync(plain, salt, 64);
    const keyBuf = Buffer.from(keyHex, "hex");
    if (derived.length !== keyBuf.length) return false;
    return crypto.timingSafeEqual(derived, keyBuf);
  }
  // Fallback perbandingan aman (untuk development jika hash belum di-migrate)
  if (process.env.NODE_ENV !== "production") {
    return plain === storedHash;
  }
  return false;
}

export function hashPassword(plain: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(plain, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

/**
 * Ambil user + roles + permissions aktif dari database berdasarkan userId.
 */
export async function getAuthUserById(userId: string): Promise<AuthUser | null> {
  const user = await db.orm.public.AppUser.where({ id: userId })
    .include('companies', (companies) =>
      companies
        .where({ isActive: true })
        .include('userRoles', (userRoles) =>
          userRoles
            .where({ isActive: true })
            .include('role', (role) =>
              role.include('permissions', (permissions) =>
                permissions.include('permission'),
              ),
            ),
        ),
    )
    .first();

  if (!user || user.status !== "ACTIVE") return null;

  const activeCompany = user.companies.find((c) => c.isDefault) ?? user.companies[0] ?? null;
  const roles = new Set<string>();
  const permissions = new Set<string>();
  const now = Date.now();

  for (const company of user.companies) {
    for (const ur of company.userRoles) {
      if (ur.expiresAt && new Date(ur.expiresAt).getTime() < now) continue;
      if (!ur.role) continue;
      if (!ur.role.isActive) continue;
      roles.add(ur.role.roleCode);
      for (const rp of ur.role.permissions) {
        permissions.add(rp.permission.permissionCode);
      }
    }
  }

  return {
    id: user.id,
    email: user.email,
    username: user.username ?? null,
    fullName: user.fullName,
    companyId: activeCompany?.companyId ?? null,
    roles: Array.from(roles),
    permissions: Array.from(permissions),
  };
}

/**
 * Verifikasi kredensial login dari tabel app_users.
 */
export async function verifyUserCredentials(
  emailOrUsername: string,
  password: string,
): Promise<AuthUser | null> {
  const identifier = emailOrUsername.trim().toLowerCase();
  const user = await db.orm.public.AppUser
    .where((u) => or(u.email.eq(identifier), u.username.eq(identifier)))
    .first();

  if (!user || user.status !== "ACTIVE") return null;

  if (user.lockedUntil && new Date(user.lockedUntil).getTime() > Date.now()) {
    return null;
  }

  const valid = verifyPassword(password, user.passwordHash);
  if (!valid) {
    await db.orm.public.AppUser.where({ id: user.id }).updateFirst({
      failedLoginCount: (user.failedLoginCount ?? 0) + 1,
    });
    return null;
  }

  await db.orm.public.AppUser.where({ id: user.id }).updateFirst({
    failedLoginCount: 0,
    lastLoginAt: new Date(),
  });

  return getAuthUserById(user.id);
}

/**
 * Simpan session aktif ke tabel user_sessions.
 */
export async function createDbSession(
  userId: string,
  request: Request,
  ttlHours = 8,
) {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const refreshTokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + ttlHours * 60 * 60 * 1000);

  await db.orm.public.UserSession.create({
    userId,
    refreshTokenHash,
    status: "ACTIVE",
    ipAddress:
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
    userAgent: request.headers.get("user-agent") ?? null,
    expiresAt,
  });

  return { rawToken, expiresAt };
}

export async function revokeDbSession(rawToken: string | undefined) {
  if (!rawToken) return;
  const refreshTokenHash = hashToken(rawToken);
  await db.orm.public.UserSession.where({ refreshTokenHash, status: "ACTIVE" }).updateAndCount({
    status: "REVOKED",
    revokedAt: new Date(),
  });
}

/* ============================================================
 * HELPER PEMBATASAN UNTUK LOADER & ACTION
 * ============================================================ */

export function hasPermission(user: AuthUser | null | undefined, code: string) {
  if (!user) return false;
  if (user.roles.includes("SUPER_ADMIN")) return true;
  return user.permissions.includes(code);
}

export function hasAnyPermission(
  user: AuthUser | null | undefined,
  codes: string[],
) {
  if (!user) return false;
  if (user.roles.includes("SUPER_ADMIN")) return true;
  return codes.some((c) => user.permissions.includes(c));
}

export function hasRole(user: AuthUser | null | undefined, roleCode: string) {
  if (!user) return false;
  return user.roles.includes(roleCode);
}

/** Lempar 403 Response jika user tidak punya permission (cocok untuk loader & action). */
export function assertPermission(
  user: AuthUser,
  permissions: string | string[],
  mode: PermissionMode = "all",
): void {
  const list = normalizePermissions(permissions);
  if (!hasPermissions(user, list, mode)) {
    throw new Response(
      JSON.stringify({
        error: "Forbidden",
        message:
          mode === "any"
            ? `Anda tidak memiliki salah satu izin: ${list.join(", ")}`
            : `Anda tidak memiliki izin: ${list.join(", ")}`,
      }),
      { status: 403, headers: { "Content-Type": "application/json" } },
    );
  }
}

export function assertAnyPermission(user: AuthUser, permissionCodes: string[]) {
  if (!hasAnyPermission(user, permissionCodes)) {
    throw new Response(
      JSON.stringify({
        error: "Forbidden",
        message: `Anda tidak memiliki salah satu izin: ${permissionCodes.join(", ")}`,
      }),
      { status: 403, headers: { "Content-Type": "application/json" } },
    );
  }
}

export function assertRole(user: AuthUser, roleCode: string) {
  if (!hasRole(user, roleCode)) {
    throw redirect("/");
  }
}