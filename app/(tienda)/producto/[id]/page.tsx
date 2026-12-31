import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import ProductDetail from "@/components/ProductDetail";
import { PRICE_PLACEHOLDER } from "@/data/store";
import { getStorefrontCatalog } from "@/lib/storefront";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const p = (await getStorefrontCatalog()).products.find((x) => x.id === id);
  if (!p) return { title: "Producto no encontrado · Dulce Crocs" };
  const title = `${p.name} ${p.color} · Dulce Crocs`;
  const description = `${p.catName} · ${p.price || PRICE_PLACEHOLDER}`;
  return {
    title,
    description,
    openGraph: { title, description, ...(p.photo ? { images: [{ url: p.photo.src, width: p.photo.width, height: p.photo.height }] } : {}) },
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
