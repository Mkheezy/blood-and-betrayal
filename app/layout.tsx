import type { Metadata } from "next";
import "./archive.css";
import "./tour.css";
import "./rooms.css";
export const metadata: Metadata = {
  title: "Blood & Betrayal · A South African virtual museum",
  description:
    "Walk through a South African photographic museum of lives lost after 1994. Enter a room through its photograph and explore the images, personal histories and public record on its walls.",
  icons: "/mark.svg",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-ZA">
      <head>
        <link rel="stylesheet" href="/fonts/fonts.css" />
        <link
          rel="preload"
          as="font"
          href="/fonts/1Ptgg87LROyAm0K0.ttf"
          type="font/ttf"
          crossOrigin="anonymous"
        />
      </head>
      <body>
        <main id="main">{children}</main>
      </body>
    </html>
  );
}
