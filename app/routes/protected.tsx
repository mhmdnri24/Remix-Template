import { useState } from "react";
import { Outlet } from "react-router";
import { requireUser } from "~/.server/session";
import { getAccessibleMenus } from "~/.server/menu";
import { ShellBar } from "~/components/shell/ShellBar";
import { TabBar } from "~/components/shell/TabBar";
import { Footer } from "~/components/shell/Footer";
import type { MenuNode } from "~/components/shell/menu.types";

export async function loader({ request }: { request: Request }) {
  const user = await requireUser(request);
  const menus = await getAccessibleMenus(user);

  return { user, menus };
}

export default function ProtectedLayout({
  loaderData,
}: {
  loaderData: Awaited<ReturnType<typeof loader>>;
}) {
  const { user, menus } = loaderData;

  const [selectedMenu, setSelectedMenu] =
    useState<MenuNode | null>(null);

  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="fiori-shell-layout">
      <ShellBar
        user={{
          name: user.fullName,
          email: user.email,
        }}
        menus={menus}
        selectedMenu={selectedMenu}
        menuOpen={menuOpen}
        onMenuClose={() => setMenuOpen(false)}
        onMenuClick={() => setMenuOpen((prev) => !prev)}
      />

      <TabBar
        menus={menus}
        selectedMenuId={selectedMenu?.id ?? null}
        onMenuSelect={(menu) => {
          if (selectedMenu?.id === menu.id) {
            setSelectedMenu(null);
          } else {
            setSelectedMenu(menu);
          }
        }}
      />

      <main className="fiori-content fiori-content--with-bg">
        <div className="fiori-content-inner">
          <Outlet />
        </div>
      </main>

      <Footer />
    </div>
  );
}