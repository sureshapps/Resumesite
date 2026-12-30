import { MAX_ITEMS, sections, uniqueId, type Content, type Data, type Item, type Library, type Section } from "../src/lib/schema";
import { HttpError } from "./http";

interface Row {
  section: Section;
  id: string;
  version: number;
  data: string;
}

/** Every row, in the order it is shown. The table holds at most 200 rows a section, so there are no pages. */
export async function readLibrary(db: D1Database): Promise<Library> {
  const { results } = await db.prepare("SELECT section, id, version, data FROM items ORDER BY section, position, id").all<Row>();
  const library = Object.fromEntries(sections.map((section) => [section, [] as Item[]])) as Record<Section, Item[]>;
  for (const { section, id, version, data } of results) library[section].push({ id, version, data: JSON.parse(data) });
  return library as Library;
}

export async function readContent(db: D1Database): Promise<Content> {
  const library = await readLibrary(db);
  return Object.fromEntries(sections.map((section) => [section, library[section].map(({ id, data }) => ({ ...data, id }))])) as unknown as Content;
}

export async function createItem(db: D1Database, section: Section, name: string, data: Data): Promise<Item> {
  // Jobs and websites share one set of page addresses, so an id is unique across all sections.
  const { results } = await db.prepare("SELECT section, id FROM items").all<Pick<Row, "section" | "id">>();
  if (results.filter((row) => row.section === section).length >= MAX_ITEMS) throw new HttpError(409, "full", `This list already has ${MAX_ITEMS} entries. Delete one first.`);
  const id = uniqueId(name, new Set(results.map((row) => row.id)));
  await db
    .prepare("INSERT INTO items (section, id, position, data) SELECT ?1, ?2, COALESCE(MAX(position), 0) + 1, ?3 FROM items WHERE section = ?1")
    .bind(section, id, JSON.stringify(data))
    .run();
  return { id, version: 1, data };
}

export async function updateItem(db: D1Database, section: Section, id: string, version: number, data: Data): Promise<Item> {
  const { meta } = await db
    .prepare("UPDATE items SET data = ?, version = version + 1, updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now') WHERE section = ? AND id = ? AND version = ?")
    .bind(JSON.stringify(data), section, id, version)
    .run();
  if (meta.changes > 0) return { id, version: version + 1, data };
  const exists = await db.prepare("SELECT 1 FROM items WHERE section = ? AND id = ?").bind(section, id).first();
  if (!exists) throw new HttpError(404, "not_found", "This entry was deleted somewhere else.");
  throw new HttpError(409, "changed_elsewhere", "This entry was changed in another tab. Copy what you typed, close this form and open it again.");
}

/** Deleting something that is already gone is fine. The last job stays, because the home page is built around it. */
export async function deleteItem(db: D1Database, section: Section, id: string) {
  await db
    .prepare("DELETE FROM items WHERE section = ?1 AND id = ?2 AND (?1 <> 'roles' OR (SELECT COUNT(*) FROM items WHERE section = 'roles') > 1)")
    .bind(section, id)
    .run();
  if (section === "roles" && (await db.prepare("SELECT 1 FROM items WHERE section = 'roles' AND id = ?").bind(id).first())) {
    throw new HttpError(409, "last_job", "Keep at least one job. The home page is built around it.");
  }
}

export async function reorderItems(db: D1Database, section: Section, ids: string[]) {
  const { results } = await db.prepare("SELECT id FROM items WHERE section = ?").bind(section).all<{ id: string }>();
  if (ids.length !== results.length || new Set(ids).size !== ids.length || results.some(({ id }) => !ids.includes(id))) {
    throw new HttpError(409, "list_changed", "The list was changed in another tab. Load it again.");
  }
  if (ids.length > 0) await db.batch(ids.map((id, index) => db.prepare("UPDATE items SET position = ? WHERE section = ? AND id = ?").bind(index + 1, section, id)));
}
