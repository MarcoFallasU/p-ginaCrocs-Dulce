"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import Button from "@/components/Button";
import { IMPORT_COLUMNS, parseProductRows, type ImportResult } from "@/lib/import-products";
import { useAdmin } from "./AdminProvider";
import { BackLink, FORM_TITLE } from "./fields";

const MAX_BYTES = 2 * 1024 * 1024;
const TH: React.CSSProperties = { textAlign: "left", padding: "10px 12px", fontSize: 12, fontWeight: 800, letterSpacing: ".08em", textTransform: "uppercase", color: "#604872", borderBottom: "3px solid #34184A", whiteSpace: "nowrap" };
const TD: React.CSSProperties = { padding: "12px", fontSize: 15, borderBottom: "2px solid #F3E8F9", verticalAlign: "top" };

/** Importa productos desde un .xlsx: se leen en el navegador, se revisan fila por fila y recién entonces se añaden al borrador. */
export default function ProductImport() {
  const { draft, update } = useAdmin();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [fileName, setFileName] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  async function downloadTemplate() {
    const { default: writeExcelFile } = await import("write-excel-file/browser");
    // Ejemplos con categorías que existen: una con tallas y otra sin ellas
    const withSizes = draft.categories.find((c) => c.sized) ?? draft.categories[0];
    const noSizes = draft.categories.find((c) => !c.sized) ?? draft.categories[0];
    const header = IMPORT_COLUMNS.map((c) => ({ value: c, fontWeight: "bold" as const }));
    await writeExcelFile([
      {
        sheet: "Productos",
        data: [
          header,
          ["Ejemplo con tallas", "Azul", "#0472FB", withSizes?.name ?? "Clásicos", 25000, "36, 38, 40", "Sí", "Sí"],
          ["Ejemplo sin tallas", "Rosado", "#EE99BF", noSizes?.name ?? "Bolsos", 18000, null, "No", "Sí"],
        ],
        columns: [{ width: 24 }, { width: 14 }, { width: 12 }, { width: 28 }, { width: 12 }, { width: 18 }, { width: 10 }, { width: 10 }],
        stickyRowsCount: 1,
      },
      {
        sheet: "Categorías",
        data: [[{ value: "Categoría", fontWeight: "bold" as const }, { value: "Lleva tallas", fontWeight: "bold" as const }], ...draft.categories.map((c) => [c.name, c.sized ? "Sí" : "No"])],
        columns: [{ width: 28 }, { width: 14 }],
      },
    ]).toFile("plantilla-productos.xlsx");
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    setProblem("");
    setResult(null);
    setFileName(file.name);
    if (!/\.xlsx$/i.test(file.name)) return setProblem("El archivo debe ser .xlsx (Excel).");
    if (file.size > MAX_BYTES) return setProblem("El archivo pesa más de 2 MB.");
    setBusy(true);
    try {
      const { readSheet } = await import("read-excel-file/browser");
      const sheet = (await readSheet(file)) as unknown[][];
      setResult(parseProductRows(sheet, draft.categories, draft.products));
    } catch {
      setProblem("No se pudo leer el archivo. Revisa que sea un .xlsx válido.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  const ready = result?.rows.filter((r) => r.product) ?? [];
  const skipped = (result?.rows.length ?? 0) - ready.length;

  async function add() {
    if (!ready.length) return;
    setBusy(true);
    const ok = await update((c) => ({
      ...c,
      products: [...c.products, ...ready.map((r) => ({ ...r.product!, id: crypto.randomUUID().slice(0, 8) }))],
    }));
    setBusy(false);
    if (ok) router.push("/admin");
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 32, paddingTop: 8 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <BackLink href="/admin">Todos los productos</BackLink>
        <h2 style={FORM_TITLE}>Importar desde Excel</h2>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <Button variant="outline" onClick={() => void downloadTemplate()} style={{ minHeight: 52 }}>Descargar plantilla</Button>
        <input ref={input} type="file" accept=".xlsx" hidden onChange={(e) => void onFile(e.target.files?.[0])} />
        <Button onClick={() => input.current?.click()} disabled={busy} style={{ minHeight: 52 }}>{busy ? "Leyendo…" : "Subir archivo"}</Button>
        {fileName && <span style={{ fontSize: 15, color: "#604872" }}>{fileName}</span>}
      </div>

      {problem && <p role="alert" style={{ margin: 0, fontWeight: 800, color: "#8A43B5" }}>{problem}</p>}
      {result?.fileErrors.map((e) => (
        <p key={e} role="alert" style={{ margin: 0, fontWeight: 800, color: "#8A43B5" }}>{e}</p>
      ))}

      {result && result.rows.length > 0 && (
        <>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 720 }}>
              <thead>
                <tr>
                  <th style={TH}>Fila</th>
                  <th style={TH}>Producto</th>
                  <th style={TH}>Categorías</th>
                  <th style={TH}>Precio</th>
                  <th style={TH}>Tallas</th>
                  <th style={TH}>Estado</th>
                </tr>
              </thead>
              <tbody>
                {result.rows.map((r) => (
                  <tr key={r.row} style={{ background: r.errors.length ? "#FDF1F8" : undefined }}>
                    <td style={{ ...TD, fontVariantNumeric: "tabular-nums" }}>{r.row}</td>
                    <td style={{ ...TD, fontWeight: 800 }}>{r.name || "—"}{r.color ? ` ${r.color}` : ""}</td>
                    <td style={TD}>{r.categories.join(", ") || "—"}</td>
                    <td style={{ ...TD, fontVariantNumeric: "tabular-nums" }}>{r.price || "—"}</td>
                    <td style={{ ...TD, fontVariantNumeric: "tabular-nums" }}>{r.sizes.join(", ") || "—"}</td>
                    <td style={TD}>
                      {r.errors.length > 0 ? (
                        <span style={{ fontWeight: 800, color: "#8A43B5" }}>{r.errors.join(" ")}</span>
                      ) : r.duplicate ? (
                        <span style={{ fontWeight: 700, color: "#604872" }}>Ya existe</span>
                      ) : (
                        <span style={{ fontWeight: 800 }}>Listo{r.warnings.length ? ` · ${r.warnings.join(" ")}` : ""}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "12px 20px", flexWrap: "wrap", paddingTop: 24, borderTop: "2px solid #F3E8F9" }}>
            <Button onClick={() => void add()} disabled={busy || ready.length === 0} style={{ height: 56, padding: "0 24px", opacity: ready.length === 0 ? 0.5 : 1 }}>
              {ready.length === 1 ? "Añadir 1 producto" : `Añadir ${ready.length} productos`}
            </Button>
            <Button href="/admin" variant="outline" style={{ height: 52, minHeight: 52, padding: "0 20px", fontSize: 14 }}>Cancelar</Button>
            {skipped > 0 && <span style={{ fontSize: 15, color: "#604872" }}>{skipped === 1 ? "1 fila no se añade" : `${skipped} filas no se añaden`}</span>}
          </div>
        </>
      )}
    </div>
  );
}
