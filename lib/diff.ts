import type { Catalog } from "./types";

/**
 * JSON con las claves ordenadas. Comparar con JSON.stringify directo falla porque Postgres (JSONB) no conserva el
 * orden de las claves: el publicado leído de la base y el borrador recién guardado salían "distintos" aunque fueran iguales.
 */
function canonical(value: unknown): string {
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  if (value && typeof value === "object") {
    const o = value as Record<string, unknown>;
    return "{" + Object.keys(o).filter((k) => o[k] !== undefined).sort().map((k) => JSON.stringify(k) + ":" + canonical(o[k])).join(",") + "}";
  }
  return JSON.stringify(value) ?? "null";
}

export interface Changes {
  count: number;
  /** Productos nuevos o modificados respecto a lo publicado. */
  productIds: Set<string>;
}

/** Compara borrador y publicado. Cuenta cada producto o categoría nueva, cambiada o eliminada, más el orden de destacados. */
export function diffCatalogs(draft: Catalog, published: Catalog): Changes {
  const productIds = new Set<string>();
  let count = 0;
  const pub = new Map(published.products.map((p) => [p.id, canonical(p)]));
  for (const p of draft.products) {
    if (pub.get(p.id) !== canonical(p)) { productIds.add(p.id); count++; }
  }
  const draftIds = new Set(draft.products.map((p) => p.id));
  count += published.products.filter((p) => !draftIds.has(p.id)).length;

  const pubCats = new Map(published.categories.map((c) => [c.id, canonical(c)]));
  for (const c of draft.categories) if (pubCats.get(c.id) !== canonical(c)) count++;
  const draftCatIds = new Set(draft.categories.map((c) => c.id));
  count += published.categories.filter((c) => !draftCatIds.has(c.id)).length;

  if (canonical(draft.featured) !== canonical(published.featured)) count++;
  return { count, productIds };
}
