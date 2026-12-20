
import { Fragment } from "react";
import { Link, useLocation } from "react-router";
import { ChevronDown } from "lucide-react";
import type { MenuNode } from "./menu.types";

type Props = {
  menus: MenuNode[];
  selectedMenuId: string | null;
  onMenuSelect: (menu: MenuNode) => void;
};

function isPathActive(pathname: string, routePath: string | null) {
  if (!routePath) return false;

  return (
    pathname === routePath ||
    pathname.startsWith(`${routePath}/`)
  );
}

function hasActiveChild(menu: MenuNode, pathname: string): boolean {
  return (
    isPathActive(pathname, menu.routePath) ||
    menu.children.some((child) => hasActiveChild(child, pathname))
  );
}

function ChildMenus({
  menus,
  pathname,
  onNavigate,
}: {
  menus: MenuNode[];
  pathname: string;
  onNavigate: () => void;
}) {
  return (
    <div className="fiori-tab-dropdown-list">
      {menus.map((menu) => {
        const active = hasActiveChild(menu, pathname);

        if (menu.menuType === "GROUP") {
          return (
            <div key={menu.id} className="fiori-tab-dropdown-group">
              <div className={`fiori-tab-dropdown-heading${active ? " is-active" : ""}`}>
                {menu.menuName}
              </div>

              <ChildMenus
                menus={menu.children}
                pathname={pathname}
                onNavigate={onNavigate}
              />
            </div>
          );
        }

        const to =
          menu.menuType === "EXTERNAL"
            ? menu.externalUrl
            : menu.routePath;

        if (!to) return null;

        return menu.menuType === "EXTERNAL" ? (
          <a
            key={menu.id}
            href={to}
            target={menu.openInNewTab ? "_blank" : undefined}
            rel={menu.openInNewTab ? "noreferrer" : undefined}
            className={`fiori-tab-dropdown-item${active ? " is-active" : ""}`}
            onClick={onNavigate}
          >
            {menu.menuName}
          </a>
        ) : (
          <Link
            key={menu.id}
            to={to}
            className={`fiori-tab-dropdown-item${active ? " is-active" : ""}`}
            onClick={onNavigate}
          >
            {menu.menuName}
          </Link>
        );
      })}
    </div>
  );
}

export function TabBar({
  menus,
  selectedMenuId,
  onMenuSelect,
}: Props) {
  const { pathname } = useLocation();

  const parentMenus = [...menus].sort(
    (a, b) => a.sortOrder - b.sortOrder,
  );

  return (
    <nav className="fiori-tabbar" aria-label="Navigasi utama">
      {parentMenus.map((menu, index) => {
        const hasChildren = menu.children.length > 0;
        const selected = selectedMenuId === menu.id;
        const active = hasActiveChild(menu, pathname);

        return (
          <Fragment key={menu.id}>
            <div className="fiori-tab-wrapper">
              {hasChildren ? (
                <button
                  type="button"
                  className={`fiori-tab${active ? " is-active" : ""}${selected ? " is-open" : ""}`}
                  onClick={() => onMenuSelect(menu)}
                  aria-expanded={selected}
                >
                 <div className="flex items-center gap-1">
                   {menu.menuName}
                  <ChevronDown
                    size={16}
                    className={`fiori-tab-chevron${selected ? " rotate-180" : ""}`}
                  />
                 </div>
                </button>
              ) : menu.routePath ? (
                <Link
                  to={menu.routePath}
                  className={`fiori-tab${active ? " is-active" : ""}`}
                  onClick={() => onMenuSelect(menu)}
                >
                  {menu.menuName}
                </Link>
              ) : (
                <span className="fiori-tab">{menu.menuName}</span>
              )}

              {hasChildren && selected && (
                <div className="fiori-tab-dropdown">
                  <ChildMenus
                    menus={menu.children}
                    pathname={pathname}
                    onNavigate={() => onMenuSelect(menu)}
                  />
                </div>
              )}
            </div>

            {index === 0 && (
              <span className="fiori-tab-sep" />
            )}
          </Fragment>
        );
      })}
    </nav>
  );
}
