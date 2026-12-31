"use client";

import Link from "next/link";
import { useEffect } from "react";
import { PRICE_PLACEHOLDER, tintOf } from "@/data/store";
import { useCatalog } from "@/context/CatalogContext";
import { useList } from "@/context/ListContext";
import { sizeScale } from "@/lib/catalog-utils";
import { trackOnce } from "@/lib/track";
import Button from "./Button";
import { CheckIcon, PlusIcon } from "./Icons";
import ProductGrid from "./ProductGrid";
import ShoeImage from "./ShoeImage";
import { ShoePlaceholder } from "./ShoeTile";

const CRUMB: React.CSSProperties = { color: "#604872", fontSize: 14, fontWeight: 600, textDecoration: "none" };

/** Página de un producto: foto grande, datos, tallas (las no disponibles tachadas) y botón para añadirlo a la lista. */
export default function ProductDetail({ id }: { id: string }) {
  const { catalog, byId } = useCatalog();
  const { inList, chosenSize, selectSize, add, remove, openDrawer, justAdded } = useList();
  const p = byId[id];

  useEffect(() => {
    if (p) trackOnce("p:" + p.id, { type: "vista_producto", productId: p.id });
  }, [p]);

  if (!p) return null;
  const chosen = chosenSize(p);
  const listed = inList(p.id);
  const scale = p.noSize ? [] : sizeScale(catalog, p);
  const cat = catalog.categories.find((c) => p.cats.includes(c.id));
  const related = catalog.products.filter((x) => x.id !== p.id && x.cats.some((c) => p.cats.includes(c))).slice(0, 3);

  return (
    <div style={{ maxWidth: 1280, margin: "0 auto", padding: "16px 24px 96px", display: "flex", flexDirection: "column", gap: 40 }}>
      <nav aria-label="Ruta" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, minHeight: 44 }}>
        <Link href="/" style={CRUMB} className="hq-link">Inicio</Link>
        <span aria-hidden="true" style={CRUMB}>/</span>
        <Link href="/catalogo" style={CRUMB} className="hq-link">Catálogo</Link>
        {cat && (
          <>
            <span aria-hidden="true" style={CRUMB}>/</span>
            <Link href={`/catalogo?cat=${cat.id}`} style={CRUMB} className="hq-link">{cat.name}</Link>
          </>
        )}
      </nav>

      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", gap: "32px 56px" }}>
        <div style={{ flex: "1 1 460px", minWidth: 0, position: "relative", aspectRatio: "5 / 4", borderRadius: 16, overflow: "hidden", background: tintOf(p.body), display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ width: "82%" }}>
            {p.photo ? (
              <ShoeImage photo={p.photo} alt={`${p.name} ${p.color}`} priority sizes="(max-width: 900px) 100vw, 640px" shadow="drop-shadow(0 24px 22px rgba(52,24,74,.2))" />
            ) : (
              <ShoePlaceholder color={p.body} />
            )}
          </div>
          {p.isNew && (
            <span style={{ position: "absolute", left: 16, top: 16, background: "#34184A", color: "#D6B1EC", fontSize: 12, fontWeight: 800, letterSpacing: ".08em", textTransform: "uppercase", padding: "7px 12px", borderRadius: 4 }}>Nuevo</span>
          )}
        </div>

        <section aria-label="Datos del producto" style={{ flex: "1 1 340px", minWidth: 0, display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <h1 className="display" style={{ margin: 0, fontSize: "clamp(36px,4.4vw,60px)", lineHeight: 1.02, overflowWrap: "anywhere" }}>{p.name}</h1>
            <span style={{ fontSize: 16, fontWeight: 600, color: "#604872" }}>{p.catName}</span>
          </div>

          <span style={{ fontSize: 28, fontWeight: 800, fontVariantNumeric: "tabular-nums" }}>{p.price || PRICE_PLACEHOLDER}</span>

          <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 16, fontWeight: 700 }}>
            <svg width="22" height="22" viewBox="0 0 14 14" aria-hidden="true" style={{ flex: "none" }}>
              <circle cx="7" cy="7" r="6" fill={p.body} stroke="#34184A" strokeOpacity=".4" strokeWidth="1.5" />
            </svg>
            {p.color}
          </div>

          {scale.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 900 }}>Elige una talla</h2>
              <div role="group" aria-label={`Tallas de ${p.name} ${p.color}`} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(76px,1fr))", gap: 8 }}>
                {scale.map((z) => {
                  const available = p.sizes.includes(z);
                  const on = z === chosen;
                  return (
                    <button
                      key={z}
                      type="button"
                      disabled={!available}
                      aria-pressed={on}
                      aria-label={available ? `Talla ${z}` : `Talla ${z}, no disponible`}
                      onClick={() => selectSize(p.id, on ? "" : z)}
                      className={available ? "hq-press" : undefined}
                      style={{
                        minHeight: 48, borderRadius: 6, border: `1.5px solid ${on ? "#34184A" : available ? "transparent" : "#E7D2F4"}`,
                        backgroundColor: on ? "#34184A" : available ? "#F9F4FC" : "#FFFFFF", color: on ? "#FFFFFF" : available ? "#34184A" : "#B9A6C6",
                        font: "inherit", fontSize: 15, fontWeight: 800, fontVariantNumeric: "tabular-nums",
                        cursor: available ? "pointer" : "not-allowed",
                        // La línea diagonal marca la talla agotada
                        backgroundImage: available ? undefined : "linear-gradient(to top right, transparent calc(50% - 1px), #C9B6D6 calc(50% - 1px), #C9B6D6 calc(50% + 1px), transparent calc(50% + 1px))",
                      }}
                    >
                      {z}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div style={{ display: "flex", flexDirection: "column", gap: 10, paddingTop: 4 }}>
            {listed ? (
              <Button onClick={() => remove(p.id)} className={justAdded === p.id ? "hq-added" : undefined} style={{ minHeight: 56, color: "#D6B1EC", fontSize: 15 }} aria-label={`En tu lista. Pulsa para quitar ${p.name} ${p.color}`}>
                <CheckIcon />En tu lista
              </Button>
            ) : (
              <Button onClick={() => add(p)} style={{ minHeight: 56, fontSize: 15 }}>
                <PlusIcon />Lo quiero
              </Button>
            )}
            <Button variant="outline" onClick={openDrawer} style={{ minHeight: 52, fontSize: 14 }}>Ver mi lista</Button>
          </div>
        </section>
      </div>

      {related.length > 0 && (
        <section aria-label="Más modelos" style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <h2 className="display" style={{ margin: 0, fontSize: "clamp(30px,3.2vw,44px)", lineHeight: 1 }}>Más de {cat?.name ?? "la tienda"}</h2>
          <ProductGrid products={related} minCard={280} gap={20} />
        </section>
      )}
    </div>
  );
}
