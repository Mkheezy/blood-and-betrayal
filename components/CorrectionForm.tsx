"use client";
import { useState } from "react";
export function CorrectionForm({
  record = "",
  connected = false,
}: {
  record?: string;
  connected?: boolean;
}) {
  const [status, set] = useState(""),
    [busy, wait] = useState(false);
  return (
    <form
      className="formstack"
      onSubmit={async (e) => {
        e.preventDefault();
        const data = Object.fromEntries(new FormData(e.currentTarget));
        if (!connected) {
          const file = new Blob([JSON.stringify(data, null, 2)], {
              type: "application/json",
            }),
            u = URL.createObjectURL(file);
          const a = document.createElement("a");
          a.href = u;
          a.download = "archive-review-request.json";
          a.click();
          setTimeout(() => URL.revokeObjectURL(u), 3000);
          set(
            "Review request downloaded. Live submission is available when an editorial inbox is connected.",
          );
          return;
        }
        wait(true);
        try {
          const res = await fetch("/api/feedback", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
          });
          set(
            res.ok
              ? "Your request has entered the private editorial review queue."
              : res.status === 429
                ? "Please wait before submitting another request."
                : "Submission failed. Your entries are still available.",
          );
        } catch {
          set(
            "The editorial inbox could not be reached. Your entries are still available.",
          );
        } finally {
          wait(false);
        }
      }}
    >
      <label>
        Record link or identifier
        <input
          className="field"
          name="record"
          required
          maxLength={400}
          defaultValue={record}
        />
      </label>
      <label>
        Request type
        <select name="kind">
          {[
            "Factual correction",
            "Image review or removal",
            "Right of reply",
            "Source submission",
          ].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </label>
      <label>
        Details
        <textarea
          className="field"
          required
          name="details"
          minLength={10}
          maxLength={4000}
        />
      </label>
      <label>
        Supporting source URL (optional)
        <input className="field" type="url" name="source" maxLength={1200} />
      </label>
      <small>
        Include only information needed to identify and review the record. Omit
        private addresses and confidential witness details.
      </small>
      {!connected && (
        <p className="screen-note">
          This preview prepares a review request for download. The live
          editorial inbox requires a connected Supabase project.
        </p>
      )}
      <button className="primary" disabled={busy}>
        {connected ? "Submit for review" : "Download review request"}
      </button>
      <p role="status">{status}</p>
    </form>
  );
}
