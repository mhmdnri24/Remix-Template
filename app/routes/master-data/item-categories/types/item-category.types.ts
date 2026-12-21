export type ItemCategoryRow = {
  id: string;
  categoryCode: string;
  categoryName: string;
  parentId: string | null;
  parentLabel: string | null;
  description: string | null;
  isActive: boolean;
};

export type ItemCategoryOption = {
  id: string;
  categoryCode: string;
  categoryName: string;
  parentId: string | null;
  isActive: boolean;
};

export type ItemCategoryOptions = { categories: ItemCategoryOption[] };

export type ItemCategoryFormDefaults = {
  categoryCode: string;
  categoryName: string;
  parentId: string | null;
  description: string | null;
  isActive: boolean;
};

export type ItemCategoryFieldErrors = Partial<Record<"categoryCode" | "categoryName" | "parentId" | "description" | "isActive", string[]>>;
export type ItemCategoryActionData = { success: boolean; message: string; fieldErrors?: ItemCategoryFieldErrors };
