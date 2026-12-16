import { createHmac } from "node:crypto";
import { isPattern, W_PATTERN } from "./pattern";

export const unlockPattern = () => process.env.APP_PATTERN || W_PATTERN;

export function missingEnv(): string[] {
  const missing = ["SUPABASE_URL", "SUPABASE_SECRET_KEY"].filter((key) => !process.env[key]);
  if (!isPattern(unlockPattern())) missing.push("APP_PATTERN (4 to 9 different digits from 1 to 9)");
  return missing;
}

/** Changes whenever the pattern or key changes, which signs every device out. */
export function sessionSecret(): string {
  const { SESSION_SECRET, SUPABASE_SECRET_KEY } = process.env;
  if (!SUPABASE_SECRET_KEY) throw new Error("Server is not configured");
  return createHmac("sha256", SESSION_SECRET || SUPABASE_SECRET_KEY).update(unlockPattern()).digest("hex");
}
