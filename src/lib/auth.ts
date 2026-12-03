// Shared-password gate. Uses only Web Crypto so it runs in middleware (edge) and routes (node).
export const COOKIE = "wpb_session";
export const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

/** Locked on Vercel unless a password is set. Local pm2 stays open when no password is set. */
export function authMode(): "open" | "locked" | "password" {
  if (process.env.APP_PASSWORD) return "password";
  return process.env.VERCEL ? "locked" : "open";
}

const enc = new TextEncoder();

async function hmac(secret: string, msg: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(msg)));
  return Array.from(sig, (b) => b.toString(16).padStart(2, "0")).join("");
}

function secret(): string {
  return (process.env.AUTH_SECRET || "") + "|" + (process.env.APP_PASSWORD || "");
}

export function sessionToken(): Promise<string> {
  return hmac(secret(), "wolf-prompt-builder:session:v1");
}

export function safeEqual(a: string, b: string): boolean {
  const x = enc.encode(a), y = enc.encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

export async function passwordMatches(input: string): Promise<boolean> {
  const pw = process.env.APP_PASSWORD;
  if (!pw) return false;
  // Compare hashes so length differences don't leak.
  return safeEqual(await hmac("cmp", input), await hmac("cmp", pw));
}
