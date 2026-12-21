import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { CSSProperties } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation } from "react-router";
import { ChevronDown } from "lucide-react";
import type { MenuNode } from "./menu.types";

type Props = {
  menus: MenuNode[];
  selectedMenuId: string | null;
  onMenuSelect: (menu: MenuNode) => void;
  onMenuClose?: () => void;
};

function normalizePath(path: string) {
  return path.length > 1 && path.endsWith("/")
    ? path.slice(0, -1)
    : path;
}

function isPathActive(pathname: string, routePath: string | null) {
  if (!routePath) return false;

  const current = normalizePath(pathname);
  const route = normalizePath(routePath);

  if (route === "/") return current === "/";
  return current === route || current.startsWith(`${route}/`);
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
              <div
                className={`fiori-tab-dropdown-heading${active ? " is-active" : ""}`}
              >
                <span>{menu.menuName}</span>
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

        if (menu.menuType === "EXTERNAL") {
          return (
            <a
              key={menu.id}
              href={to}
              role="menuitem"
              target={menu.openInNewTab ? "_blank" : undefined}
              rel={menu.openInNewTab ? "noreferrer" : undefined}
              className={`fiori-tab-dropdown-item${active ? " is-active" : ""}`}
              onClick={onNavigate}
            >
              <span>{menu.menuName}</span>
              <span className="fiori-nav-ext-badge">EXT</span>
            </a>
          );
        }

        return (
          <Link
            key={menu.id}
            to={to}
            role="menuitem"
            aria-current={active ? "page" : undefined}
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
  onMenuClose,
}: Props) {
  const { pathname } = useLocation();

  const parentMenus = useMemo(
    () => [...menus].sort((a, b) => a.sortOrder - b.sortOrder),
    [menus],
  );

  const openMenu = parentMenus.find(
    (menu) => menu.id === selectedMenuId && menu.children.length > 0,
  );

  const triggerRefs = useRef(new Map());

  const dropdownRef = useRef<HTMLDivElement>(null);

  const [dropdownPos, setDropdownPos] = useState<{
    top: number;
    left: number;
    width: number;
  } | null>(null);

  const closeMenu = () => {
    if (onMenuClose) onMenuClose();
    else if (openMenu) onMenuSelect(openMenu);
  };

  // Tutup dropdown saat klik di luar atau tekan Escape.
  useEffect(() => {
    if (!openMenu) return;

    const onMouseDown = (event: MouseEvent) => {
      const target = event.target as Node;
      const triggerEl = triggerRefs.current.get(openMenu.id);

      if (
        dropdownRef.current?.contains(target) ||
        triggerEl?.contains(target)
      ) {
        return;
      }

      closeMenu();
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeMenu();
        triggerRefs.current.get(openMenu.id)?.focus();
      }
    };

    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [openMenu?.id]);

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
        setDropdownPos({
          top: rect.bottom + 2,
          left: 8,
          width: window.innerWidth - 16,
        });
        return;
      }

      const width = Math.max(rect.width, 240);
      const maxLeft = Math.max(8, window.innerWidth - width - 8);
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
                      aria-haspopup="menu"
                      aria-expanded={selected}
                    >
                      <span className="inline-flex items-center gap-1">
                        {menu.menuName}
                        <ChevronDown
                          size={16}
                          className={`fiori-tab-chevron${selected ? " rotate-180" : ""}`}
                        />
                      </span>
                    </button>
                  ) : menu.menuType === "EXTERNAL" && menu.externalUrl ? (
                    <a
                      href={menu.externalUrl}
                      target={menu.openInNewTab ? "_blank" : undefined}
                      rel={menu.openInNewTab ? "noreferrer" : undefined}
                      className={`fiori-tab${active ? " is-active" : ""}`}
                    >
                      {menu.menuName}
                    </a>
                  ) : menu.routePath ? (
                    <Link
                      to={menu.routePath}
                      aria-current={active ? "page" : undefined}
                      className={`fiori-tab${active ? " is-active" : ""}`}
                      onClick={() => onMenuSelect(menu)}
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

      {openMenu &&
        dropdownPos &&
        createPortal(
          <div
            ref={dropdownRef}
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
              onNavigate={closeMenu}
            />
          </div>,
          document.body,
        )}
    </>
  );
}