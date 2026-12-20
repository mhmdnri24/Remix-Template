import { createCookieSessionStorage, redirect } from "react-router";

export type SessionUser = {
  id: string;
  name: string;
  email?: string;
};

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
    maxAge: 60 * 60 * 8, // 8 jam
    secrets: [secret ?? "dev-only-secret-jangan-dipakai-di-production"],
    secure: process.env.NODE_ENV === "production",
  },
});

export async function getSession(request: Request) {
  return storage.getSession(request.headers.get("Cookie"));
}

export async function getUser(request: Request): Promise<SessionUser | null> {
  const session = await getSession(request);
  return (session.get("user") as SessionUser | undefined) ?? null;
}

/** Dipakai di loader route yang dilindungi. Redirect ke /login kalau belum login. */
export async function requireUser(request: Request): Promise<SessionUser> {
  const user = await getUser(request);
  if (!user) {
    const url = new URL(request.url);
    const redirectTo = encodeURIComponent(url.pathname + url.search);
    throw redirect(`/login?redirectTo=${redirectTo}`);
  }
  return user;
}

/** Cegah open redirect: hanya izinkan path internal. */
export function safeRedirect(to: string, fallback = "/") {
  return to.startsWith("/") && !to.startsWith("//") ? to : fallback;
}

export async function createUserSession(user: SessionUser, redirectTo: string) {
  const session = await storage.getSession();
  session.set("user", user);
  return redirect(redirectTo, {
    headers: { "Set-Cookie": await storage.commitSession(session) },
  });
}

export async function destroyUserSession(request: Request) {
  const session = await getSession(request);
  return storage.destroySession(session);
}

/**
 * TODO: ganti dengan verifikasi asli (cari user di database + bandingkan hash password).
 * Sementara: development menerima kredensial apa saja, production selalu menolak.
 */
export async function verifyLogin(
  email: string,
  _password: string,
): Promise<SessionUser | null> {
  if (process.env.NODE_ENV === "production") return null;
  return { id: email, name: email.split("@")[0] || "User", email };
}