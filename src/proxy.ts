import { NextResponse } from "next/server";
import { demoMode } from "./lib/demo";

/** Security headers, decided at run time. Only a public demo may be framed, and only by Vibe96. */
export function proxy() {
  const response = NextResponse.next();
  const demo = demoMode();
  const ancestors = demo ? "'self' https://vibe96.com https://www.vibe96.com" : "'none'";
  response.headers.set("Content-Security-Policy", `frame-ancestors ${ancestors}; base-uri 'self'; object-src 'none'; form-action 'self'`);
  if (!demo) response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "same-origin");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  return response;
}
