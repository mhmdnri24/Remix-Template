import { redirect } from "react-router";
import { destroyUserSession } from "~/.server/session";

export async function action({ request }: { request: Request }) {
  return redirect("/login", {
    headers: { "Set-Cookie": await destroyUserSession(request) },
  });
}

export async function loader() {
  return redirect("/");
}