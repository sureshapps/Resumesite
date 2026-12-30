// Writes docs/openapi.json from the same rules that the server checks. Run it after changing src/lib/schema.ts.
import { mkdirSync, writeFileSync } from "node:fs";
import { z } from "zod";

import { schemas, sections, type Section } from "../src/lib/schema.ts";

const body = (schema: unknown) => ({ required: true, content: { "application/json": { schema } } });
const answer = (description: string, schema?: unknown) => ({ description, ...(schema ? { content: { "application/json": { schema } } } : {}) });
const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });
const problems = (...codes: number[]) => Object.fromEntries(codes.map((code) => [code, answer("See error.message. For 422, error.fields has one message per field.", ref("Problem"))]));
const object = (properties: Record<string, unknown>) => ({ type: "object", required: Object.keys(properties), properties });
const item = (section: Section) => object({ id: { type: "string" }, version: { type: "integer", minimum: 1 }, data: ref(section) });
const id = { name: "id", in: "path", required: true, schema: { type: "string" } };

const paths: Record<string, unknown> = {
  "/api/session": {
    post: { summary: "Sign in. Five tries a minute.", security: [], requestBody: body(object({ password: { type: "string" } })), responses: { 200: answer("Signed in. Sets the session cookie."), ...problems(400, 401, 429, 503) } },
    delete: { summary: "Sign out", responses: { 204: answer("Signed out") } },
  },
  "/api/admin": { get: { summary: "Everything that can be edited", responses: { 200: answer("One list per section", object(Object.fromEntries(sections.map((name) => [name, { type: "array", maxItems: 200, items: item(name) }])))), ...problems(401) } } },
};
for (const name of sections) {
  if (name !== "profile") {
    paths[`/api/admin/${name}`] = {
      post: { summary: `Add to ${name}`, requestBody: body(object({ data: ref(name) })), responses: { 201: answer("Added", item(name)), ...problems(401, 403, 409, 422) } },
      patch: { summary: `Save the order of ${name}`, requestBody: body(object({ ids: { type: "array", items: { type: "string" } } })), responses: { 204: answer("Saved"), ...problems(401, 403, 409) } },
    };
  }
  paths[`/api/admin/${name}/{id}`] = {
    parameters: [id],
    put: { summary: `Change one entry of ${name}`, requestBody: body(object({ version: { type: "integer", minimum: 1 }, data: ref(name) })), responses: { 200: answer("Changed", item(name)), ...problems(401, 403, 404, 409, 422) } },
    ...(name === "profile" ? {} : { delete: { summary: `Delete one entry of ${name}. Safe to repeat.`, responses: { 204: answer("Deleted"), ...problems(401, 403, ...(name === "roles" ? [409] : [])) } } }),
  };
}

const document = {
  openapi: "3.1.0",
  info: { title: "Resume admin API", version: "1.0.0", description: "Changes are only accepted from the website's own pages: the Origin header must match." },
  security: [{ session: [] }],
  paths,
  components: {
    securitySchemes: { session: { type: "apiKey", in: "cookie", name: "__Host-resume_admin" } },
    schemas: {
      ...Object.fromEntries(sections.map((name) => [name, z.toJSONSchema(schemas[name], { io: "input" })])),
      Problem: object({ error: { type: "object", required: ["code", "message"], properties: { code: { type: "string" }, message: { type: "string" }, fields: { type: "object", additionalProperties: { type: "string" } } } } }),
    },
  },
};
mkdirSync("docs", { recursive: true });
writeFileSync("docs/openapi.json", `${JSON.stringify(document, null, 2)}\n`);
