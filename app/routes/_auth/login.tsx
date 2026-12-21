import { data, Form, redirect, useActionData, useSearchParams } from "react-router";
import type { ActionFunctionArgs, LoaderFunctionArgs, MetaFunction } from "react-router";
import { createUserSession, getUser, safeRedirect } from "~/.server/session";
import { verifyUserCredentials } from "~/.server/auth";

export const meta: MetaFunction = () => {
  return [{ title: "Masuk" }];
}

export async function loader({ request }: LoaderFunctionArgs) {
  if (await getUser(request)) throw redirect("/");
  return null;
}

export async function action({ request }: ActionFunctionArgs) {
  const form = await request.formData();
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const redirectTo = safeRedirect(String(form.get("redirectTo") ?? "/"));

  if (!email || !password) {
    return data({ error: "Email dan password wajib diisi." }, { status: 400 });
  }

  const user = await verifyUserCredentials(email, password);
if (!user) {
  return data({ error: "Email atau password salah." }, { status: 401 });
}
return createUserSession(user, request, redirectTo);
}

export default function Login() {
  const actionData = useActionData<typeof action>();
  const [params] = useSearchParams();
  const redirectTo = params.get("redirectTo") ?? "/";

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <Form
        method="post"
        className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-6 shadow-md"
      >
        <h1 className="text-xl font-bold">Masuk</h1>
        <input type="hidden" name="redirectTo" value={redirectTo} />

        <label className="block">
          <span className="mb-1 block text-[var(--fiori-label)]">Email</span>
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            className="h-9 w-full rounded-lg border border-[var(--fiori-field)] px-3 outline-none focus:outline-2 focus:outline-[#0032a5]"
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-[var(--fiori-label)]">Password</span>
          <input
            name="password"
            type="password"
            required
            autoComplete="current-password"
            className="h-9 w-full rounded-lg border border-[var(--fiori-field)] px-3 outline-none focus:outline-2 focus:outline-[#0032a5]"
          />
        </label>

        {actionData?.error && (
          <p className="rounded-lg border border-[#ffc2e0] bg-[#ffeaf4] px-3 py-2 text-[#aa0808]">
            {actionData.error}
          </p>
        )}

        <button
          type="submit"
          className="h-9 w-full cursor-pointer rounded-lg bg-[var(--fiori-brand)] font-semibold text-white hover:bg-[#0058b8]"
        >
          Masuk
        </button>
      </Form>
    </div>
  );
}