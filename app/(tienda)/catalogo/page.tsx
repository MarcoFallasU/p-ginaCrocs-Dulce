import type { Metadata } from "next";
import { Suspense } from "react";
import CatalogFilters from "@/components/CatalogFilters";

export const metadata: Metadata = {
  title: "Catálogo completo de Crocs en Pérez Zeledón · Dulce Crocs",
  description: "Catálogo completo de Crocs para grandes y chiquitos, por categoría y talla. Conseguilos en Pérez Zeledón o con envíos a toda Costa Rica.",
};

export default function CatalogoPage() {
  return (
    <main>
      <Suspense>
        <CatalogFilters />
      </Suspense>
    </main>
  );
}
