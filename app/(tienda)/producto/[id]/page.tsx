import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import ProductDetail from "@/components/ProductDetail";
import { SHARE_IMAGE } from "@/data/store";
import { getStorefrontCatalog } from "@/lib/storefront";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const p = (await getStorefrontCatalog()).products.find((x) => x.id === id);
  if (!p) return { title: "Producto no encontrado · Dulce Crocs" };
  // Color, precio y tallas pueden faltar: solo se mencionan los que el producto tiene
  const name = [p.name, p.color].filter(Boolean).join(" ");
  const title = `${name} en Pérez Zeledón · Dulce Crocs`;
  const description = [
    `${name} en Pérez Zeledón${p.price ? ` por ${p.price}` : ""}.`,
    !p.noSize && p.sizes.length ? `Tallas disponibles: ${p.sizes.join(", ")}.` : "",
    "Envíos a toda Costa Rica. Pedí por WhatsApp.",
  ].filter(Boolean).join(" ");
  return {
    title,
    description,
    openGraph: { title, description, images: [p.photo ? { url: p.photo.src, width: p.photo.width, height: p.photo.height } : SHARE_IMAGE] },
  };
}

// Los metadatos dependen del producto pedido en la URL, así que la página declara que es dinámica a propósito
async function Connection() {
  await connection();
  return null;
}

async function Content({ params }: Props) {
  const { id } = await params;
  const exists = (await getStorefrontCatalog()).products.some((x) => x.id === id);
  if (!exists) notFound();
  return <ProductDetail id={id} />;
}

export default function ProductoPage({ params }: Props) {
  return (
    <main>
      <Suspense>
        <Content params={params} />
      </Suspense>
      <Suspense>
        <Connection />
      </Suspense>
    </main>
  );
}
