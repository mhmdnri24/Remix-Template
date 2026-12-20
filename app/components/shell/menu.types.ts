
export type MenuNode = {
  id: string;
  menuCode: string;
  menuName: string;
  menuType: "GROUP" | "PAGE" | "EXTERNAL";
  routePath: string | null;
  externalUrl?: string | null;
  icon: string | null;
  sortOrder: number;
  openInNewTab?: boolean;
  children: MenuNode[];
};
