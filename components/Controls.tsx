"use client";
import { useRef, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Brand, Icon } from "./Shared";
import { routes } from "@/lib/model";
export function Controls() {
  const path = usePathname(),
    dlg = useRef<HTMLDialogElement>(null);
  const [still, setStill] = useState(false),
    [light, setLight] = useState(false);
  useEffect(() => {
    setStill(document.documentElement.dataset.motion === "off");
    setLight(document.documentElement.dataset.data === "low");
  }, []);
  function change(key: "motion" | "data", value: string) {
    document.documentElement.dataset[key] = value;
    if (key === "data")
      document.cookie =
        "bb-data=" + value + "; Path=/; Max-Age=31536000; SameSite=Lax";
    try {
      localStorage.setItem("bb-" + key, value);
    } catch {}
    window.dispatchEvent(new Event("exhibit-preferences"));
  }
  return (
    <header>
      <Brand />
      <nav aria-label="Primary">
        {routes.slice(0, 5).map(([p, n]) => (
          <a href={p} key={p} aria-current={path === p ? "page" : undefined}>
            {n}
          </a>
        ))}
      </nav>
      <div className="utilities">
        <a href="/archive#search" aria-label="Search archive">
          <Icon name="search" />
        </a>
        <button
          aria-label="Open exhibition menu"
          onClick={() => dlg.current?.showModal()}
        >
          <Icon name="menu" />
        </button>
      </div>
      <dialog ref={dlg} aria-labelledby="menu-title">
        <div className="dialog-top">
          <span>Exhibition index</span>
          <button
            autoFocus
            onClick={() => dlg.current?.close()}
            aria-label="Close menu"
          >
            <Icon name="close" />
          </button>
        </div>
        <div className="dialog-content">
          <h2 id="menu-title">Explore the exhibition</h2>
          <div className="preferences">
            <button
              aria-pressed={still}
              onClick={() => {
                change("motion", still ? "on" : "off");
                setStill(!still);
              }}
            >
              Reduced motion · {still ? "on" : "off"}
            </button>
            <button
              aria-pressed={light}
              onClick={() => {
                change("data", light ? "normal" : "low");
                setLight(!light);
              }}
            >
              Low data · {light ? "on" : "off"}
            </button>
          </div>
          {[
            [
              "Visit the museum",
              ["/", "/memorial", "/then-and-now", "/history"],
            ],
            [
              "Follow the evidence",
              [
                "/archive",
                "/evidence",
                "/accountability",
                "/timeline",
                "/network",
                "/map",
                "/your-rights",
              ],
            ],
            [
              "About the archive",
              ["/methodology", "/corrections", "/about", "/contact", "/admin"],
            ],
          ].map(([title, paths]) => (
            <section className="menu-group" key={String(title)}>
              <h3>{title}</h3>
              <div className="link-grid">
                {routes
                  .filter(([p]) => paths.includes(p))
                  .map(([p, n]) => (
                    <a key={p} className="outline" href={p}>
                      {n}
                      <Icon name="arrow" />
                    </a>
                  ))}
              </div>
            </section>
          ))}
        </div>
      </dialog>
    </header>
  );
}
