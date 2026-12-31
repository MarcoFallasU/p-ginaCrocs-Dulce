import type { MetadataRoute } from "next";
import { SITE_URL } from "@/data/store";

/** Páginas que Google debe indexar. Quedan fuera el panel y las listas compartidas (/lista lleva noindex). */
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: `${SITE_URL}/` }, { url: `${SITE_URL}/catalogo` }];
}
