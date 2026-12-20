
import type { MenuNode } from "./menu.types";

export type { MenuNode };

export function getMenuUrl(menu: MenuNode): string {
  if (menu.menuType === "EXTERNAL") {
    return menu.externalUrl ?? "#";
  }

  return menu.routePath ?? "#";
}

export function getMenuRoots(menus: MenuNode[]): MenuNode[] {
  return [...menus].sort((a, b) => a.sortOrder - b.sortOrder);
}
