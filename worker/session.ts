import { HttpError } from "./http";

const DAYS = 7;
const COOKIE = "__Host-resume_admin";
const MIN_PASSWORD = 12;

const digest = (value: string) => crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
const hex = (bytes: ArrayBuffer | Uint8Array<ArrayBuffer>) => [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, "0")).join("");

function password(env: Env) {
  if (!env.ADMIN_PASSWORD || env.ADMIN_PASSWORD.length < MIN_PASSWORD) {
    throw new HttpError(503, "not_set_up", `Set an admin password of at least ${MIN_PASSWORD} characters on the server first.`);
  }
  return env.ADMIN_PASSWORD;
}

/** The password is part of the fingerprint, so changing it signs every browser out. */
const fingerprint = async (token: string, env: Env) => hex(await digest(`${token}:${password(env)}`));
const cookie = (value: string, maxAge: number) => `${COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;
const readToken = (request: Request) => request.headers.get("Cookie")?.match(new RegExp(`(?:^|; )${COOKIE}=([0-9a-f]{64})(?:;|$)`))?.[1];

export async function signIn(request: Request, env: Env, attempt: string) {
  const { success } = await env.SIGN_IN_LIMIT.limit({ key: request.headers.get("CF-Connecting-IP") ?? "unknown" });
  if (!success) throw new HttpError(429, "too_many_tries", "Too many tries. Wait a minute, then try again.");
  const [given, expected] = await Promise.all([digest(attempt), digest(password(env))]);
  if (!crypto.subtle.timingSafeEqual(given, expected)) throw new HttpError(401, "wrong_password", "That password is not right.");

  const token = hex(crypto.getRandomValues(new Uint8Array(32)));
  const now = Date.now();
  await env.DB.batch([
    env.DB.prepare("DELETE FROM sessions WHERE expires_at < ?").bind(now),
    env.DB.prepare("INSERT INTO sessions (token_hash, expires_at) VALUES (?, ?)").bind(await fingerprint(token, env), now + DAYS * 86_400_000),
  ]);
  return cookie(token, DAYS * 86_400);
}

export async function signOut(request: Request, env: Env) {
  const token = readToken(request);
  if (token) await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await fingerprint(token, env)).run();
  return cookie("", 0);
}

export async function requireOwner(request: Request, env: Env) {
  const token = readToken(request);
  const found = token && (await env.DB.prepare("SELECT 1 FROM sessions WHERE token_hash = ? AND expires_at > ?").bind(await fingerprint(token, env), Date.now()).first());
  if (!found) throw new HttpError(401, "signed_out", "Sign in to make changes.");
}
