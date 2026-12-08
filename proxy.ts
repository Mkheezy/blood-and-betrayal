import { NextRequest, NextResponse } from "next/server";
export function proxy(req: NextRequest) {
  if (
    req.cookies.get("bb-data")?.value === "low" ||
    req.headers.get("Save-Data") === "on"
  ) {
    const url = req.nextUrl.clone();
    url.pathname = url.pathname.replace("/media/", "/media-lite/");
    const response = NextResponse.rewrite(url);
    response.headers.set("Vary", "Cookie, Save-Data");
    response.headers.set("Cache-Control", "private, max-age=0");
    return response;
  }
  const res = NextResponse.next();
  res.headers.set("Vary", "Cookie, Save-Data");
  return res;
}
export const config = { matcher: "/media/:file*.webp" };
