"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <section className="page">
      <h1>Record temporarily unavailable</h1>
      <p>There was a problem loading this part of the archive.</p>
      <button className="outline" onClick={reset}>
        Try again
      </button>
      <a className="inline-route" href="/">
        Return to the exhibition
      </a>
    </section>
  );
}
