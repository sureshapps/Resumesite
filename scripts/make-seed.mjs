// Writes the first content of the database from src/data/content.json. Run it only before the first launch.
import { readFileSync, writeFileSync } from "node:fs";

const content = JSON.parse(readFileSync("src/data/content.json", "utf8"));
const quote = (value) => `'${String(value).replaceAll("'", "''")}'`;
const rows = Object.entries(content).flatMap(([section, items]) =>
  items.map(({ id, ...data }, index) => `INSERT INTO items (section, id, position, data) VALUES (${quote(section)}, ${quote(id)}, ${index + 1}, ${quote(JSON.stringify(data))});`),
);
writeFileSync("migrations/0002_first_content.sql", `-- The resume as it was before the admin page existed. Made by scripts/make-seed.mjs.\n${rows.join("\n")}\n`);
console.log(`${rows.length} rows`);
