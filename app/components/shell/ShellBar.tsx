import { useEffect, useRef, useState } from "react";
import { Form, Link, useLocation } from "react-router";
import type { SessionUser } from "~/.server/session";
import { BrandLogo } from "./BrandLogo";
import { ShellIcon } from "./ShellIcon";

export type NavItem = {
  id: string;
  label: string;
  to: string;
  icon?: "home" | "plus" | "spaces";
};

export type NavGroup = {
  id: string;
  label: string;
  defaultOpen?: boolean;
  items: NavItem[];
};

type Props = {
  user: Pick<SessionUser, "name" | "email">;
  title?: string;
  onMenuClick?: () => void;
  navGroups?: NavGroup[];
  allSpacesItem?: NavItem;
};

const DEFAULT_GROUPS: NavGroup[] = [
  {
    id: "favorites",
    label: "Favorite Apps",
    defaultOpen: true,
    items: [{ id: "add-apps", label: "Add Apps", to: "/apps/add" }],
  },
  {
    id: "spaces",
    label: "My Spaces",
    defaultOpen: true,
    items: [
      { id: "finance", label: "Finance", to: "/spaces/finance" },
      { id: "supply-chain", label: "Manufacturing and Supply Chain", to: "/spaces/supply-chain" },
      { id: "procurement", label: "Procurement", to: "/spaces/procurement" },
      { id: "projects", label: "Project Management", to: "/spaces/projects" },
      { id: "sales", label: "Sales", to: "/spaces/sales" },
      { id: "other", label: "Other", to: "/spaces/other" },
    ],
  },
];

const DEFAULT_ALL_SPACES: NavItem = {
  id: "all-spaces",
  label: "All Spaces",
  to: "/spaces",
  icon: "spaces",
};

export function ShellBar({
  user,
  title = "Home",
  onMenuClick,
  navGroups = DEFAULT_GROUPS,
  allSpacesItem = DEFAULT_ALL_SPACES,
}: Props) {
  const { pathname } = useLocation();

  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const g of navGroups) {
      if (g.defaultOpen === false) initial[g.id] = true;
    }
    return initial;
  });

  const menuRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMenuOpen(false);
    setProfileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen && !profileOpen) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (menuOpen && !menuRef.current?.contains(target)) setMenuOpen(false);
      if (profileOpen && !profileRef.current?.contains(target)) setProfileOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen, profileOpen]);

  const toggleGroup = (id: string) => {
    setCollapsed((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleMenuButtonClick = () => {
    setProfileOpen(false);
    setMenuOpen((v) => !v);
    onMenuClick?.();
  };

  const initials = user.name.slice(0, 2).toUpperCase();
  const isHomeActive = pathname === "/" || pathname === "/home";

  return (
    <header className="fiori-shell">
      <div className="fiori-menu-wrap" ref={menuRef}>
        <button
          type="button"
          className="fiori-sbtn"
          aria-label="Menu"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          onClick={handleMenuButtonClick}
        >
          <ShellIcon name="menu" />
        </button>

        {menuOpen && (
          <nav className="fiori-nav-popover" aria-label="Navigasi utama">
            <Link
              to="/"
              className={`fiori-nav-home ${isHomeActive ? "is-active" : ""}`}
              onClick={() => setMenuOpen(false)}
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

            <div className="fiori-nav-scroll">
              {navGroups.map((group) => {
                const isOpen = !collapsed[group.id];
                return (
                  <div key={group.id} className="fiori-nav-group">
                    <button
                      type="button"
                      className="fiori-nav-group-btn"
                      aria-expanded={isOpen}
                      onClick={() => toggleGroup(group.id)}
                    >
                      <span>{group.label}</span>
                      <ShellIcon
                        name="chevron"
                        size={14}
                        strokeWidth={2.4}
                      />
                    </button>

                    {isOpen && (
                      <ul className="fiori-nav-list">
                        {group.items.map((item) => {
                          const active = pathname === item.to || pathname.startsWith(`${item.to}/`);
                          return (
                            <li key={item.id}>
                              <Link
                                to={item.to}
                                className={`fiori-nav-item ${active ? "is-active" : ""}`}
                                aria-current={active ? "page" : undefined}
                                onClick={() => setMenuOpen(false)}
                              >
                                {item.label}
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="fiori-nav-footer">
              <Link
                to={allSpacesItem.to}
                className={`fiori-nav-footer-item ${pathname === allSpacesItem.to ? "is-active" : ""}`}
                onClick={() => setMenuOpen(false)}
              >
                <ShellIcon name="gem" />
                <span>{allSpacesItem.label}</span>
              </Link>
            </div>
          </nav>
        )}
      </div>

      <Link to="/" className="fiori-logo" aria-label="Beranda">
        <BrandLogo />
      </Link>

      <span className="fiori-vsep" />

      <button type="button" className="fiori-home-title">
        {title}
        <ShellIcon name="chevron" size={14} strokeWidth={3} />
      </button>

      <div className="fiori-right">
        <form className="fiori-search" role="search" onSubmit={(e) => e.preventDefault()}>
          <button type="button" className="fiori-search-scope">
            All
            <ShellIcon name="chevron" size={14} strokeWidth={3} />
          </button>
          <span className="fiori-search-sep" />
          <input type="text" placeholder="Search or app launch" aria-label="Search" />
          <button type="submit" className="fiori-search-go" aria-label="Cari">
            <ShellIcon name="search" />
          </button>
        </form>

        <button type="button" className="fiori-sbtn" aria-label="Notifikasi">
          <ShellIcon name="bell" />
        </button>

        <div className="fiori-profile" ref={profileRef}>
          <button
            type="button"
            className="fiori-avatar"
            aria-label="Akun"
            aria-haspopup="menu"
            aria-expanded={profileOpen}
            onClick={() => {
              setMenuOpen(false);
              setProfileOpen((v) => !v);
            }}
          >
            {initials}
          </button>

          {profileOpen && (
            <div className="fiori-popover" role="menu">
              <div className="fiori-popover-head">
                <b>{user.name}</b>
                {user.email && <span>{user.email}</span>}
              </div>
              <Form method="post" action="/logout">
                <button type="submit" className="fiori-popover-item" role="menuitem">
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