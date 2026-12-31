import Button from "@/components/Button";

/** Página que se muestra en la tienda cuando una dirección o un producto no existe. */
export default function NotFound() {
  return (
    <main style={{ maxWidth: 720, margin: "0 auto", padding: "96px 24px", display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 24 }}>
      <h1 className="display" style={{ margin: 0, fontSize: "clamp(44px,6vw,72px)", lineHeight: 1 }}>No encontré esa página</h1>
      <Button href="/catalogo">Ver el catálogo</Button>
    </main>
  );
}
