import { data } from "react-router";
import type { ActionFunctionArgs } from "react-router";
import { themeCookie } from "~/theme.server";

export async function action({ request }: ActionFunctionArgs) {
  const form = await request.formData();
  const theme = form.get("theme") === "dark" ? "dark" : "light";

  return data(
    { theme },
    { headers: { "Set-Cookie": await themeCookie.serialize(theme) } },
  );
}