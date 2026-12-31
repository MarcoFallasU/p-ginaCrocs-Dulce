import type { Catalog, Category, Product, StoreCatalog, StoreProduct } from "./types";

/**
 * Catálogos guardados antes de las categorías múltiples traen `cat` (una sola) en cada producto:
 * se convierten a `cats` al leerlos, para no tener que migrar la base de datos a mano.
 */
export function normalizeCatalog(c: Catalog): Catalog {
  return {
    ...c,
    products: c.products.map((p) => {
      const legacy = p as Product & { cat?: string };
      if (Array.isArray(p.cats)) return p;
      const { cat, ...rest } = legacy;
      return { ...rest, cats: cat ? [cat] : [] };
    }),
  };
}

/** Convierte el catálogo del admin en el de la tienda: solo visibles, con categoría resuelta. */
export function toStorefront(c: Catalog): StoreCatalog {
  const cats = new Map(c.categories.map((x) => [x.id, x]));
  const products = c.products
    .map((p) => ({ p, own: p.cats.flatMap((id) => (cats.has(id) ? [cats.get(id)!] : [])) }))
    .filter(({ p, own }) => p.visible && own.length > 0)
    .map(({ p, own }) => ({ ...p, sizes: [...p.sizes].sort((x, y) => Number(x) - Number(y)), catName: own.map((c) => c.name).join(", "), noSize: !own.some((c) => c.sized) }));
  const ids = new Set(products.map((p) => p.id));
  return { categories: c.categories, products, featured: c.featured.filter((id) => ids.has(id)) };
}

/** Categorías con al menos un producto visible (la tienda no muestra categorías vacías). */
export function shownCategories(c: StoreCatalog): Category[] {
  return c.categories.filter((cat) => c.products.some((p) => p.cats.includes(cat.id)));
}

/** Tallas que se pueden marcar al crear o editar un producto. */
export const ALL_SIZES = Array.from({ length: 32 }, (_, i) => String(17 + i)); // 17 a 48

function sortedSizes(products: Pick<Product, "sizes">[]): string[] {
  const zs = new Set<string>();
  products.forEach((p) => p.sizes.forEach((z) => zs.add(z)));
  return [...zs].sort((a, b) => Number(a) - Number(b));
}

/**
 * Escala completa de tallas de un producto: todas las tallas enteras desde la menor hasta la mayor que se manejan en sus
 * categorías. Así la página del producto muestra también las que no tiene (tachadas), como una tienda de calzado.
 */
export function sizeScale(c: StoreCatalog, p: StoreProduct): string[] {
  const nums = c.products
    .filter((x) => x.id === p.id || x.cats.some((id) => p.cats.includes(id)))
    .flatMap((x) => x.sizes)
    .map(Number)
    .filter(Number.isFinite);
  if (nums.length === 0) return [];
  const min = Math.min(...nums);
  const max = Math.max(...nums);
  return Array.from({ length: max - min + 1 }, (_, i) => String(min + i));
}

export function allSizes(c: StoreCatalog): string[] {
  return sortedSizes(c.products);
}

export function sizesLabel(c: StoreCatalog, catId: string): string {
  const zs = sortedSizes(c.products.filter((p) => p.cats.includes(catId)));
  if (!zs.length) return "";
  return zs.length === 1 ? "Talla " + zs[0] : "Tallas " + zs.slice(0, -1).join(", ") + " y " + zs[zs.length - 1];
}

export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Rango de precio para estadísticas. Precios en colones, p. ej. "₡25.000". */
export function priceNumber(price: string): number | null {
  const digits = price.replace(/\D/g, "");
  return digits ? Number(digits) : null;
}

export function priceRange(price: string): string {
  const n = priceNumber(price);
  if (n === null) return "Sin precio";
  if (n < 15000) return "Menos de ₡15.000";
  if (n <= 25000) return "₡15.000 a ₡25.000";
  return "Más de ₡25.000";
}

export const PRICE_RANGES = ["Menos de ₡15.000", "₡15.000 a ₡25.000", "Más de ₡25.000", "Sin precio"];
