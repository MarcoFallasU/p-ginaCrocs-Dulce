import type { Metadata } from "next";
import HomeView from "@/components/HomeView";
import { getStorefrontCatalog } from "@/lib/storefront";

export const metadata: Metadata = {
  title: "Dulce Crocs · Crocs en Pérez Zeledón, Costa Rica",
  description: "Crocs para grandes y chiquitos en Pérez Zeledón, con envíos a toda Costa Rica. Mirá el catálogo completo, pedí por WhatsApp y pagá por SINPE Móvil.",
};

export default async function Home() {
  return <HomeView catalog={await getStorefrontCatalog()} />;
}
