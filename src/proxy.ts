import { jwtVerify } from "jose";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  const token = request.cookies.get("sessao")?.value;
  const segredo = process.env.SESSION_SECRET;

  if (token && segredo) {
    try {
      await jwtVerify(token, new TextEncoder().encode(segredo), { algorithms: ["HS256"] });
      return NextResponse.next();
    } catch {
    }
  }

  return NextResponse.redirect(new URL("/login", request.url));
}

export const config = {
  matcher: ["/home/:path*", "/agendamentos/:path*", "/calendario/:path*", "/historico/:path*"],
};