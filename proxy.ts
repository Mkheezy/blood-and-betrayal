import { NextRequest, NextResponse } from "next/server";

const oldStops: Record<string, string> = {
  marikana: "marikana",
  "marikana-memorial": "marikana",
  "mgcineni-noki": "marikana",
  esidimeni: "esidimeni",
  "life-esidimeni": "esidimeni",
  "joseph-gumede": "esidimeni",
  "terence-maphea-chaba": "esidimeni",
  "esidimeni-protest": "esidimeni",
  deokaran: "deokaran",
  "babita-deokaran": "deokaran",
  "deokaran-vigil": "deokaran",
  "andries-tatane": "andries-tatane",
  "tatane-briefing": "andries-tatane",
  "fees-must-fall": "fees-must-fall",
  "thembisa-hospital": "thembisa-hospital",
  sharpeville: "sharpeville",
  biko: "biko",
  "mido-macia": "mido-macia",
  "mthokozisi-ntumba": "mthokozisi-ntumba",
  soweto: "fees-must-fall",
};
export function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;
  if (path.startsWith("/media/")) {
    if (
      req.cookies.get("bb-data")?.value === "low" ||
      req.headers.get("Save-Data") === "on"
    ) {
      const url = req.nextUrl.clone();
      url.pathname = path.replace("/media/", "/media-lite/");
      const res = NextResponse.rewrite(url);
      res.headers.set("Vary", "Cookie, Save-Data");
      res.headers.set("Cache-Control", "private, max-age=0");
      return res;
    }
    const res = NextResponse.next();
    res.headers.set("Vary", "Cookie, Save-Data");
    return res;
  }
  if (path.split("/").pop()?.includes(".")) return NextResponse.next();
  const dest = req.nextUrl.clone();
  const slug = path.split("/").filter(Boolean).pop() || "";
  dest.pathname = "/";
  dest.search = "";
  dest.hash = oldStops[slug] || "entrance";
  return NextResponse.redirect(dest, 307);
}
export const config = {
  matcher: [
    "/media/:file*.webp",
    "/about",
    "/accountability",
    "/archive",
    "/contact",
    "/corrections",
    "/history",
    "/map",
    "/methodology",
    "/network",
    "/then-and-now",
    "/timeline",
    "/your-rights",
    "/cases/:path*",
    "/memorial/:path*",
    "/museum/:path*",
    "/evidence/:path*",
  ],
};
