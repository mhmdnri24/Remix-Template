
import {
  createCookieSessionStorage,
  redirect,
} from "react-router";

import {
  type AuthUser,
  createDbSession,
  getAuthUserById,
  revokeDbSession,
} from "./auth";

// ============================================================
// TYPES
// ============================================================

export type SessionUser = {
  id: string;
  name: string;
  email?: string;
  roles: string[];
  permissions: string[];
  companyId: string | null;
};

export type PermissionMode = "all" | "any";

// ============================================================
// SESSION CONFIGURATION
// ============================================================

const secret = process.env.SESSION_SECRET;

if (!secret && process.env.NODE_ENV === "production") {
  throw new Error("SESSION_SECRET wajib diisi di production");
}

const storage = createCookieSessionStorage({
  cookie: {
    name: "__session",
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 8,
    secrets: [
      secret ?? "dev-only-secret-jangan-dipakai-di-production",
    ],
    secure: process.env.NODE_ENV === "production",
  },
});

// ============================================================
// SESSION HELPERS
// ============================================================

export async function getSession(request: Request) {
  return storage.getSession(
    request.headers.get("Cookie"),
  );
}

export async function getUser(
  request: Request,
): Promise<AuthUser | null> {
  const session = await getSession(request);
  const userId = session.get("userId") as string | undefined;

  if (!userId) {
    return null;
  }

  return getAuthUserById(userId);
}

// ============================================================
// AUTHENTICATION
// ============================================================

/**
 * Wajib login.
 * Belum login akan diarahkan ke halaman login.
 */
export async function requireUser(
  request: Request,
): Promise<AuthUser> {
  const user = await getUser(request);

  if (!user) {
    const url = new URL(request.url);

    const redirectTo = encodeURIComponent(
      url.pathname + url.search,
    );

    throw redirect(`/login?redirectTo=${redirectTo}`);
  }

  return user;
}

// ============================================================
// AUTHORIZATION CORE
// ============================================================

/**
 * Menghentikan request dengan HTTP 403.
 */
function forbidden(message = "You do not have permission to access this resource.") {
  throw new Response(message, {
    status: 403,
    statusText: "Forbidden",
  });
}

/**
 * Memastikan user memiliki permission.
 *
 * mode:
 * - all: semua permission harus dimiliki.
 * - any: minimal satu permission harus dimiliki.
 */
export function verifyPermission(
  user: AuthUser,
  permissionCodes: string | string[],
  mode: PermissionMode = "all",
): void {
  const requiredPermissions = Array.isArray(permissionCodes)
    ? permissionCodes
    : [permissionCodes];

  if (requiredPermissions.length === 0) {
    forbidden("No permission was specified.");
  }

  const userPermissions = new Set(user.permissions);

  const hasAccess =
    mode === "all"
      ? requiredPermissions.every((permission) =>
          userPermissions.has(permission),
        )
      : requiredPermissions.some((permission) =>
          userPermissions.has(permission),
        );

  if (!hasAccess) {
    forbidden(
      `Access denied. Required permission: ${requiredPermissions.join(", ")}`,
    );
  }
}

/**
 * Memastikan user memiliki role tertentu.
 */
export function verifyRole(
  user: AuthUser,
  roleCode: string | string[],
  mode: PermissionMode = "all",
): void {
  const requiredRoles = Array.isArray(roleCode)
    ? roleCode
    : [roleCode];

  if (requiredRoles.length === 0) {
    forbidden("No role was specified.");
  }

  const userRoles = new Set(user.roles);

  const hasAccess =
    mode === "all"
      ? requiredRoles.every((role) => userRoles.has(role))
      : requiredRoles.some((role) => userRoles.has(role));

  if (!hasAccess) {
    forbidden(
      `Access denied. Required role: ${requiredRoles.join(", ")}`,
    );
  }
}

// ============================================================
// AUTHORIZATION HELPERS FOR LOADER / ACTION
// ============================================================

/**
 * Wajib login + wajib memiliki permission.
 *
 * Default: semua permission harus dimiliki.
 */
export async function requirePermission(
  request: Request,
  permissionCodes: string | string[],
  mode: PermissionMode = "all",
): Promise<AuthUser> {
  const user = await requireUser(request);

  verifyPermission(user, permissionCodes, mode);

  return user;
}

/**
 * Wajib login + minimal satu permission.
 */
export async function requireAnyPermission(
  request: Request,
  permissionCodes: string[],
): Promise<AuthUser> {
  return requirePermission(request, permissionCodes, "any");
}

/**
 * Wajib login + semua permission harus dimiliki.
 */
export async function requireAllPermissions(
  request: Request,
  permissionCodes: string[],
): Promise<AuthUser> {
  return requirePermission(request, permissionCodes, "all");
}

/**
 * Wajib login + wajib memiliki role.
 */
export async function requireRole(
  request: Request,
  roleCode: string | string[],
  mode: PermissionMode = "all",
): Promise<AuthUser> {
  const user = await requireUser(request);

  verifyRole(user, roleCode, mode);

  return user;
}

/**
 * Wajib login + memiliki minimal satu role.
 */
export async function requireAnyRole(
  request: Request,
  roleCodes: string[],
): Promise<AuthUser> {
  return requireRole(request, roleCodes, "any");
}

// ============================================================
// REDIRECT HELPERS
// ============================================================

export function safeRedirect(
  to: string,
  fallback = "/",
) {
  return to.startsWith("/") && !to.startsWith("//")
    ? to
    : fallback;
}

// ============================================================
// LOGIN SESSION
// ============================================================

export async function createUserSession(
  user: AuthUser,
  request: Request,
  redirectTo: string,
) {
  const { rawToken } = await createDbSession(
    user.id,
    request,
  );

  const session = await storage.getSession();

  session.set("userId", user.id);
  session.set("sessionToken", rawToken);

  return redirect(redirectTo, {
    headers: {
      "Set-Cookie": await storage.commitSession(session),
    },
  });
}

// ============================================================
// LOGOUT SESSION
// ============================================================

export async function destroyUserSession(
  request: Request,
) {
  const session = await getSession(request);

  const token = session.get("sessionToken") as
    | string
    | undefined;

  await revokeDbSession(token);

  return storage.destroySession(session);
}
