import { NextResponse, type NextRequest } from "next/server";
import { missingEnv, sessionSecret } from "@/lib/env";
import { verifyToken } from "@/lib/token";

export function proxy(request: NextRequest) {
  const token = request.cookies.get("wow_session")?.value;
  const signedIn = !missingEnv().length && verifyToken(token, sessionSecret());
  if (signedIn) return NextResponse.next();
  return NextResponse.redirect(new URL("/login", request.url));
}

// Only the page itself; API routes check the session on their own.
export const config = { matcher: ["/"] };
