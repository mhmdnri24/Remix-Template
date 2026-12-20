import { Fragment } from "react";
import { NavLink } from "react-router";
import { NAV_TABS } from "./nav"; 

export function TabBar() {
  return (
    <nav className="fiori-tabbar" aria-label="Navigasi utama">
      {NAV_TABS.map((tab) => (
        <Fragment key={tab.to}>
          <NavLink
            to={tab.to}
            end={tab.end}
            className={({ isActive }) => `fiori-tab${isActive ? " is-active" : ""}`}
          >
            {tab.label}
          
          </NavLink>
          {tab.separatorAfter && <span className="fiori-tab-sep" />}
        </Fragment>
      ))}
    </nav>
  );
}