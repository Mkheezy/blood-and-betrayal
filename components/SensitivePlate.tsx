"use client";
import { useState } from "react";
export function SensitivePlate({
  src,
  alt,
  warning,
}: {
  src: string;
  alt: string;
  warning?: string;
}) {
  const [reveal, show] = useState(false);
  return (
    <div>
      {warning && (
        <div className="screen-note">
          <p>{warning}</p>
          <button
            className="outline"
            aria-expanded={reveal}
            onClick={() => show(!reveal)}
          >
            {reveal ? "Hide photograph" : "Reveal photograph"}
          </button>
        </div>
      )}
      {(!warning || reveal) && <img src={src} alt={alt} loading="lazy" />}
    </div>
  );
}
