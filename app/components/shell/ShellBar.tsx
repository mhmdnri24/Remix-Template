
import { useEffect, useRef, useState } from "react";
import { Form, Link, useLocation } from "react-router";

import type { SessionUser } from "~/.server/session";
import type { MenuNode } from "./menu.types";

import { BrandLogo } from "./BrandLogo";
import { ShellIcon } from "./ShellIcon";

type Props = {
  user: Pick<SessionUser, "name" | "email">;
  title?: string;
  onMenuClick?: () => void;
  menus: MenuNode[];

  // State navigasi dari ProtectedLayout
  selectedMenu?: MenuNode | null;
  menuOpen?: boolean;
  onMenuClose?: () => void;
};

type MenuChildrenProps = {
  menus: MenuNode[];
  pathname: string;
  onNavigate: () => void;
};

function normalizePath(path: string) {
  return path.length > 1 && path.endsWith("/")
    ? path.slice(0, -1)
    : path;
}

function isPathActive(
  pathname: string,
  routePath: string | null,
) {
  if (!routePath) return false;

  const current = normalizePath(pathname);
  const route = normalizePath(routePath);

  return current === route || current.startsWith(`${route}/`);
}

function hasActiveChild(
  menu: MenuNode,
  pathname: string,
): boolean {
  if (isPathActive(pathname, menu.routePath)) {
    return true;
  }

  return menu.children.some((child) =>
    hasActiveChild(child, pathname),
  );
}

function MenuChildren({
  menus,
  pathname,
  onNavigate,
}: MenuChildrenProps) {
  return (
    <ul className="fiori-nav-list">
      {menus.map((menu) => {
        const active = hasActiveChild(menu, pathname);

        if (menu.menuType === "GROUP") {
          return (
            <li key={menu.id} className="fiori-nav-nested">
              <div
                className={`fiori-nav-item fiori-nav-parent ${
                  active ? "is-active" : ""
                }`}
              >
                {menu.menuName}
              </div>

              {menu.children.length > 0 && (
                <MenuChildren
                  menus={menu.children}
                  pathname={pathname}
                  onNavigate={onNavigate}
                />
              )}
            </li>
          );
        }

        const to =
          menu.menuType === "EXTERNAL"
            ? menu.externalUrl
            : menu.routePath;

        if (!to) return null;

        if (menu.menuType === "EXTERNAL") {
          return (
            <li key={menu.id}>
              <a
                href={to}
                target={menu.openInNewTab ? "_blank" : undefined}
                rel={menu.openInNewTab ? "noreferrer" : undefined}
                className={`fiori-nav-item ${
                  active ? "is-active" : ""
                }`}
                onClick={onNavigate}
              >
                <span>{menu.menuName}</span>
                <span className="fiori-nav-ext-badge">EXT</span>
              </a>
            </li>
          );
        }

        return (
          <li key={menu.id}>
            <Link
              to={to}
              className={`fiori-nav-item ${
                active ? "is-active" : ""
              }`}
              aria-current={active ? "page" : undefined}
              onClick={onNavigate}
            >
              {menu.menuName}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function ShellBar({
  user,
  title = "Home",
  onMenuClick,
  menus,
  selectedMenu,
  menuOpen = false,
  onMenuClose,
}: Props) {
  const { pathname } = useLocation();

  const [profileOpen, setProfileOpen] = useState(false);

  const [collapsed, setCollapsed] = useState<
    Record<string, boolean>
  >({});

  const menuRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  // Tutup menu ketika halaman berubah.
  useEffect(() => {
    onMenuClose?.();
    setProfileOpen(false);
  }, [pathname]);

  // Tutup popover ketika klik di luar atau Escape.
  useEffect(() => {
    if (!menuOpen && !profileOpen) return;

    const onDown = (event: MouseEvent) => {
      const target = event.target as Node;

      if (
        menuOpen &&
        !menuRef.current?.contains(target)
      ) {
        onMenuClose?.();
      }

      if (
        profileOpen &&
        !profileRef.current?.contains(target)
      ) {
        setProfileOpen(false);
      }
    };

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onMenuClose?.();
        setProfileOpen(false);
      }
    };

    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);

    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen, profileOpen, onMenuClose]);

  // Buka otomatis parent yang dipilih dari TabBar.
  useEffect(() => {
    if (!selectedMenu) return;

    setCollapsed((prev) => ({
      ...prev,
      [selectedMenu.id]: false,
    }));
  }, [selectedMenu?.id]);

  const toggleGroup = (id: string) => {
    setCollapsed((prev) => ({
      ...prev,
      [id]: !(prev[id] ?? true),
    }));
  };

  const handleMenuButtonClick = () => {
    setProfileOpen(false);
    onMenuClick?.();
  };

  const handleNavigate = () => {
    onMenuClose?.();
  };

  const initials = user.name.slice(0, 2).toUpperCase();

  const isHomeActive =
    pathname === "/" || pathname === "/home";

  return (
    <header className="fiori-shell">
      {/* MENU BUTTON + NAVIGATION POPOVER */}
      <div className="fiori-menu-wrap" ref={menuRef}>
        <button
          type="button"
          className="fiori-sbtn"
          aria-label="Menu"
          aria-haspopup="true"
          aria-expanded={menuOpen}
          onClick={handleMenuButtonClick}
        >
          <ShellIcon name="menu" />
        </button>

        {menuOpen && (
          <nav
            className="fiori-nav-popover"
            aria-label="Navigasi utama"
          >
            {/* HOME */}
            <Link
              to="/"
              className={`fiori-nav-home ${
                isHomeActive ? "is-active" : ""
              }`}
              onClick={handleNavigate}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                width={18}
                height={18}
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m3 10 9-7 9 7" />
                <path d="M5 9v12h14V9M9 21v-7h6v7" />
              </svg>

              <span>My Home</span>
            </Link>

            {/* DATABASE MENUS */}
            <div className="fiori-nav-scroll">
              {menus.map((parent) => {
                const isGroup =
                  parent.menuType === "GROUP";

                const isOpen =
                  !(collapsed[parent.id] ?? true);

                const active = hasActiveChild(
                  parent,
                  pathname,
                );

                const selected = selectedMenu?.id === parent.id;

                // Parent berupa PAGE atau EXTERNAL.
                if (!isGroup) {
                  const to =
                    parent.menuType === "EXTERNAL"
                      ? parent.externalUrl
                      : parent.routePath;

                  if (!to) return null;

                  return (
                    <div
                      key={parent.id}
                      className="fiori-nav-group"
                    >
                      {parent.menuType === "EXTERNAL" ? (
                        <a
                          href={to}
                          target={
                            parent.openInNewTab
                              ? "_blank"
                              : undefined
                          }
                          rel={
                            parent.openInNewTab
                              ? "noreferrer"
                              : undefined
                          }
                          className={`fiori-nav-group-btn ${
                            active ? "is-active" : ""
                          }`}
                          onClick={handleNavigate}
                        >
                          <span>{parent.menuName}</span>
                        </a>
                      ) : (
                        <Link
                          to={to}
                          className={`fiori-nav-group-btn ${
                            active ? "is-active" : ""
                          }`}
                          onClick={handleNavigate}
                        >
                          <span>{parent.menuName}</span>
                        </Link>
                      )}
                    </div>
                  );
                }

                // Parent berupa GROUP.
                return (
                  <div
                    key={parent.id}
                    className="fiori-nav-group"
                  >
                    <button
                      type="button"
                      className={`fiori-nav-group-btn ${
                        active || selected ? "is-active" : ""
                      }`}
                      aria-expanded={isOpen}
                      onClick={() => toggleGroup(parent.id)}
                    >
                      <span>{parent.menuName}</span>

                      <span
                        className={`fiori-nav-chevron ${
                          isOpen ? "is-open" : ""
                        }`}
                      >
                        <ShellIcon
                          name="chevron"
                          size={14}
                          strokeWidth={2.4}
                        />
                      </span>
                    </button>

                    {isOpen && parent.children.length > 0 && (
                      <MenuChildren
                        menus={parent.children}
                        pathname={pathname}
                        onNavigate={handleNavigate}
                      />
                    )}
                  </div>
                );
              })}
            </div>

            {/* FOOTER */}
            <div className="fiori-nav-footer">
              <Link
                to="/apps"
                className={`fiori-nav-footer-item ${
                  pathname === "/apps" ? "is-active" : ""
                }`}
                onClick={handleNavigate}
              >
                <ShellIcon name="gem" />
                <span>All Apps</span>
              </Link>
            </div>
          </nav>
        )}
      </div>

      {/* BRAND */}
      <Link
        to="/"
        className="fiori-logo"
        aria-label="Beranda"
      >
        <BrandLogo />
      </Link>

      <span className="fiori-vsep" />

      {/* CURRENT APPLICATION TITLE */}
      <button
        type="button"
        className="fiori-home-title"
      >
        {title}

        <ShellIcon
          name="chevron"
          size={14}
          strokeWidth={3}
        />
      </button>

      {/* RIGHT SECTION */}
      <div className="fiori-right">
        {/* SEARCH */}
        <Form
          className="fiori-search"
          role="search"
          onSubmit={(event) => event.preventDefault()}
        >
          <button
            type="button"
            className="fiori-search-scope"
          >
            All

            <ShellIcon
              name="chevron"
              size={14}
              strokeWidth={3}
            />
          </button>

          <span className="fiori-search-sep" />

          <input
            type="text"
            placeholder="Search or app launch"
            aria-label="Search"
          />

          <button
            type="submit"
            className="fiori-search-go"
            aria-label="Cari"
          >
            <ShellIcon name="search" />
          </button>
        </Form>

        {/* NOTIFICATION */}
        <button
          type="button"
          className="fiori-sbtn"
          aria-label="Notifikasi"
        >
          <ShellIcon name="bell" />
        </button>

        {/* PROFILE */}
        <div
          className="fiori-profile"
          ref={profileRef}
        >
          <button
            type="button"
            className="fiori-avatar"
            aria-label="Akun"
            aria-haspopup="menu"
            aria-expanded={profileOpen}
            onClick={() => {
              onMenuClose?.();
              setProfileOpen((prev) => !prev);
            }}
          >
            {initials}
          </button>

          {profileOpen && (
            <div
              className="fiori-popover"
              role="menu"
            >
              <div className="fiori-popover-head">
                <b>{user.name}</b>

                {user.email && (
                  <span>{user.email}</span>
                )}
              </div>

              <Form method="post" action="/logout">
                <button
                  type="submit"
                  className="fiori-popover-item"
                  role="menuitem"
                >
                  Keluar
                </button>
              </Form>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
