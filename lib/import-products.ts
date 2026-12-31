import { ALL_SIZES, priceNumber } from "./catalog-utils";
import type { Category, Product } from "./types";

/** Columnas de la plantilla, en orden. El nombre de cada una también se acepta sin tildes y en minúsculas. */
export const IMPORT_COLUMNS = ["Nombre", "Color", "Color hex", "Categorías", "Precio", "Tallas", "Nuevo", "Visible"] as const;
type Column = (typeof IMPORT_COLUMNS)[number];

export interface ImportRow {
  /** Número de fila en la hoja de cálculo (la 1 es el encabezado). */
  row: number;
  name: string;
  color: string;
  categories: string[];
  price: string;
  sizes: string[];
  /** Producto listo para añadir; ausente si la fila tiene errores o ya existe. */
  product?: Omit<Product, "id">;
  errors: string[];
  warnings: string[];
  duplicate: boolean;
}

export interface ImportResult {
  rows: ImportRow[];
  /** Problemas que impiden leer el archivo entero (faltan columnas, hoja vacía). */
  fileErrors: string[];
}

export const MAX_IMPORT_ROWS = 500;

const normalize = (v: unknown) =>
  String(v ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim()
    .toLowerCase();

const text = (v: unknown) => (v === null || v === undefined ? "" : String(v).trim());

export function formatPrice(value: string): string {
  const n = priceNumber(value);
  return n === null ? "" : "₡" + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function parseBool(v: unknown, fallback: boolean): boolean | null {
  const s = normalize(v);
  if (s === "") return fallback;
  if (["si", "s", "yes", "y", "true", "1", "x", "verdadero"].includes(s)) return true;
  if (["no", "n", "false", "0", "falso"].includes(s)) return false;
  return null;
}

/** "36, 37, 38", "36-40" y "36 a 40" (o una mezcla). Devuelve las tallas válidas y las que no se entendieron. */
export function parseSizes(raw: unknown): { sizes: string[]; invalid: string[] } {
  const out = new Set<string>();
  const invalid: string[] = [];
  const parts = text(raw).replace(/\s+a\s+/gi, "-").split(/[,;\s]+/).filter(Boolean);
  for (const part of parts) {
    const range = /^(\d+)\s*-\s*(\d+)$/.exec(part);
    const nums = range ? Array.from({ length: Math.max(0, Number(range[2]) - Number(range[1]) + 1) }, (_, i) => String(Number(range[1]) + i)) : [part.replace(/[^\d]/g, "") === part ? String(Number(part)) : part];
    for (const n of nums) {
      if (ALL_SIZES.includes(n)) out.add(n);
      else invalid.push(part);
    }
  }
  return { sizes: [...out].sort((a, b) => Number(a) - Number(b)), invalid: [...new Set(invalid)] };
}

/**
 * Convierte las filas de una hoja (la primera fila es el encabezado) en productos listos para añadir al borrador.
 * No guarda nada: devuelve cada fila con sus errores y avisos para mostrarlos antes de confirmar.
 */
export function parseProductRows(sheet: unknown[][], categories: Category[], existing: Pick<Product, "name" | "color">[]): ImportResult {
  const fileErrors: string[] = [];
  if (!sheet.length) return { rows: [], fileErrors: ["El archivo está vacío."] };

  const header = sheet[0].map(normalize);
  const col = (name: Column) => header.indexOf(normalize(name));
  const idx = Object.fromEntries(IMPORT_COLUMNS.map((c) => [c, col(c)])) as Record<Column, number>;
  for (const required of ["Nombre", "Categorías"] as const) {
    if (idx[required] === -1) fileErrors.push(`Falta la columna «${required}».`);
  }
  if (fileErrors.length) return { rows: [], fileErrors };

  const body = sheet.slice(1).filter((r) => r.some((c) => text(c) !== ""));
  if (body.length === 0) return { rows: [], fileErrors: ["No hay productos en el archivo."] };
  if (body.length > MAX_IMPORT_ROWS) return { rows: [], fileErrors: [`El archivo tiene más de ${MAX_IMPORT_ROWS} filas.`] };

  const byName = new Map<string, Category>();
  for (const c of categories) {
    byName.set(normalize(c.name), c);
    byName.set(normalize(c.id), c);
  }
  const key = (name: string, color: string) => `${normalize(name)}|${normalize(color)}`;
  const seen = new Set(existing.map((p) => key(p.name, p.color)));

  const rows = sheet.slice(1).flatMap((r, i): ImportRow[] => {
    if (!r.some((c) => text(c) !== "")) return [];
    const cell = (c: Column) => (idx[c] === -1 ? undefined : r[idx[c]]);
    const errors: string[] = [];
    const warnings: string[] = [];

    const name = text(cell("Nombre")).slice(0, 80);
    const color = text(cell("Color")).slice(0, 40);
    if (!name) errors.push("Falta el nombre.");

    const wanted = text(cell("Categorías")).split(/[,;/|]/).map((s) => s.trim()).filter(Boolean);
    const found: Category[] = [];
    for (const w of wanted) {
      const c = byName.get(normalize(w));
      if (c) { if (!found.includes(c)) found.push(c); } else errors.push(`La categoría «${w}» no existe.`);
    }
    if (wanted.length === 0) errors.push("Falta la categoría.");

    const hexRaw = text(cell("Color hex"));
    const hex = /^#?[0-9a-fA-F]{6}$/.test(hexRaw) ? "#" + hexRaw.replace("#", "").toUpperCase() : "";
    if (hexRaw && !hex) warnings.push("El color hex no es válido; se usa uno por defecto.");

    const price = formatPrice(text(cell("Precio")));
    if (text(cell("Precio")) && !price) warnings.push("El precio no se entendió; queda vacío.");

    const sized = found.some((c) => c.sized);
    const parsed = parseSizes(cell("Tallas"));
    if (parsed.invalid.length) warnings.push(`Tallas ignoradas: ${parsed.invalid.join(", ")}.`);
    const sizes = sized ? parsed.sizes : [];
    if (!sized && parsed.sizes.length) warnings.push("Sus categorías no llevan tallas; se ignoran las tallas.");

    const isNew = parseBool(cell("Nuevo"), false);
    const visible = parseBool(cell("Visible"), true);
    if (isNew === null) errors.push("«Nuevo» debe ser Sí o No.");
    if (visible === null) errors.push("«Visible» debe ser Sí o No.");

    let duplicate = false;
    if (name && !errors.length) {
      const k = key(name, color);
      if (seen.has(k)) duplicate = true;
      else seen.add(k);
    }

    const ok = errors.length === 0 && !duplicate;
    return [
      {
        row: i + 2,
        name,
        color,
        categories: found.map((c) => c.name),
        price,
        sizes,
        errors,
        warnings,
        duplicate,
        ...(ok ? { product: { name, color, body: hex || "#C3A1E0", cats: found.map((c) => c.id), price, sizes, isNew: !!isNew, visible: visible !== false } } : {}),
      },
    ];
  });

  return { rows, fileErrors };
}
