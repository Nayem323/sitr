import { NextResponse, type NextRequest } from "next/server";
import { COOKIE, verifySession } from "@/lib/session";

const PUBLIC = ["/login", "/setup"];
// Storefront: open to everyone. "/" matches only the home page (see isPublic).
const SHOP = ["/", "/p", "/cart", "/thanks", "/api/images"];

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isPublic = [...PUBLIC, ...SHOP].some((p) => pathname === p || (p !== "/" && pathname.startsWith(p + "/")));
  const session = await verifySession(req.cookies.get(COOKIE)?.value);

  if (!session && !isPublic) {
    if (pathname.startsWith("/api/")) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const url = new URL("/login", req.url);
    if (pathname !== "/") url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  if (session && pathname === "/login") return NextResponse.redirect(new URL("/dashboard", req.url));
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt).*)"],
};
