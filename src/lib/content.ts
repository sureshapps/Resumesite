import bundled from "@/data/content.json";
import type { Content, Data } from "@/lib/schema";

export type Track = "Engineering" | "Design";
/** The id is also the page address, for example #jomkumpul or #easyqr. */
export type Role = Data<"roles"> & { id: string };
export type Site = Data<"sites"> & { id: string };
export type Qualification = Data<"certificates"> & { id: string; year: number | null };

// On the hosted site the server writes the saved content into the page. The preview uses the bundled copy.
const saved = document.getElementById("resume-content")?.textContent?.trim();
const content = (saved ? JSON.parse(saved) : bundled) as Content;

export const person = content.profile[0];
/** Newest first. */
export const roles: readonly Role[] = [...content.roles].sort((a, b) => b.start.localeCompare(a.start));
export const qualifications: readonly Qualification[] = content.certificates.map((item) => ({
  ...item,
  year: Number(item.date.match(/\d{4}/g)?.at(-1)) || null,
}));
export const { education, skills, sites, press } = content;
export const links = content.links.map(({ label, ...link }) => ({ ...link, domain: label || undefined, letter: link.name[0].toUpperCase() }));
/** A highlight whose job or website was deleted is left out. */
export const highlights = content.highlights.filter((item) => [...roles, ...sites].some(({ id }) => id === item.opens));

/** "Bachelor of Information Technology (Hons)" becomes BIT. */
export const initials = (name: string) => name.replace(/\(.*?\)/g, "").match(/\p{Lu}/gu)?.slice(0, 3).join("") || name.slice(0, 1).toUpperCase();

/** Months since year 0 for a YYYY-MM string. */
export function monthIndex(value: string) {
  const [year, month] = value.split("-").map(Number);
  return year * 12 + month - 1;
}

/** The clock and calendar show the time where Suresh works, wherever the visitor is. */
export function klNow() {
  return new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Kuala_Lumpur" }));
}

export function currentMonth(now = klNow()) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

/** Whole months worked, counting both the first and the last month. */
export const monthsIn = (role: Role) => monthIndex(role.end ?? currentMonth()) - monthIndex(role.start) + 1;

export function formatMonths(total: number) {
  const years = Math.floor(total / 12);
  const months = total % 12;
  return [years && `${years} yr`, months && `${months} mo`].filter(Boolean).join(" ");
}

export function formatMonth(value: string) {
  const [year, month] = value.split("-").map(Number);
  return new Date(year, month - 1).toLocaleDateString("en-GB", { month: "short", year: "numeric" });
}

export const period = (role: Role) => `${formatMonth(role.start)} – ${role.end ? formatMonth(role.end) : "now"}`;

export const totalMonths = roles.reduce((sum, role) => sum + monthsIn(role), 0);
export const trackMonths = (track: Track) =>
  roles.filter((role) => role.track === track).reduce((sum, role) => sum + monthsIn(role), 0);
