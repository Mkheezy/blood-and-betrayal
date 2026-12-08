import type { Metadata } from "next";
import { Controls } from "@/components/Controls";
import { Brand } from "@/components/Shared";
import "./archive.css";
import "./exhibition.css";
import "./museum.css";
import "./gallery.css";
export const metadata: Metadata = {
  title: {
    default: "Blood & Betrayal — The human cost of power",
    template: "%s | Blood & Betrayal",
  },
  description:
    "An independent South African photographic exhibition, memorial and investigative archive.",
  icons: "/mark.svg",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-ZA" suppressHydrationWarning>
      <head>
        <link rel="stylesheet" href="/fonts/fonts.css" />
        <link
          rel="preload"
          as="font"
          href="/fonts/1Ptgg87LROyAm0K0.ttf"
          type="font/ttf"
          crossOrigin="anonymous"
        />
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{const d=document.documentElement.dataset;d.motion=localStorage.getItem('bb-motion')||(matchMedia('(prefers-reduced-motion:reduce)').matches?'off':'on');d.data=localStorage.getItem('bb-data')||(navigator.connection?.saveData?'low':'normal')}catch{}",
          }}
        />
      </head>
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <Controls />
        <main id="main">{children}</main>
        <footer>
          <Brand />
          <p>The human cost of power.</p>
          <a href="/methodology">Editorial method</a>
          <a href="/corrections">Corrections</a>
          <a href="/contact">Contact</a>
        </footer>
      </body>
    </html>
  );
}
