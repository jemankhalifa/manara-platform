import type { NextRequest } from "next/server"
import { NextResponse } from "next/server"

/** Expose pathname to server components (e.g. HeroLcpPreload) without guessing routes. */
export function middleware(request: NextRequest) {
  const response = NextResponse.next()
  response.headers.set("x-pathname", request.nextUrl.pathname)
  return response
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
}
