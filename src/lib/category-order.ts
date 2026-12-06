import type { Category } from "@/data/site";

export const CATEGORY_ORDER_KEY = "sai.category-order";

export function parseCategoryOrder(value: string | null, fallback: readonly Category[]): Category[] {
  try {
    const parsed: unknown = JSON.parse(value || "null");
    if (Array.isArray(parsed) && parsed.length === fallback.length
      && new Set(parsed).size === fallback.length
      && parsed.every((id) => fallback.includes(id))) return parsed;
  } catch {}
  return [...fallback];
}

export function moveCategory(order: readonly Category[], id: Category, index: number): Category[] {
  if (!order.includes(id)) return [...order];
  const next = order.filter((item) => item !== id);
  next.splice(Math.max(0, Math.min(next.length, index)), 0, id);
  return next;
}
