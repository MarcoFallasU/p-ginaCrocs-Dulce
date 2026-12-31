import type { MetadataRoute } from "next";
import { SITE_URL } from "@/data/store";
import { getStorefrontCatalog } from "@/lib/storefront";

/**
 * Páginas que Google debe indexar: inicio, catálogo y cada producto visible del catálogo publicado (se actualiza al publicar).
 * Quedan fuera el panel y las listas compartidas (/lista lleva noindex).
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { products } = await getStorefrontCatalog();
  return [
    { url: `${SITE_URL}/` },
    { url: `${SITE_URL}/catalogo` },
    ...products.map((p) => ({ url: `${SITE_URL}/producto/${encodeURIComponent(p.id)}` })),
  ];
}
