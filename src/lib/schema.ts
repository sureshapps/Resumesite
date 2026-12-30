import { z } from "zod";

/** Rules for everything that can be edited. The admin page and the server both use this file. */

const text = (max: number) => z.string({ error: "Fill this in." }).trim().min(1, "Fill this in.").max(max, `Use ${max} characters or fewer.`);
const optional = (max: number) => z.string({ error: "Use text here." }).trim().max(max, `Use ${max} characters or fewer.`);
const month = z.string({ error: "Choose a month." }).regex(/^(19|20)\d{2}-(0[1-9]|1[0-2])$/, "Choose a month, such as 2024-04.");
const color = z.string({ error: "Choose a colour." }).regex(/^#[0-9a-f]{6}$/i, "Use a colour code such as #1d4ed8.");
const lines = (max: number, what: string) =>
  z.array(text(max), { error: `Add at least one ${what}.` }).min(1, `Add at least one ${what}.`).max(60, "Use 60 lines or fewer.");
const domain = z
  .string({ error: "Enter the website address." })
  .trim()
  .toLowerCase()
  .regex(/^(?=.{4,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/, "Enter the address without https://, such as easyqr.my.");
/** Only web addresses, so a link can never run code. */
const webAddress = z.url({ protocol: /^https?$/, hostname: z.regexes.domain, error: "Enter a full address that starts with https://." }).max(500);

export const schemas = {
  profile: z.strictObject({
    name: text(80),
    headline: text(100),
    handle: optional(40),
    bio: text(300),
    experience: optional(60),
    location: text(80),
    site: domain,
    email: z.union([z.literal(""), z.email("Enter an email address such as name@example.com.")], { error: "Enter an email address such as name@example.com." }),
    phone: z.string({ error: "Use text here." }).trim().regex(/^$|^\+?[\d\s()-]{7,20}$/, "Use only digits, spaces, dashes and a plus sign."),
  }),
  roles: z
    .strictObject({
      title: text(80),
      company: text(120),
      shortName: text(30),
      note: optional(40),
      start: month,
      end: month.nullable(),
      track: z.enum(["Engineering", "Design"], { error: "Choose Engineering or Design." }),
      summary: optional(200),
      statLabel: optional(20),
      statValue: optional(12),
      duties: lines(400, "duty"),
    })
    .refine((role) => !role.end || role.end >= role.start, { path: ["end"], error: "The last month is before the first month." }),
  education: z.strictObject({ name: text(120), school: text(120), shortName: text(40), result: optional(80), date: optional(40) }),
  certificates: z.strictObject({ name: text(120), issuer: text(120), area: text(40), date: optional(40), details: z.array(text(400)).max(20, "Use 20 lines or fewer.") }),
  skills: z.strictObject({ name: text(60), items: lines(60, "skill") }),
  sites: z.strictObject({ name: text(40), domain, description: text(100), color, refusesFrames: z.boolean({ error: "Choose yes or no." }) }),
  links: z.strictObject({ name: text(40), description: text(60), href: webAddress, label: optional(40), color }),
  highlights: z.strictObject({ title: text(60), meta: optional(20), opens: text(60) }),
  press: z.strictObject({ title: text(80), source: text(100), date: optional(40), text: text(500) }),
} as const;

export type Section = keyof typeof schemas;
export type Data<S extends Section = Section> = z.infer<(typeof schemas)[S]>;
export const sections = Object.keys(schemas) as Section[];
export const isSection = (value: string): value is Section => Object.hasOwn(schemas, value);

/** One saved entry. The version stops two open tabs from overwriting each other. */
export interface Item<S extends Section = Section> {
  id: string;
  version: number;
  data: Data<S>;
}
export type Library = { [S in Section]: Item<S>[] };

/** Everything the public page shows. */
export type Content = { [S in Section]: (Data<S> & { id: string })[] };

export const MAX_ITEMS = 200;
/** Page addresses that the resume already uses. */
export const RESERVED_IDS = ["cover", "home", "work", "certificates", "skills", "portfolio", "contact"];

/** Turns validation problems into one message per field. */
export function fieldErrors(error: z.ZodError) {
  const fields: Record<string, string> = {};
  for (const { path, message, code } of error.issues) {
    const key = String(path[0] ?? "form");
    fields[key] ??= typeof path[1] === "number" ? `Line ${path[1] + 1}: ${message}` : code === "unrecognized_keys" ? "This form has a field the server does not know." : message;
  }
  return fields;
}

/** "Sun Media" becomes "sun-media", and gets a number if that is taken. */
export function uniqueId(name: string, taken: ReadonlySet<string>) {
  const base = name.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "item";
  let id = base;
  for (let n = 2; taken.has(id) || RESERVED_IDS.includes(id); n++) id = `${base}-${n}`;
  return id;
}

export const titleOf = (section: Section, data: Data) => ("shortName" in data && section === "roles" ? `${data.shortName}` : "title" in data ? data.title : data.name);
