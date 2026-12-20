
import { db } from "../../src/prisma/db";
import type { MenuNode } from "~/components/shell/menu.types";

type MenuUser = {
  permissions: string[];
};

type MenuRecord = {
  id: string;
  parentId: string | null;
  menuCode: string;
  menuName: string;
  menuType: "GROUP" | "PAGE" | "EXTERNAL";
  routePath: string | null;
  externalUrl: string | null;
  icon: string | null;
  sortOrder: number;
  permissionMode: "ANY" | "ALL";
  isVisible: boolean;
  isActive: boolean;
  openInNewTab: boolean;
};

export async function getAccessibleMenus(
  user: MenuUser,
): Promise<MenuNode[]> {
  const [menus, menuPermissions, permissions] = await Promise.all([
    db.orm.public.Menu.all(),
    db.orm.public.MenuPermission.all(),
    db.orm.public.Permission.all(),
  ]);

  const activeMenus = menus.filter(
    (menu) => menu.isActive && menu.isVisible,
  ) as MenuRecord[];

  const userPermissions = new Set(user.permissions);

  // Map permission ID ke permission code.
  const permissionCodeById = new Map(
    permissions.map((permission) => [
      permission.id,
      permission.permissionCode,
    ]),
  );

  // Map menu ID ke daftar permission code.
  const menuPermissionMap = new Map<string, string[]>();

  for (const item of menuPermissions) {
    const permissionCode = permissionCodeById.get(item.permissionId);

    if (!permissionCode) continue;

    const current = menuPermissionMap.get(item.menuId) ?? [];
    current.push(permissionCode);

    menuPermissionMap.set(item.menuId, current);
  }

  const menuById = new Map(
    activeMenus.map((menu) => [menu.id, menu]),
  );

  // Mengambil permission yang dibutuhkan sebuah menu.
  function canAccessOwnMenu(menu: MenuRecord): boolean {
    const requiredPermissions =
      menuPermissionMap.get(menu.id) ?? [];

    // Menu tanpa permission dapat diakses oleh user yang sudah login.
    if (requiredPermissions.length === 0) {
      return true;
    }

    if (menu.permissionMode === "ALL") {
      return requiredPermissions.every((permission) =>
        userPermissions.has(permission),
      );
    }

    return requiredPermissions.some((permission) =>
      userPermissions.has(permission),
    );
  }

  // Mengelompokkan menu berdasarkan parentId.
  const childrenMap = new Map<string | null, MenuRecord[]>();

  for (const menu of activeMenus) {
    const parentId = menu.parentId;
    const current = childrenMap.get(parentId) ?? [];

    current.push(menu);
    childrenMap.set(parentId, current);
  }

  // Urutkan menu berdasarkan sortOrder.
  for (const children of childrenMap.values()) {
    children.sort((a, b) => a.sortOrder - b.sortOrder);
  }

  // Susun hierarki sekaligus filter akses.
  function buildTree(parentId: string | null): MenuNode[] {
    const children = childrenMap.get(parentId) ?? [];
    const result: MenuNode[] = [];

    for (const menu of children) {
      const accessibleChildren = buildTree(menu.id);
      const hasOwnPermission = canAccessOwnMenu(menu);

      if (menu.menuType === "GROUP") {
        // GROUP ditampilkan jika permission sendiri terpenuhi
        // dan minimal memiliki satu child yang dapat diakses.
        if (!hasOwnPermission || accessibleChildren.length === 0) {
          continue;
        }
      } else {
        // PAGE dan EXTERNAL harus memenuhi permission sendiri.
        if (!hasOwnPermission) {
          continue;
        }
      }

      result.push({
        id: menu.id,
        menuCode: menu.menuCode,
        menuName: menu.menuName,
        menuType: menu.menuType,
        routePath: menu.routePath,
        externalUrl: menu.externalUrl,
        icon: menu.icon,
        sortOrder: menu.sortOrder,
        openInNewTab: menu.openInNewTab,
        children: accessibleChildren,
      });
    }

    return result;
  }

  // Menu tanpa parent merupakan menu utama.
  return buildTree(null);
}
