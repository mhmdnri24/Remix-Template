import { useFetcher, useRouteLoaderData } from "react-router";
import type { loader } from "~/root";

export function ThemeToggle() {
  const root = useRouteLoaderData<typeof loader>("root");
  const fetcher = useFetcher();

  // Langsung berubah di UI tanpa menunggu server
  const theme = fetcher.formData?.get("theme") ?? root?.theme ?? "light";
  const next = theme === "dark" ? "light" : "dark";

  return (
    <fetcher.Form
      method="post"
      action="/set-theme"
      onSubmit={() => {
        document.documentElement.dataset.theme = next;
        document.documentElement.dataset.agThemeMode = next;
      }}
    >
      <input type="hidden" name="theme" value={next} />
      <button type="submit" className="btn btn-ghost btn-sm">
        {theme === "dark" ? "Tema terang" : "Tema gelap"}
      </button>
    </fetcher.Form>
  );
}