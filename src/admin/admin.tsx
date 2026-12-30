import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";

import { ApiError, type AdminApi } from "@/admin/api";
import { Dialog } from "@/admin/dialog";
import { EntryForm, PRIMARY, QUIET } from "@/admin/form";
import { SECTIONS, targets } from "@/admin/sections";
import { cn } from "@/lib/cn";
import { isSection, sections, type Item, type Library, type Section } from "@/lib/schema";

const readSection = (): Section => {
  const name = location.hash.slice(1);
  return isSection(name) ? name : "profile";
};
const rowText = (section: Section, item: Item) => SECTIONS[section].row(item.data as never);
const messageOf = (error: unknown) => (error instanceof Error ? error.message : "Something went wrong. Try again.");
const capital = (text: string) => text[0].toUpperCase() + text.slice(1);

function SignIn({ api, again, onDone }: Readonly<{ api: AdminApi; again: boolean; onDone: () => void }>) {
  const [password, setPassword] = useState("");
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (!password) return setProblem("Enter your password.");
    setBusy(true);
    try {
      await api.signIn(password);
      onDone();
    } catch (error) {
      setProblem(messageOf(error));
      setBusy(false);
    }
  }
  return (
    <Dialog label="Sign in">
      <form noValidate onSubmit={submit} className="p-6">
        <h1 className="text-xl font-semibold tracking-tight">{again ? "Sign in again" : "Resume admin"}</h1>
        <p className="mt-1 text-sm text-neutral-600">{again ? "You were signed out. What you typed is still here." : "Sign in to change your resume."}</p>
        <label htmlFor="password" className="mt-5 mb-1.5 block text-sm font-medium">Password</label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          autoFocus
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          aria-invalid={Boolean(problem) || undefined}
          aria-describedby="password-problem"
          className="h-11 w-full rounded-lg border border-neutral-400 px-3 text-base"
        />
        <p id="password-problem" role="alert" className="mt-1.5 min-h-5 text-[13px] font-medium text-red-700">{problem}</p>
        <button type="submit" disabled={busy} className={cn(PRIMARY, "mt-2 w-full")}>{busy ? "Signing in…" : "Sign in"}</button>
      </form>
    </Dialog>
  );
}

function Arrow({ down }: Readonly<{ down?: boolean }>) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={cn("size-4", down && "rotate-180")} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" />
    </svg>
  );
}
const ICON_BUTTON = "inline-flex size-11 cursor-pointer items-center justify-center rounded-lg text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950 disabled:cursor-default disabled:opacity-30";
const ROW_BUTTON = "inline-flex min-h-11 cursor-pointer items-center rounded-lg px-3 text-[13px] font-medium hover:bg-neutral-100";

export function Admin({ api, demo = false }: Readonly<{ api: AdminApi; demo?: boolean }>) {
  const [library, setLibrary] = useState<Library | null>(null);
  const [failed, setFailed] = useState("");
  const [signedOut, setSignedOut] = useState(false);
  const [section, setSection] = useState<Section>(readSection);
  const [editing, setEditing] = useState<{ item: Item | null } | null>(null);
  const [deleting, setDeleting] = useState<Item | null>(null);
  const [deleteProblem, setDeleteProblem] = useState("");
  const [askDiscard, setAskDiscard] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ text: string; bad?: boolean } | null>(null);
  const [online, setOnline] = useState(navigator.onLine);
  const dirty = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const info = SECTIONS[section];

  /** Runs a request. If the sign-in has ended, the sign-in box opens on top and nothing typed is lost. */
  const call = useCallback(async <T,>(work: () => Promise<T>): Promise<T> => {
    try {
      return await work();
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setSignedOut(true);
        throw new ApiError(401, "You were signed out. Sign in, then save again.");
      }
      throw error;
    }
  }, []);

  const load = useCallback(async () => {
    setFailed("");
    try {
      setLibrary(await call(() => api.load()));
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 401)) setFailed(messageOf(error));
    }
  }, [api, call]);

  useEffect(() => void load(), [load]);

  useEffect(() => {
    const onHash = () => {
      if (dirty.current && !confirmLeave()) return;
      setSection(readSection());
      setNotice(null);
      heading.current?.focus();
    };
    const onLine = () => setOnline(navigator.onLine);
    const onLeave = (event: BeforeUnloadEvent) => dirty.current && event.preventDefault();
    addEventListener("hashchange", onHash);
    addEventListener("online", onLine);
    addEventListener("offline", onLine);
    addEventListener("beforeunload", onLeave);
    return () => {
      removeEventListener("hashchange", onHash);
      removeEventListener("online", onLine);
      removeEventListener("offline", onLine);
      removeEventListener("beforeunload", onLeave);
    };
  });

  /** The profile form is not in a dialog, so the menu asks before typed text is thrown away. */
  function confirmLeave() {
    if (readSection() === section) return false;
    pending.current = readSection();
    history.replaceState(null, "", `#${section}`);
    setAskDiscard(true);
    return false;
  }
  const pending = useRef<Section | null>(null);

  // On a phone the menu scrolls sideways, so keep the open section in view.
  useEffect(() => {
    document.querySelector("nav [aria-current]")?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [section]);

  function closeForm() {
    if (dirty.current) setAskDiscard(true);
    else setEditing(null);
  }
  function discard() {
    dirty.current = false;
    setAskDiscard(false);
    setEditing(null);
    if (pending.current) location.hash = pending.current;
    pending.current = null;
  }

  const put = (change: (items: Item[]) => Item[]) => setLibrary((now) => now && ({ ...now, [section]: change(now[section]) } as Library));

  async function save(item: Item | null, data: Record<string, unknown>) {
    const saved = await call(() => (item ? api.update(section, item.id, item.version, data) : api.create(section, data)));
    put((items) => (item ? items.map((old) => (old.id === saved.id ? saved : old)) : [...items, saved]));
    dirty.current = false;
    setEditing(null);
    setNotice({ text: item ? `${capital(info.one)} saved.` : `${capital(info.one)} added.` });
  }

  async function remove(item: Item) {
    setBusy(true);
    setDeleteProblem("");
    try {
      await call(() => api.remove(section, item.id));
      put((items) => items.filter((old) => old.id !== item.id));
      setDeleting(null);
      setNotice({ text: `${capital(info.one)} deleted.` });
      heading.current?.focus();
    } catch (error) {
      setDeleteProblem(messageOf(error));
    } finally {
      setBusy(false);
    }
  }

  async function move(index: number, offset: number) {
    if (!library) return;
    const before = library[section] as Item[];
    const after = [...before];
    [after[index], after[index + offset]] = [after[index + offset], after[index]];
    put(() => after);
    setBusy(true);
    try {
      await call(() => api.reorder(section, after.map(({ id }) => id)));
      setNotice({ text: "New order saved." });
    } catch (error) {
      put(() => before);
      setNotice({ text: messageOf(error), bad: true });
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    try {
      await api.signOut();
      setLibrary(null);
      setNotice(null);
      dirty.current = false;
      location.reload();
    } catch (error) {
      setNotice({ text: `You are still signed in. ${messageOf(error)}`, bad: true });
    }
  }

  const raw = (library?.[section] ?? []) as Item[];
  const items = info.sorted ? [...raw].sort((a, b) => String((b.data as { start?: string }).start).localeCompare(String((a.data as { start?: string }).start))) : raw;
  const openTargets = library ? targets(library) : [];
  const viewLink = demo ? null : (
    <a href={`/#${info.page}`} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center font-medium text-[#1d4ed8] underline underline-offset-4">
      View on the resume<span className="sr-only"> (new tab)</span>
    </a>
  );

  return (
    <div className="min-h-dvh bg-white font-sans text-neutral-950">
      <header className="flex flex-wrap items-center justify-between gap-x-4 border-b border-neutral-200 px-4 py-2 sm:px-6">
        <p className="text-[15px] font-semibold tracking-tight">Resume admin</p>
        {demo ? <p className="py-2 text-[13px] text-neutral-700">Preview. Changes are not kept.</p> : library ? <button type="button" onClick={signOut} className={ROW_BUTTON}>Sign out</button> : null}
      </header>
      {online ? null : <p role="status" className="bg-amber-50 px-4 py-2.5 text-sm text-amber-900 sm:px-6">You are offline. You can keep typing, but saving needs the internet.</p>}

      <div className="md:grid md:grid-cols-[14.5rem_minmax(0,1fr)]">
        <nav aria-label="Sections" className="scrollbar-none flex gap-1 overflow-x-auto border-b border-neutral-200 px-3 py-2 md:min-h-[calc(100dvh-3.8rem)] md:flex-col md:border-r md:border-b-0 md:p-3">
          {sections.map((name) => (
            <a
              key={name}
              href={`#${name}`}
              aria-current={name === section ? "page" : undefined}
              className={cn("flex min-h-11 shrink-0 items-center justify-between gap-3 rounded-lg px-3 text-sm whitespace-nowrap", name === section ? "bg-[rgba(29,78,216,.08)] font-medium text-[#1e40af]" : "text-neutral-700 hover:bg-neutral-100")}
            >
              {SECTIONS[name].title}
              {library && name !== "profile" ? <span className="text-xs text-neutral-600 tabular-nums">{library[name].length}</span> : null}
            </a>
          ))}
        </nav>

        <main className="max-w-4xl px-4 py-6 sm:px-6 md:px-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="max-w-lg">
              <h1 ref={heading} tabIndex={-1} className="text-xl font-semibold tracking-tight outline-none">{info.title}</h1>
              <p className="mt-1 text-sm text-neutral-600">{info.where}</p>
            </div>
            {library && section !== "profile" && items.length > 0 ? (
              <button type="button" onClick={() => setEditing({ item: null })} className={PRIMARY}>Add {info.one}</button>
            ) : null}
          </div>

          <div role="status" className="mt-3 min-h-11 text-sm">
            {notice ? (
              <p className={cn("flex min-h-11 flex-wrap items-center gap-x-4 rounded-lg px-3", notice.bad ? "bg-red-50 text-red-800" : "bg-emerald-50 text-emerald-900")}>
                {notice.text}
                {notice.bad ? null : viewLink}
              </p>
            ) : null}
          </div>

          {failed ? (
            <div role="alert" className="mt-4 rounded-xl border border-neutral-200 px-6 py-12 text-center">
              <p className="font-semibold">Your content did not load</p>
              <p className="mt-1 text-sm text-neutral-600">{failed}</p>
              <button type="button" onClick={load} className={cn(PRIMARY, "mt-4")}>Load again</button>
            </div>
          ) : !library ? (
            <div role="status" className="mt-4 space-y-2">
              <span className="sr-only">Loading</span>
              {Array.from({ length: 6 }, (_, index) => (
                <div key={index} className="h-12 rounded-lg bg-neutral-100 motion-safe:animate-pulse" />
              ))}
            </div>
          ) : section === "profile" ? (
            <div className="mt-2 max-w-xl rounded-xl border border-neutral-200">
              <EntryForm
                key={library.profile[0].version}
                section="profile"
                fields={info.fields}
                initial={library.profile[0].data}
                targets={openTargets}
                onSave={(data) => save(library.profile[0], data)}
                onDirty={(value) => void (dirty.current = value)}
              />
            </div>
          ) : items.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-neutral-300 px-6 py-14 text-center">
              <p className="font-semibold">Nothing here yet</p>
              <p className="mx-auto mt-1 max-w-sm text-sm text-neutral-600">{info.empty}</p>
              <button type="button" onClick={() => setEditing({ item: null })} className={cn(PRIMARY, "mt-4")}>Add {info.one}</button>
            </div>
          ) : (
            <ul className="mt-2 divide-y divide-neutral-200 border-y border-neutral-200">
              {items.map((item, index) => {
                const [name, detail] = rowText(section, item);
                const broken = section === "highlights" && !openTargets.some(({ id }) => id === (item.data as { opens?: string }).opens);
                return (
                  <li key={item.id} className="flex flex-wrap items-center gap-x-2 py-1.5 hover:bg-[rgba(0,0,0,.02)] sm:flex-nowrap">
                    <div className="min-w-0 flex-1 basis-full py-1 sm:basis-auto sm:px-2">
                      <p className="text-sm font-medium">{name}</p>
                      <p className="truncate text-[13px] text-neutral-600">{broken ? <span className="font-medium text-red-700">Hidden, because the page it opens was deleted. Edit it to choose another.</span> : detail}</p>
                    </div>
                    <div className="-ml-3 flex shrink-0 items-center sm:ml-0">
                      <button type="button" aria-label={`Edit ${name}`} onClick={() => setEditing({ item })} className={cn(ROW_BUTTON, "text-[#1d4ed8]")}>Edit</button>
                      <button type="button" aria-label={`Delete ${name}`} onClick={() => { setDeleteProblem(""); setDeleting(item); }} className={cn(ROW_BUTTON, "text-red-700")}>Delete</button>
                      {info.sorted ? null : (
                        <>
                          <button type="button" aria-label={`Move ${name} up`} disabled={index === 0 || busy} onClick={() => move(index, -1)} className={ICON_BUTTON}><Arrow /></button>
                          <button type="button" aria-label={`Move ${name} down`} disabled={index === items.length - 1 || busy} onClick={() => move(index, 1)} className={ICON_BUTTON}><Arrow down /></button>
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </main>
      </div>

      {editing ? (
        <Dialog side label={editing.item ? `Edit ${info.one}` : `Add ${info.one}`} onClose={closeForm}>
          <h2 className="border-b border-neutral-200 px-5 py-4 text-lg font-semibold tracking-tight sm:px-6">{editing.item ? `Edit ${info.one}` : `Add ${info.one}`}</h2>
          <EntryForm
            section={section}
            fields={info.fields}
            initial={(editing.item?.data as Record<string, unknown> | undefined) ?? info.blank}
            targets={openTargets}
            onSave={(data) => save(editing.item, data)}
            onDirty={(value) => void (dirty.current = value)}
            actions={<button type="button" onClick={closeForm} className={QUIET}>Cancel</button>}
          />
        </Dialog>
      ) : null}

      {deleting ? (
        <Dialog label={`Delete ${info.one}`} onClose={() => setDeleting(null)}>
          <div className="p-6">
            <h2 className="text-lg font-semibold tracking-tight">Delete {rowText(section, deleting)[0]}?</h2>
            <p className="mt-1.5 text-sm text-neutral-600">It leaves the resume straight away and cannot be brought back.</p>
            <p role="alert" className="mt-2 text-sm font-medium text-red-700">{deleteProblem}</p>
            <div className="mt-4 flex gap-2.5">
              <button type="button" disabled={busy} onClick={() => remove(deleting)} className={cn(PRIMARY, "bg-red-700 hover:bg-red-800")}>{busy ? "Deleting…" : "Delete"}</button>
              <button type="button" autoFocus onClick={() => setDeleting(null)} className={QUIET}>Keep it</button>
            </div>
          </div>
        </Dialog>
      ) : null}

      {askDiscard ? (
        <Dialog label="Discard changes" onClose={() => setAskDiscard(false)}>
          <div className="p-6">
            <h2 className="text-lg font-semibold tracking-tight">Leave without saving?</h2>
            <p className="mt-1.5 text-sm text-neutral-600">What you typed will be lost.</p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              <button type="button" autoFocus onClick={() => { pending.current = null; setAskDiscard(false); }} className={PRIMARY}>Keep editing</button>
              <button type="button" onClick={discard} className={QUIET}>Leave</button>
            </div>
          </div>
        </Dialog>
      ) : null}

      {signedOut ? <SignIn api={api} again={library !== null} onDone={() => { setSignedOut(false); if (!library) void load(); }} /> : null}
    </div>
  );
}
