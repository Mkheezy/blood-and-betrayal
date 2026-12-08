"use client";
export default function GlobalError({ reset }: { reset: () => void }) {
  return (
    <html lang="en">
      <body>
        <h1>The exhibition could not load</h1>
        <button onClick={reset}>Try again</button>
        <a href="/archive">Open archive</a>
      </body>
    </html>
  );
}
