import bundled from "@/data/content.json";
import { ApiError, type AdminApi } from "@/admin/api";
import { fieldErrors, schemas, sections, titleOf, uniqueId, type Data, type Item, type Library, type Section } from "@/lib/schema";

/** Stands in for the server in the preview. It checks entries the same way, but keeps changes only until the page closes. */
const store = Object.fromEntries(
  sections.map((section) => [section, bundled[section].map(({ id, ...data }) => ({ id, version: 1, data }))]),
) as unknown as Record<Section, Item[]>;

function check(section: Section, data: unknown): Data {
  const result = schemas[section].safeParse(data);
  if (!result.success) throw new ApiError(422, "Fix the marked fields, then save again.", fieldErrors(result.error));
  return result.data;
}

export const demoApi: AdminApi = {
  signIn: async () => {},
  signOut: async () => {},
  load: async () => structuredClone(store) as Library,
  create: async (section, input) => {
    const data = check(section, input);
    const item = { id: uniqueId(titleOf(section, data), new Set(sections.flatMap((key) => store[key].map(({ id }) => id)))), version: 1, data };
    store[section].push(item);
    return item;
  },
  update: async (section, id, version, input) => {
    const item = { id, version: version + 1, data: check(section, input) };
    store[section] = store[section].map((old) => (old.id === id ? item : old));
    return item;
  },
  remove: async (section, id) => {
    if (section === "roles" && store.roles.length === 1) throw new ApiError(409, "Keep at least one job. The home page is built around it.");
    store[section] = store[section].filter((item) => item.id !== id);
  },
  reorder: async (section, ids) => {
    store[section] = ids.map((id) => store[section].find((item) => item.id === id)!);
  },
};
