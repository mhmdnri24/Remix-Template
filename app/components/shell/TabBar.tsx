import { Fragment, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { createPortal } from "react-dom";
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
                <span className="text-[#0065d9]">
                  {menu.menuName}
                </span>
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

  // The currently open parent menu (only GROUP/child menus can open a dropdown).
  const openMenu = parentMenus.find(
    (menu) => menu.id === selectedMenuId && menu.children.length > 0,
  );

  const triggerRefs = useRef<Map<string, HTMLElement | null>>(
    new Map(),
  );
  const [dropdownPos, setDropdownPos] = useState<{
    top: number;
    left: number;
    width: number;
  } | null>(null);

  // Position the open dropdown fixed to its trigger so it is never
  // clipped by the horizontally scrollable tab strip.
  useLayoutEffect(() => {
    if (!openMenu) {
      setDropdownPos(null);
      return;
    }

    const update = () => {
      const el = triggerRefs.current.get(openMenu.id);
      if (!el) {
        setDropdownPos(null);
        return;
      }
      const rect = el.getBoundingClientRect();
      const isNarrow = window.innerWidth <= 640;

      if (isNarrow) {
        // Full-width sheet anchored under the trigger.
        setDropdownPos({
          top: rect.bottom + 2,
          left: 8,
          width: window.innerWidth - 16,
        });
        return;
      }

      const width = Math.max(rect.width, 240);
      // Keep the dropdown inside the viewport horizontally.
      const maxLeft = window.innerWidth - width - 8;
      const left = Math.min(Math.max(rect.left, 8), maxLeft);
      setDropdownPos({ top: rect.bottom + 2, left, width });
    };

    update();

    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
    };
  }, [openMenu?.id]);

  const closeAndNavigate = (menu: MenuNode) => {
    onMenuSelect(menu);
  };

  return (
    <>
      <nav className="fiori-tabbar" aria-label="Navigasi utama">
        <div className="fiori-tab-scroll">
          {parentMenus.map((menu, index) => {
            const hasChildren = menu.children.length > 0;
            const selected = selectedMenuId === menu.id;
            const active = hasActiveChild(menu, pathname);

            return (
              <Fragment key={menu.id}>
                <div className="fiori-tab-wrapper">
                  {hasChildren ? (
                    <button
                      ref={(el) => {
                        if (el) triggerRefs.current.set(menu.id, el);
                        else triggerRefs.current.delete(menu.id);
                      }}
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
                      ref={(el) => {
                        if (el) triggerRefs.current.set(menu.id, el);
                        else triggerRefs.current.delete(menu.id);
                      }}
                      to={menu.routePath}
                      className={`fiori-tab${active ? " is-active" : ""}`}
                      onClick={() => closeAndNavigate(menu)}
                    >
                      {menu.menuName}
                    </Link>
                  ) : (
                    <span className="fiori-tab">{menu.menuName}</span>
                  )}
                </div>

                {index === 0 && <span className="fiori-tab-sep" />}
              </Fragment>
            );
          })}
        </div>
      </nav>

      {openMenu && dropdownPos &&
        createPortal(
          <div
            className="fiori-tab-dropdown fiori-tab-dropdown--fixed"
            role="menu"
            style={
              {
                top: dropdownPos.top,
                left: dropdownPos.left,
                width: dropdownPos.width,
              } as CSSProperties
            }
          >
            <ChildMenus
              menus={openMenu.children}
              pathname={pathname}
              onNavigate={() => onMenuSelect(openMenu)}
            />
          </div>,
          document.body,
        )}
    </>
  );
}