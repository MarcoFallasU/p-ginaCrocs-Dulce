/* ===== Datos fijos de la tienda: editá aquí =====
 * Los productos, categorías y destacados ya no viven acá: se administran desde /admin
 * (versión publicada en data/db/catalog.json). */

// Dirección pública de la tienda, sin barra final. La usan sitemap.xml y robots.txt
export const SITE_URL = "https://www.dulcescrocs.mfuapp.dev";

/** Vista previa al compartir un enlace que no tiene imagen propia. Las listas (/lista) y los productos con foto usan la suya. */
export const SHARE_IMAGE = { url: `${SITE_URL}/img/vista-previa.jpg`, width: 1200, height: 630, alt: "Dulce Crocs: Pérez Zeledón, envíos a toda Costa Rica" };

// Número de WhatsApp con código de país, solo números. Ejemplo: 50688887777
export const WHATSAPP = "50685060808";

export const PRICE_PLACEHOLDER = "₡XX.XXX";

/** Foto del hero del inicio. */
export const HERO_PHOTO = { src: "/img/morado.webp", width: 1639, height: 960 };

export function tintOf(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(255 - (255 - v) * 0.38));
  return "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase();
}

export function modelsWord(n: number): string {
  return n === 1 ? " modelo" : " modelos";
}

export function whatsappDigits(): string {
  return WHATSAPP.replace(/\D/g, "");
}

/** Banners del inicio (los edita el dev). Un banner solo sale si su categoría tiene productos visibles. */
export const BANNERS = [
  { cat: "plataforma", bg: "#E3C9F2", title: "¡Ya llegaron las de plataforma!", subColor: "#45275C", label: "Ver las de plataforma", rotate: 0 },
  { cat: "ninos", bg: "#FDEBA0", title: "Para los chiquitos", subColor: "#3B3A16", label: "Ver las de niños", rotate: 0 },
];
