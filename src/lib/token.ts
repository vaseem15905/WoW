import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_DAYS = 90;

const sign = (value: string, secret: string) => createHmac("sha256", secret).update(value).digest("base64url");

/** Constant-time string comparison, independent of length. */
export function safeEqual(a: string, b: string): boolean {
  const hash = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(hash(a), hash(b));
}

export function createToken(secret: string, now = Date.now()): string {
  const expires = String(now + SESSION_DAYS * 86_400_000);
  return `${expires}.${sign(expires, secret)}`;
}

export function verifyToken(token: string | undefined, secret: string, now = Date.now()): boolean {
  if (!token) return false;
  const [expires, signature] = token.split(".");
  if (!expires || !signature) return false;
  return safeEqual(signature, sign(expires, secret)) && Number(expires) > now;
}
