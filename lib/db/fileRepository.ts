import { promises as fs } from "fs";
import path from "path";
import type { Catalog, StatEvent } from "../types";
import type { Repository } from "./repository";

// Solo para desarrollo y pruebas: Vercel no tiene disco persistente, ahí hay que usar otra implementación.
const DIR = path.join(process.cwd(), "data", "db");
const PUBLISHED = path.join(DIR, "catalog.json");
const DRAFT = path.join(DIR, "draft.json");
const EVENTS = path.join(DIR, "events.json");
const MAX_EVENTS = 50000;
let eventsQueue: Promise<void> = Promise.resolve();

async function readJson<T>(file: string): Promise<T | null> {
  try {
    return JSON.parse(await fs.readFile(file, "utf8")) as T;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw e;
  }
}

async function writeJson(file: string, data: unknown) {
  await fs.mkdir(DIR, { recursive: true });
  // Nombre único: dos escrituras a la vez no deben pisar el mismo archivo temporal
  const tmp = `${file}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2)}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(data, null, 2) + "\n");
  await fs.rename(tmp, file);
}

export const fileRepository: Repository = {
  async getPublished() {
    const c = await readJson<Catalog>(PUBLISHED);
    return c ?? { categories: [], products: [], featured: [] };
  },
  getDraft: () => readJson<Catalog>(DRAFT),
  saveDraft: (catalog) => writeJson(DRAFT, catalog),
  async discardDraft() {
    await fs.rm(DRAFT, { force: true });
  },
  async publish() {
    const draft = await readJson<Catalog>(DRAFT);
    if (!draft) return;
    await writeJson(PUBLISHED, draft);
    await fs.rm(DRAFT, { force: true });
  },
  addEvents(events) {
    // Se encolan: el navegador manda varios eventos a la vez y leer-modificar-escribir en paralelo perdía o corrompía datos
    const run = eventsQueue.then(async () => {
      const current = (await readJson<StatEvent[]>(EVENTS)) ?? [];
      await writeJson(EVENTS, current.concat(events).slice(-MAX_EVENTS));
    });
    eventsQueue = run.catch(() => {});
    return run;
  },
  async listEvents(sinceMs) {
    const all = (await readJson<StatEvent[]>(EVENTS)) ?? [];
    return all.filter((e) => e.t >= sinceMs);
  },
};
