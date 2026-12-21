import { db } from "../../../../src/prisma/db";
import type { ItemCategoryFieldErrors, ItemCategoryOptions } from "./types/item-category.types";

const p = db.orm.public;

export async function loadItemCategoryOptions(currentId?: string): Promise<ItemCategoryOptions> {
  const categories = await p.ItemCategory.where({}).all();
  const excluded = new Set<string>();
  if (currentId) {
    const childrenByParent = new Map<string, string[]>();
    for (const row of categories) {
      if (row.parentId) childrenByParent.set(row.parentId, [...(childrenByParent.get(row.parentId) ?? []), row.id]);
    }
    const stack = [currentId];
    while (stack.length) {
      const id = stack.pop()!;
      if (excluded.has(id)) continue;
      excluded.add(id);
      stack.push(...(childrenByParent.get(id) ?? []));
    }
  }
  return {
    categories: categories
      .filter((row) => !excluded.has(row.id))
      .map((row) => ({ id: row.id, categoryCode: row.categoryCode, categoryName: row.categoryName, parentId: row.parentId ?? null, isActive: row.isActive })),
  };
}

export async function validateItemCategoryRelations(parentId: string | null, currentId?: string): Promise<ItemCategoryFieldErrors> {
  const errors: ItemCategoryFieldErrors = {};
  if (!parentId) return errors;
  if (parentId === currentId) {
    errors.parentId = ["A category cannot be its own parent."];
    return errors;
  }
  const categories = await p.ItemCategory.where({}).all();
  const parent = categories.find((row) => row.id === parentId);
  if (!parent) {
    errors.parentId = ["Selected parent category was not found."];
    return errors;
  }
  if (currentId) {
    const childrenByParent = new Map<string, string[]>();
    for (const row of categories) {
      if (row.parentId) childrenByParent.set(row.parentId, [...(childrenByParent.get(row.parentId) ?? []), row.id]);
    }
    const stack = [...(childrenByParent.get(currentId) ?? [])];
    const descendants = new Set<string>();
    while (stack.length) {
      const id = stack.pop()!;
      if (descendants.has(id)) continue;
      descendants.add(id);
      stack.push(...(childrenByParent.get(id) ?? []));
    }
    if (descendants.has(parentId)) errors.parentId = ["A category cannot be moved under one of its own descendants."];
  }
  return errors;
}
