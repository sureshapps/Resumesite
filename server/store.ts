import first from "../src/data/content.json" with { type: "json" };
import { MAX_ITEMS, sections, uniqueId, type Content, type Data, type Item, type Library, type Section } from "../src/lib/schema.ts";
import { HttpError } from "./http.ts";

/** Everything that is saved: the lists in the order they are shown, and who is signed in. */
export interface Saved {
  library: Library;
  sessions: { hash: string; expires: number }[];
}

/** One saved document. `tag` names the copy that was read, so a write can be refused when someone else wrote first. */
export interface Storage {
  read(): Promise<{ text: string; tag: string } | null>;
  /** With no tag, only saves when nothing was saved before. Answers false when another write came first. */
  write(text: string, tag: string | null): Promise<boolean>;
}

type Lists = Record<Section, Item[]>;
const TRIES = 5;

/** What the site shows until the first change is saved. */
const firstContent = (): Saved => ({
  library: Object.fromEntries(sections.map((section) => [section, first[section].map(({ id, ...data }) => ({ id, version: 1, data }))])) as unknown as Library,
  sessions: [],
});

async function load(storage: Storage) {
  const found = await storage.read();
  if (!found) return { saved: firstContent(), tag: null };
  const saved = JSON.parse(found.text) as Saved;
  // A section that was added to the code later is empty, not missing.
  const library = Object.fromEntries(sections.map((section) => [section, saved.library[section] ?? []])) as unknown as Library;
  return { saved: { library, sessions: saved.sessions }, tag: found.tag };
}

export const readSaved = async (storage: Storage) => (await load(storage)).saved;

/** Applies a change to the newest copy. When another write comes first, the change is worked out again from that copy. */
export async function change<T>(storage: Storage, apply: (saved: Saved) => T): Promise<T> {
  for (let attempt = 0; attempt < TRIES; attempt++) {
    const { saved, tag } = await load(storage);
    const before = JSON.stringify(saved);
    const result = apply(saved);
    const after = JSON.stringify(saved);
    if (after === before || (await storage.write(after, tag))) return result;
    await new Promise((resolve) => setTimeout(resolve, 50 * 2 ** attempt * (1 + Math.random())));
  }
  throw new HttpError(503, "busy", "Other changes are being saved right now. Try again.");
}

export const toContent = ({ library }: Saved) =>
  Object.fromEntries(sections.map((section) => [section, (library as Lists)[section].map(({ id, data }) => ({ ...data, id }))])) as unknown as Content;

export function createItem({ library }: Saved, section: Section, name: string, data: Data): Item {
  const lists = library as Lists;
  if (lists[section].length >= MAX_ITEMS) throw new HttpError(409, "full", `This list already has ${MAX_ITEMS} entries. Delete one first.`);
  // Jobs and websites share one set of page addresses, so an id is unique across all sections.
  const id = uniqueId(name, new Set(sections.flatMap((key) => lists[key].map((item) => item.id))));
  const item = { id, version: 1, data };
  lists[section].push(item);
  return item;
}

export function updateItem({ library }: Saved, section: Section, id: string, version: number, data: Data): Item {
  const list = (library as Lists)[section];
  const index = list.findIndex((item) => item.id === id);
  if (index < 0) throw new HttpError(404, "not_found", "This entry was deleted somewhere else.");
  if (list[index].version !== version) {
    throw new HttpError(409, "changed_elsewhere", "This entry was changed in another tab. Copy what you typed, close this form and open it again.");
  }
  return (list[index] = { id, version: version + 1, data });
}

/** Deleting something that is already gone is fine. The last job stays, because the home page is built around it. */
export function deleteItem({ library }: Saved, section: Section, id: string) {
  const lists = library as Lists;
  const rest = lists[section].filter((item) => item.id !== id);
  if (section === "roles" && rest.length === 0) throw new HttpError(409, "last_job", "Keep at least one job. The home page is built around it.");
  lists[section] = rest;
}

export function reorderItems({ library }: Saved, section: Section, ids: string[]) {
  const lists = library as Lists;
  const byId = new Map(lists[section].map((item) => [item.id, item]));
  const next = [...new Set(ids)].flatMap((id) => byId.get(id) ?? []);
  if (next.length !== byId.size || ids.length !== byId.size) throw new HttpError(409, "list_changed", "The list was changed in another tab. Load it again.");
  lists[section] = next;
}
