import type { Metadata } from "next";
import "./archive.css";
import "./tour.css";
import "./rooms.css";
export const metadata: Metadata = {
  title: "Blood & Betrayal · A South African virtual museum",
  description:
    "Walk three floors of a South African documentary museum. Explore the lives behind the public record after 1994 and paired exhibitions on police custody and public gatherings across two eras.",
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
