import type { Data, Library, Section } from "@/lib/schema";

export type Kind = "text" | "area" | "lines" | "month" | "end-month" | "track" | "color" | "yes-no" | "target";

export interface Field {
  key: string;
  label: string;
  kind: Kind;
  help?: string;
  optional?: boolean;
  type?: "email" | "tel" | "url";
}

export interface SectionInfo {
  /** In the menu and the page title. */
  title: string;
  /** One entry, for buttons such as "Add job". */
  one: string;
  where: string;
  empty: string;
  /** The page of the resume that shows it. */
  page: string;
  /** Jobs are always newest first, so they cannot be moved by hand. */
  sorted?: boolean;
  fields: Field[];
  /** What fills the row: a name, then a detail. */
  row: (data: never) => [name: string, detail: string];
  blank: Record<string, unknown>;
}

const color: Field = { key: "color", label: "Colour", kind: "color" };
const row = <S extends Section>(read: (data: Data<S>) => [string, string]) => read as SectionInfo["row"];

export const SECTIONS: { [S in Section]: SectionInfo } = {
  profile: {
    title: "Profile and contact",
    one: "profile",
    where: "Your name, introduction and contact details, used on every screen.",
    empty: "",
    page: "home",
    fields: [
      { key: "name", label: "Name", kind: "text" },
      { key: "headline", label: "Headline", kind: "text" },
      { key: "handle", label: "Username", kind: "text", optional: true, help: "Shown under your name, such as @sureshapps." },
      { key: "bio", label: "Introduction", kind: "area" },
      { key: "experience", label: "Experience line", kind: "text", optional: true, help: "Leave empty to count the years from your jobs." },
      { key: "location", label: "Location", kind: "text", help: "City first, then the country." },
      { key: "site", label: "Main website", kind: "text", help: "Without https://, such as suresh.app." },
      { key: "email", label: "Email", kind: "text", type: "email", optional: true, help: "Everyone can see this. Leave empty to hide it and the contact form." },
      { key: "phone", label: "Phone", kind: "text", type: "tel", optional: true, help: "Everyone can see this. Leave empty to hide it." },
    ],
    row: row<"profile">((data) => [data.name, data.headline]),
    blank: {},
  },
  roles: {
    title: "Jobs",
    one: "job",
    where: "The work history table, the job pages and the months chart. Always sorted newest first.",
    empty: "Add your first job to fill the work history table.",
    page: "work",
    sorted: true,
    fields: [
      { key: "title", label: "Job title", kind: "text" },
      { key: "company", label: "Company", kind: "text", help: "The full company name." },
      { key: "shortName", label: "Short company name", kind: "text", help: "For small spaces, such as Sun Media." },
      { key: "start", label: "First month", kind: "month" },
      { key: "end", label: "Last month", kind: "end-month" },
      { key: "track", label: "Type of work", kind: "track" },
      { key: "note", label: "Note", kind: "text", optional: true, help: "Shown as the status of a past job, such as Internship." },
      { key: "duties", label: "Duties", kind: "lines", help: "One duty on each line." },
      { key: "summary", label: "Summary", kind: "area", optional: true, help: "Shown on the current job card. Leave empty to use the first duty." },
      { key: "statLabel", label: "Fact name", kind: "text", optional: true, help: "One fact for the current job, such as Divisions." },
      { key: "statValue", label: "Fact value", kind: "text", optional: true, help: "Such as 5." },
    ],
    row: row<"roles">((data) => [data.title, `${data.shortName}, ${data.start} to ${data.end ?? "now"}`]),
    blank: { title: "", company: "", shortName: "", note: "", start: "", end: null, track: "Engineering", summary: "", statLabel: "", statValue: "", duties: [] },
  },
  education: {
    title: "Education",
    one: "degree",
    where: "The degree cards on the Work screen.",
    empty: "Add a degree or diploma to show it on the Work screen.",
    page: "work",
    fields: [
      { key: "name", label: "Degree", kind: "text" },
      { key: "school", label: "School", kind: "text" },
      { key: "shortName", label: "Short school name", kind: "text", help: "Such as UNIRAZAK." },
      { key: "result", label: "Result", kind: "text", optional: true },
      { key: "date", label: "Date", kind: "text", optional: true, help: "Such as October 2010." },
    ],
    row: row<"education">((data) => [data.name, data.shortName]),
    blank: { name: "", school: "", shortName: "", result: "", date: "" },
  },
  certificates: {
    title: "Certificates",
    one: "certificate",
    where: "The certificates table.",
    empty: "Add a certificate to show the certificates table.",
    page: "certificates",
    fields: [
      { key: "name", label: "Certificate", kind: "text" },
      { key: "issuer", label: "Issued by", kind: "text" },
      { key: "area", label: "Area", kind: "text", help: "Used to filter the table, such as AI, Analytics, Marketing, Professional, or Security and cloud." },
      { key: "date", label: "Date", kind: "text", optional: true, help: "Such as August 2009. The table shows the year." },
      { key: "details", label: "Details", kind: "lines", optional: true, help: "One sentence on each line." },
    ],
    row: row<"certificates">((data) => [data.name, `${data.issuer}, ${data.area}`]),
    blank: { name: "", issuer: "", area: "", date: "", details: [] },
  },
  skills: {
    title: "Skills",
    one: "skill group",
    where: "The Skills page and the inbox on the Home screen.",
    empty: "Add a group, such as Frontend, and list its skills.",
    page: "skills",
    fields: [
      { key: "name", label: "Group", kind: "text", help: "Such as Frontend." },
      { key: "items", label: "Skills", kind: "lines", help: "One skill on each line." },
    ],
    row: row<"skills">((data) => [data.name, data.items.join(", ")]),
    blank: { name: "", items: [] },
  },
  sites: {
    title: "Portfolio websites",
    one: "website",
    where: "The tabs of the Portfolio browser.",
    empty: "Add a website to bring back the Portfolio screen.",
    page: "portfolio",
    fields: [
      { key: "name", label: "Name", kind: "text" },
      { key: "domain", label: "Address", kind: "text", help: "Without https://, such as easyqr.my." },
      { key: "description", label: "Description", kind: "text" },
      { key: "refusesFrames", label: "Show a link card instead of the live website", kind: "yes-no", help: "Turn this on if the website stays grey or says it refused to connect." },
      { ...color, help: "Used on the link card." },
    ],
    row: row<"sites">((data) => [data.name, data.domain]),
    blank: { name: "", domain: "", description: "", color: "#1d4ed8", refusesFrames: false },
  },
  links: {
    title: "Links",
    one: "link",
    where: "The link lists on the Skills and Contact screens.",
    empty: "Add a link, such as your GitHub profile.",
    page: "contact",
    fields: [
      { key: "name", label: "Name", kind: "text" },
      { key: "description", label: "Description", kind: "text", help: "Such as Code or Profile." },
      { key: "href", label: "Address", kind: "text", type: "url", help: "The full address, starting with https://." },
      { key: "label", label: "Shown as", kind: "text", optional: true, help: "Such as your username. Leave empty to show the website name." },
      { ...color, help: "Used for the letter in front of the link." },
    ],
    row: row<"links">((data) => [data.name, data.href]),
    blank: { name: "", description: "", href: "https://", label: "", color: "#404040" },
  },
  highlights: {
    title: "Home highlights",
    one: "highlight",
    where: "The coloured panels on the Home screen. Three fit best.",
    empty: "Add a highlight to show the coloured panels on the Home screen.",
    page: "home",
    fields: [
      { key: "title", label: "Title", kind: "text" },
      { key: "meta", label: "Small text", kind: "text", optional: true, help: "Such as a year." },
      { key: "opens", label: "Opens", kind: "target", help: "The job or website that opens when someone taps the panel." },
    ],
    row: row<"highlights">((data) => [data.title, data.meta]),
    blank: { title: "", meta: "", opens: "" },
  },
  press: {
    title: "Press",
    one: "article",
    where: "The article cards on the Work screen.",
    empty: "Add an article that mentions you.",
    page: "work",
    fields: [
      { key: "title", label: "Title", kind: "text", help: "Such as Suresh in The Star." },
      { key: "source", label: "Published by", kind: "text" },
      { key: "date", label: "Date", kind: "text", optional: true, help: "Such as 1 June 2024." },
      { key: "text", label: "Text", kind: "area" },
    ],
    row: row<"press">((data) => [data.title, data.source]),
    blank: { title: "", source: "", date: "", text: "" },
  },
};

/** Jobs and websites a highlight can open. */
export const targets = (library: Library) => [
  ...library.roles.map(({ id, data }) => ({ id, label: `Job: ${data.shortName}` })),
  ...library.sites.map(({ id, data }) => ({ id, label: `Website: ${data.name}` })),
];
