# Resume site

An online resume inside a gold tablet, with a private admin page to edit everything on it.

- **Frontend:** React, TypeScript, Tailwind CSS and Motion, built with Vite.
- **Backend:** one Cloudflare Worker with a D1 database.

## What you can edit

Open `/admin/` and sign in. You can add, change, delete and reorder jobs, education, certificates, skills, portfolio websites, links, home highlights and press articles, and change your profile and contact details. A saved change is on the resume as soon as the page is loaded again.

Email and phone are empty in this repository because it is public. Add them in the admin page under **Profile and contact**. They are then visible to anyone who opens the resume. Leave a field empty to hide it.

The pictures are files in `src/assets/` and cannot be changed in the admin page.

## Try it on your computer

You need Node.js 22.18 or newer.

```sh
npm install
echo 'ADMIN_PASSWORD="choose-a-long-password"' > .dev.vars
npm run server
```

Open <http://localhost:8787> for the resume and <http://localhost:8787/admin/> for the admin page. Local changes stay on your computer.

## Put it online

```sh
npx wrangler login
npx wrangler d1 create suresh-resume        # copy the database_id into wrangler.jsonc
npx wrangler secret put ADMIN_PASSWORD      # at least 12 characters. Say yes to creating the Worker
npm run deploy                              # builds, tests, fills the database and uploads
```

To use your own address, add a custom domain to the Worker in the Cloudflare dashboard. Changing the password signs out every browser.

## Where things are

| Folder | What it holds |
| --- | --- |
| `src/components/screens.tsx` | The screens of the resume |
| `src/components/osui/` | Components adapted from OpenSourceUI |
| `src/admin/` | The admin page. `sections.ts` lists the fields of every form |
| `src/lib/schema.ts` | The rules for every field, used by the admin page and the server |
| `worker/` | The server: `api.ts` routes, `session.ts` sign-in, `store.ts` database |
| `migrations/` | The database tables and the first content |
| `test/` | Server tests, run with `npm test` |
| `docs/openapi.json` | The API, made with `npm run docs` |

`src/data/content.json` is only the first content. After the site is online, edit in the admin page.

## Portfolio websites

A website can refuse to be shown inside another page. Turn on **Show a link card instead of the live website** for those. To show such a website live, remove its `X-Frame-Options` header and add the resume's address to its `frame-ancestors` rule.

## Security

- One owner signs in with a password kept as a Cloudflare secret. Five tries a minute are allowed for each address.
- The session cookie cannot be read by scripts or sent by other websites. It ends after 7 days or when you sign out.
- Every change is checked on the server, and links must start with `http://` or `https://`.

## Credits

Interface components from [OpenSourceUI](https://opensourceui.in), https://opensourceui.in, used under its [personal and portfolio licence](src/components/osui/LICENSE). Company, client and other commercial use needs written permission from its author.
