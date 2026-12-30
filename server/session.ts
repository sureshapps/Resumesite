import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

import { HttpError } from "./http.ts";
import { change, type Saved, type Storage } from "./store.ts";

const DAYS = 7;
const COOKIE = "__Host-resume_admin";
const MIN_PASSWORD = 12;
const TRIES_A_MINUTE = 5;

const digest = (value: string) => createHash("sha256").update(value).digest();

export function checkPassword(password: string | undefined) {
  if (!password || password.length < MIN_PASSWORD) {
    throw new HttpError(503, "not_set_up", `Set an admin password of at least ${MIN_PASSWORD} characters on the server first.`);
  }
  return password;
}

/** The password is part of the fingerprint, so changing it signs every browser out. */
const fingerprint = (token: string, password: string) => digest(`${token}:${password}`).toString("hex");
const cookie = (value: string, maxAge: number) => `${COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;
const sign = (id: string, password: string) => createHmac("sha256", password).update(id).digest("hex");

/** A made-up cookie has a wrong signature, so it is refused without reading the store, which has a monthly limit. */
function readToken(request: Request, password: string) {
  const [, id, signature] = request.headers.get("Cookie")?.match(new RegExp(`(?:^|; )${COOKIE}=([0-9a-f]{64})([0-9a-f]{64})(?:;|$)`)) ?? [];
  return id && signature && timingSafeEqual(Buffer.from(signature), Buffer.from(sign(id, password))) ? id + signature : undefined;
}

// Counts for this copy of the server only. The firewall rule described in the README counts for all of them.
let minute = 0;
const tries = new Map<string, number>();

function countTry(request: Request) {
  const now = Math.floor(Date.now() / 60_000);
  if (now !== minute) tries.clear();
  minute = now;
  const address = request.headers.get("X-Real-IP") ?? "unknown";
  const count = (tries.get(address) ?? 0) + 1;
  tries.set(address, count);
  if (count > TRIES_A_MINUTE) throw new HttpError(429, "too_many_tries", "Too many tries. Wait a minute, then try again.");
}

export async function signIn(request: Request, storage: Storage, password: string, attempt: string) {
  countTry(request);
  if (!timingSafeEqual(digest(attempt), digest(password))) throw new HttpError(401, "wrong_password", "That password is not right.");
  const id = randomBytes(32).toString("hex");
  const token = id + sign(id, password);
  const now = Date.now();
  await change(storage, (saved) => {
    saved.sessions = [...saved.sessions.filter(({ expires }) => expires > now), { hash: fingerprint(token, password), expires: now + DAYS * 86_400_000 }].slice(-20);
  });
  return cookie(token, DAYS * 86_400);
}

export async function signOut(request: Request, storage: Storage, password: string) {
  const token = readToken(request, password);
  if (token) {
    const hash = fingerprint(token, password);
    await change(storage, (saved) => void (saved.sessions = saved.sessions.filter((session) => session.hash !== hash)));
  }
  return cookie("", 0);
}

/** Answers with the check to run on the saved document, so that one read covers the sign-in and the work. */
export function ownerCheck(request: Request, password: string) {
  const token = readToken(request, password);
  if (!token) throw new HttpError(401, "signed_out", "Sign in to make changes.");
  const hash = fingerprint(token, password);
  return ({ sessions }: Saved) => {
    if (!sessions.some((session) => session.hash === hash && session.expires > Date.now())) throw new HttpError(401, "signed_out", "Sign in to make changes.");
  };
}
