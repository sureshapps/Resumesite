import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";

import content from "../src/data/content.json";
import { schemas, sections, type Content, type Library } from "../src/lib/schema";
import { handle, type Site } from "../server/site";
import type { Saved, Storage } from "../server/store";

const ORIGIN = "https://resume.test";
const page = readFileSync("dist-site/index.html", "utf8");

/** Behaves like the Blob store: a write with an old tag is refused. */
class MemoryStorage implements Storage {
  text: string | null = null;
  tag = 0;
  beforeWrite?: () => void;
  async read() {
    return this.text === null ? null : { text: this.text, tag: String(this.tag) };
  }
  async write(text: string, tag: string | null) {
    this.beforeWrite?.();
    if (tag !== (this.text === null ? null : String(this.tag))) return false;
    this.text = text;
    this.tag++;
    return true;
  }
  edit(apply: (saved: Saved) => void) {
    const saved = JSON.parse(this.text!) as Saved;
    apply(saved);
    this.text = JSON.stringify(saved);
    this.tag++;
  }
}

let storage: MemoryStorage;
let site: Site;
let ip = 0;
let cookie = "";

const call = (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) =>
  handle(
    new Request(ORIGIN + path, {
      method,
      headers: { Origin: ORIGIN, Cookie: cookie, "X-Real-IP": `10.0.0.${ip}`, ...(body === undefined ? {} : { "Content-Type": "application/json", "Content-Length": String(new TextEncoder().encode(JSON.stringify(body)).length) }), ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
    site,
  );
const read = async <T = any>(response: Response) => (await response.json()) as T;
const library = async () => read<Library>(await call("GET", "/api/admin"));
async function publicContent() {
  const html = await (await call("GET", "/")).text();
  return JSON.parse(html.match(/id="resume-content">(.*?)<\/script>/s)![1]) as Content;
}
async function signIn(password = "test-password-123") {
  const response = await call("POST", "/api/session", { password });
  cookie = response.headers.get("Set-Cookie")?.split(";")[0] ?? "";
  return response;
}
const skill = { name: "Testing", items: ["Vitest"] };

beforeEach(() => {
  storage = new MemoryStorage();
  site = { storage, page, password: "test-password-123", changed: vi.fn(async () => {}) };
  ip++;
  cookie = "";
});

describe("first content", () => {
  it("passes the same rules as the admin form", () => {
    for (const section of sections) for (const { id, ...data } of content[section]) expect(schemas[section].safeParse(data).error, `${section}/${id}`).toBeUndefined();
  });
  it("is what the page shows at first", async () => {
    expect(await publicContent()).toEqual(content);
  });
});

describe("sign-in", () => {
  it.each([
    ["GET", "/api/admin"],
    ["POST", "/api/admin/skills"],
    ["PATCH", "/api/admin/skills"],
    ["PUT", "/api/admin/profile/profile"],
    ["DELETE", "/api/admin/skills/frontend"],
  ])("refuses %s %s without a sign-in", async (method, path) => {
    const response = await call(method, path, method === "GET" || method === "DELETE" ? undefined : {});
    expect(response.status).toBe(401);
    expect(await publicContent()).toEqual(content);
  });
  it("refuses a wrong password and a made-up cookie", async () => {
    expect((await signIn("wrong-password-123")).status).toBe(401);
    cookie = `__Host-resume_admin=${"a".repeat(128)}`;
    const read = vi.spyOn(storage, "read");
    expect((await call("GET", "/api/admin")).status).toBe(401);
    expect(read).not.toHaveBeenCalled();
  });
  it("sets a cookie that scripts and other websites cannot use", async () => {
    const set = (await signIn()).headers.get("Set-Cookie")!;
    for (const part of ["HttpOnly", "Secure", "SameSite=Strict", "Path=/"]) expect(set).toContain(part);
    expect((await call("GET", "/api/admin")).status).toBe(200);
  });
  it("ends on the server when signing out", async () => {
    await signIn();
    const old = cookie;
    await call("DELETE", "/api/session");
    cookie = old;
    expect((await call("GET", "/api/admin")).status).toBe(401);
  });
  it("ends when it is too old", async () => {
    await signIn();
    storage.edit((saved) => saved.sessions.forEach((session) => (session.expires = 1)));
    expect((await call("GET", "/api/admin")).status).toBe(401);
  });
  it("does not store the cookie itself", async () => {
    await signIn();
    expect(storage.text).not.toContain(cookie.split("=")[1]);
  });
  it("ends in every browser when the password changes", async () => {
    await signIn();
    site.password = "another-password-123";
    expect((await call("GET", "/api/admin")).status).toBe(401);
  });
  it.each([undefined, "", "short"])("is closed while the password is %j", async (password) => {
    site.password = password;
    expect((await signIn(password || "x")).status).toBe(503);
    expect((await call("GET", "/api/admin", undefined, { Cookie: `__Host-resume_admin=${"a".repeat(128)}` })).status).toBe(503);
  });
  it("does not put sign-ins in the page", async () => {
    await signIn();
    expect(await (await call("GET", "/")).text()).not.toContain("sessions");
  });
  it("stops after five tries in a minute, even with the right password", async () => {
    for (let n = 0; n < 5; n++) await signIn("wrong-password-123");
    const response = await signIn();
    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBe("60");
  });
  it("refuses changes sent from another website", async () => {
    await signIn();
    expect((await call("DELETE", "/api/admin/skills/frontend", undefined, { Origin: "https://evil.example" })).status).toBe(403);
    expect((await call("POST", "/api/admin/skills", { data: skill }, { "Content-Type": "text/plain" })).status).toBe(415);
    expect(await publicContent()).toEqual(content);
  });
});

describe("editing", () => {
  beforeEach(async () => void (await signIn()));

  it.each([
    ["roles", { ...content.roles[1], id: undefined, title: "Test job" }],
    ["education", { name: "Diploma", school: "School", shortName: "School", result: "", date: "" }],
    ["certificates", { name: "Test", issuer: "Tester", area: "AI", date: "", details: [] }],
    ["skills", skill],
    ["sites", { name: "Test site", domain: "test.example.com", description: "A test", color: "#1d4ed8", refusesFrames: false }],
    ["links", { name: "Test link", description: "Test", href: "https://example.com", label: "", color: "#404040" }],
    ["highlights", { title: "Test", meta: "", opens: "ibm" }],
    ["press", { title: "Test", source: "Paper", date: "", text: "Words" }],
  ] as const)("adds, changes and deletes in %s, and the page follows", async (section, data) => {
    const created = await call("POST", `/api/admin/${section}`, { data });
    expect(created.status).toBe(201);
    const item = await read(created);
    expect((await publicContent())[section].at(-1)).toEqual({ ...JSON.parse(JSON.stringify(data)), id: item.id });

    const key = "title" in data ? "title" : "name";
    const changed = await call("PUT", `/api/admin/${section}/${item.id}`, { version: 1, data: { ...data, [key]: "Changed" } });
    expect(changed.status).toBe(200);
    expect((await publicContent())[section].at(-1)).toMatchObject({ [key]: "Changed" });

    expect((await call("DELETE", `/api/admin/${section}/${item.id}`)).status).toBe(204);
    expect((await call("DELETE", `/api/admin/${section}/${item.id}`)).status).toBe(204);
    expect(await publicContent()).toEqual(content);
  });

  it("changes the profile, and a hidden phone number leaves the page", async () => {
    const { id, ...profile } = content.profile[0];
    const phone = "+60 11-111 1111";
    expect((await call("PUT", "/api/admin/profile/profile", { version: 1, data: { ...profile, phone } })).status).toBe(200);
    expect((await publicContent()).profile[0].phone).toBe(phone);
    expect((await call("PUT", "/api/admin/profile/profile", { version: 2, data: { ...profile, phone: "" } })).status).toBe(200);
    expect(await (await call("GET", "/")).text()).not.toContain(phone);
    expect((await call("DELETE", "/api/admin/profile/profile")).status).toBe(405);
    expect((await call("POST", "/api/admin/profile", { data: profile })).status).toBe(405);
  });
  it("keeps both changes when two are saved at the same moment", async () => {
    const [one, two] = await Promise.all([call("POST", "/api/admin/skills", { data: { ...skill, name: "One" } }), call("POST", "/api/admin/skills", { data: { ...skill, name: "Two" } })]);
    expect([one.status, two.status]).toEqual([201, 201]);
    expect((await publicContent()).skills.map(({ name }) => name)).toEqual(expect.arrayContaining(["One", "Two"]));
  });
  it("gives up plainly when it can never save", async () => {
    storage.beforeWrite = () => void storage.tag++;
    expect((await call("POST", "/api/admin/skills", { data: skill })).status).toBe(503);
  });
  it("drops cached pages after a change, and only then", async () => {
    await call("GET", "/api/admin");
    await call("POST", "/api/admin/skills", { data: { name: "" } });
    expect(site.changed).not.toHaveBeenCalled();
    await call("POST", "/api/admin/skills", { data: skill });
    expect(site.changed).toHaveBeenCalledOnce();
  });
  it("does not let an old tab overwrite a newer change", async () => {
    expect((await call("PUT", "/api/admin/skills/frontend", { version: 1, data: skill })).status).toBe(200);
    expect((await call("PUT", "/api/admin/skills/frontend", { version: 1, data: { ...skill, name: "Old tab" } })).status).toBe(409);
    expect((await call("PUT", "/api/admin/skills/gone", { version: 1, data: skill })).status).toBe(404);
    expect((await library()).skills.find(({ id }) => id === "frontend")!.data.name).toBe("Testing");
  });
  it("keeps the last job", async () => {
    for (const { id } of content.roles.slice(1)) expect((await call("DELETE", `/api/admin/roles/${id}`)).status).toBe(204);
    expect((await call("DELETE", "/api/admin/roles/jomkumpul")).status).toBe(409);
    expect((await publicContent()).roles).toHaveLength(1);
  });
  it("saves a new order, but only of the same list", async () => {
    const ids = content.skills.map(({ id }) => id).reverse();
    expect((await call("PATCH", "/api/admin/skills", { ids })).status).toBe(204);
    expect((await publicContent()).skills.map(({ id }) => id)).toEqual(ids);
    expect((await call("PATCH", "/api/admin/skills", { ids: ids.slice(1) })).status).toBe(409);
    expect((await call("PATCH", "/api/admin/skills", { ids: ids.map(() => ids[0]) })).status).toBe(409);
  });
  it("gives a new page an address that is free", async () => {
    const site = { name: "IBM", domain: "ibm.com", description: "x", color: "#1d4ed8", refusesFrames: false };
    expect((await read(await call("POST", "/api/admin/sites", { data: site }))).id).toBe("ibm-2");
    expect((await read(await call("POST", "/api/admin/sites", { data: { ...site, name: "Contact" } }))).id).toBe("contact-2");
    expect((await read(await call("POST", "/api/admin/sites", { data: { ...site, name: "新闻" } }))).id).toBe("item");
  });
  it.each([
    ["links", { name: "x", description: "x", href: "javascript:alert(1)", label: "", color: "#404040" }, "href"],
    ["sites", { name: "x", domain: "https://x.my/path", description: "x", color: "#404040", refusesFrames: false }, "domain"],
    ["sites", { name: "x", domain: "x.my", description: "x", color: "red;}", refusesFrames: false }, "color"],
    ["roles", { ...content.roles[1], id: undefined, start: "2024-05", end: "2024-01" }, "end"],
    ["skills", { name: " ", items: ["x"] }, "name"],
    ["skills", { name: "x", items: [] }, "items"],
    ["skills", { name: "x", items: ["x"], admin: true }, "form"],
  ])("refuses bad %s and names the field", async (section, data, field) => {
    const response = await call("POST", `/api/admin/${section}`, { data });
    expect(response.status).toBe(422);
    expect(Object.keys((await read(response)).error.fields)).toEqual([field]);
    expect(await publicContent()).toEqual(content);
  });
  it("cannot be used to put code in the page", async () => {
    const name = "</script><script>alert(1)</script>";
    await call("POST", "/api/admin/skills", { data: { name, items: ["x"] } });
    expect(await (await call("GET", "/")).text()).not.toContain("<script>alert(1)");
    expect((await publicContent()).skills.at(-1)!.name).toBe(name);
  });
  it("shows special characters in the page title as text", async () => {
    const { id, ...profile } = content.profile[0];
    await call("PUT", "/api/admin/profile/profile", { version: 1, data: { ...profile, name: "$& <b>\"A\"" } });
    expect(await (await call("GET", "/")).text()).toContain("<title>$&#38; &#60;b&#62;&#34;A&#34;, resume</title>");
  });
  it("answers bad requests plainly", async () => {
    expect((await call("GET", "/api/nothing")).status).toBe(404);
    expect((await call("POST", "/api/admin/nothing", { data: {} })).status).toBe(404);
    expect((await call("POST", "/api/admin/toString", { data: {} })).status).toBe(404);
    expect((await call("GET", "/api/admin/%")).status).toBe(400);
    expect((await call("PUT", "/api/admin/skills/frontend", { data: skill })).status).toBe(400);
    expect((await call("POST", "/api/admin/skills", { data: "x".repeat(70_000) })).status).toBe(413);
  });
});

it("has one address for the page", async () => {
  for (const path of ["/index.html", "/?from=somewhere"]) {
    const response = await call("GET", path);
    expect([response.status, response.headers.get("Location")]).toEqual([302, "/"]);
  }
});

it("says so when the content cannot be read", async () => {
  storage.text = "not json";
  const response = await call("GET", "/");
  expect(response.status).toBe(503);
  expect(await response.text()).toContain("Try again");
});
