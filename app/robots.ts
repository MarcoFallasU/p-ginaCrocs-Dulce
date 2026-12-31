import type { MetadataRoute } from "next";
import { SITE_URL } from "@/data/store";

/** /lista no se bloquea a propósito: Google tiene que poder leerla para ver su noindex, y WhatsApp para la vista previa. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
