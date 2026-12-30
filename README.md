# Resume site

An online resume inside a gold tablet, with a private admin page to edit everything on it.

- **Frontend:** React, TypeScript, Tailwind CSS and Motion, built with Vite.
- **Backend:** one Vercel Function. Changes are saved in a private Vercel Blob store.

## What you can edit

Open `/admin/` and sign in. You can add, change, delete and reorder jobs, education, certificates, skills, portfolio websites, links, home highlights and press articles, and change your profile and contact details. A saved change is on the resume as soon as the page is loaded again.

Email and phone are empty in this repository because it is public. Add them in the admin page under **Profile and contact**. They are then visible to anyone who opens the resume. Leave a field empty to hide it.

The pictures are files in `src/assets/` and cannot be changed in the admin page.

## Try it on your computer

You need Node.js 22.18 or newer.

```sh
npm install
echo 'ADMIN_PASSWORD="choose-a-long-password"' > .env.local
npm run server
```

Open <http://localhost:8787> for the resume and <http://localhost:8787/admin/> for the admin page. Local changes are kept in `.local-data.json` on your computer.

## Put it online

Every push to `main` is built, tested and published by the connected Vercel project. To set up a new project:

1. In Vercel, import this repository. `vercel.json` has the build settings.
2. Under **Storage**, create a **private** Blob store in the Singapore region (`sin1`) and connect it to the project.
3. Under **Environment Variables**, add `ADMIN_PASSWORD` for Production only, with at least 12 characters.
4. Under **Firewall**, add a rate limit rule: path equals `/api/session` and method equals `POST`, 10 requests in 60 seconds for each IP address.
5. Redeploy, so that the site gets the store and the password.

To change the password, edit `ADMIN_PASSWORD` in Vercel and redeploy. This signs out every browser. To use your own address, add it under **Domains**.

The free Blob plan allows 10,000 reads and 2,000 saves a month and pauses for 30 days above that. Vercel keeps the finished page for visitors, so visits hardly ever count.

## Where things are

| Folder | What it holds |
| --- | --- |
| `src/components/screens.tsx` | The screens of the resume |
| `src/components/osui/` | Components adapted from OpenSourceUI |
| `src/admin/` | The admin page. `sections.ts` lists the fields of every form |
| `src/lib/schema.ts` | The rules for every field, used by the admin page and the server |
| `server/` | The server: `site.ts` page, `api.ts` routes, `session.ts` sign-in, `store.ts` saved content, `vercel.ts` connection to Vercel |
| `scripts/` | `build-vercel.ts` packs the site for Vercel, `serve.ts` runs it on your computer |
| `test/` | Server tests, run with `npm test` |
| `docs/openapi.json` | The API, made with `npm run docs` |

`src/data/content.json` is only the first content. After the site is online, edit in the admin page.

## Portfolio websites

A website can refuse to be shown inside another page. Turn on **Show a link card instead of the live website** for those. To show such a website live, remove its `X-Frame-Options` header and add the resume's address to its `frame-ancestors` rule.

## Security

- One owner signs in with a password kept in the Vercel project. Tries are limited for each address.
- The session cookie cannot be read by scripts or sent by other websites. It ends after 7 days or when you sign out.
- Every change is checked on the server, and links must start with `http://` or `https://`.

## Credits

Interface components from [OpenSourceUI](https://opensourceui.in), https://opensourceui.in, used under its [personal and portfolio licence](src/components/osui/LICENSE). Company, client and other commercial use needs written permission from its author.
