"use client";
import { createClient, type Session } from "@supabase/supabase-js";
import { useEffect, useMemo, useState } from "react";
import { stages, backlog } from "@/lib/model";
const tables = [
  "cases",
  "victims",
  "claims",
  "sources",
  "claim_sources",
  "case_victims",
  "media_assets",
  "media_permissions",
  "evidence_documents",
  "legal_proceedings",
  "accountability_milestones",
  "quotations",
  "corrections",
  "translations",
  "official_findings",
  "institutional_responses",
  "relationships",
  "historical_events",
  "editorial_reviews",
  "audit_logs",
  "review_requests",
  "publications",
];
type Row = Record<string, unknown>;
const readOnly = new Set([
  "audit_logs",
  "editorial_reviews",
  "publications",
  "review_requests",
]);
export function EditorialDesk() {
  const client = useMemo(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
      key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    return url && key ? createClient(url, key) : null;
  }, []);
  const [session, auth] = useState<Session | null>(null),
    [table, choose] = useState("cases"),
    [rows, list] = useState<Row[]>([]),
    [selected, pick] = useState<Row | null>(null),
    [draft, write] = useState("{}"),
    [status, say] = useState(""),
    [note, setNote] = useState(""),
    [refresh, reload] = useState(0),
    [busy, wait] = useState(false),
    [roles, setRoles] = useState<Row>({});
  useEffect(() => {
    if (!client) return;
    const { data } = client.auth.onAuthStateChange((_, s) => auth(s));
    return () => data.subscription.unsubscribe();
  }, [client]);
  useEffect(() => {
    if (!client || !session) {
      setRoles({});
      return;
    }
    let live = true;
    client
      .from("staff_permissions")
      .select("*")
      .eq("user_id", session.user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (live) setRoles(data || {});
      });
    return () => {
      live = false;
    };
  }, [session, client]);
  useEffect(() => {
    let live = true;
    pick(null);
    list([]);
    if (client && session)
      client
        .from(table)
        .select("*")
        .limit(200)
        .then(({ data, error }) => {
          if (live) {
            list(data || []);
            say(error?.message || "");
          }
        });
    return () => {
      live = false;
    };
  }, [table, client, session, refresh]);
  function edit(r: Row | null) {
    pick(r);
    say("");
    const fields = r
      ? Object.fromEntries(
          Object.entries(r).filter(
            ([k]) => !["author_id", "revision", "state"].includes(k),
          ),
        )
      : table === "cases"
        ? {
            id: "",
            title: "",
            date: "",
            era: "Democratic",
            institution: "",
            administration: "",
            category: "",
            body: "",
            url: "",
            source: "",
          }
        : {};
    write(JSON.stringify(fields, null, 2));
  }
  async function action(run: () => Promise<void>) {
    wait(true);
    try {
      await run();
    } catch (e) {
      say(
        e instanceof Error
          ? e.message
          : (e as { message?: string })?.message || "The operation failed.",
      );
    } finally {
      wait(false);
    }
  }
  if (!client)
    return (
      <>
        <div className="screen-note">
          <h2>Editorial connection required</h2>
          <p>
            Staff authentication and private records are available when the
            Supabase connection is configured. This exhibition preview shows the
            research catalogue below.
          </p>
        </div>
        <h2 className="subheading">Research queue</h2>
        {backlog.map((n) => (
          <div className="source-row" key={n}>
            <strong>{n}</strong>
            <span className="entry-meta">Research required</span>
          </div>
        ))}
      </>
    );
  if (!session)
    return (
      <form
        className="formstack"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          action(async () => {
            const { error } = await client.auth.signInWithPassword({
              email: String(f.get("email")),
              password: String(f.get("password")),
            });
            if (error) throw error;
          });
        }}
      >
        <label>
          Staff email
          <input
            className="field"
            type="email"
            autoComplete="username"
            required
            name="email"
          />
        </label>
        <label>
          Password
          <input
            className="field"
            type="password"
            autoComplete="current-password"
            required
            name="password"
          />
        </label>
        <button className="primary" disabled={busy}>
          Sign in
        </button>
        <p role="status">{status}</p>
      </form>
    );
  return (
    <>
      <div className="chipline">
        <span>{session.user.email}</span>
        <button
          className="toolbar-button"
          onClick={() => client.auth.signOut()}
        >
          Sign out
        </button>
      </div>
      {!Object.values(roles).some((v) => v === true) ? (
        <p className="screen-note">This account requires an editorial role.</p>
      ) : (
        <>
          <label className="topic">
            Editorial collection
            <select
              value={table}
              onChange={(e) => {
                choose(e.target.value);
                write("{}");
              }}
            >
              {tables.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <div className="book-layout">
            <section>
              <p className="result-count">{rows.length} records displayed</p>
              {!readOnly.has(table) && Boolean(roles.editor) && (
                <button className="outline" onClick={() => edit(null)}>
                  New record +
                </button>
              )}
              {rows.map((r, i) => (
                <button className="text-button" key={i} onClick={() => edit(r)}>
                  {String(
                    r.title ||
                      r.name ||
                      r.id ||
                      r.record_id ||
                      r.claim_id ||
                      "Record",
                  )}
                </button>
              ))}
            </section>
            <section>
              <form
                className="formstack"
                onSubmit={(e) => {
                  e.preventDefault();
                  action(async () => {
                    const data = JSON.parse(draft);
                    if (
                      !data ||
                      typeof data !== "object" ||
                      Array.isArray(data)
                    )
                      throw Error("Enter a record object.");
                    const { data: changed, error } = selected
                      ? await client
                          .from(table)
                          .update({ ...data, state: "Source identified" })
                          .eq("id", selected.id)
                          .eq("revision", selected.revision)
                          .select("id")
                      : await client.from(table).insert(data).select();
                    if (error) throw error;
                    if (!changed?.length)
                      throw Error("Record changed. Reload before saving.");
                    reload((v) => v + 1);
                    say("Draft saved.");
                  });
                }}
              >
                <label>
                  Record fields
                  <textarea
                    className="field codearea"
                    rows={16}
                    value={draft}
                    readOnly={readOnly.has(table)}
                    onChange={(e) => write(e.target.value)}
                  />
                </label>
                {!readOnly.has(table) && Boolean(roles.editor) && (
                  <button className="outline" disabled={busy}>
                    Save draft
                  </button>
                )}
              </form>
              {selected && "revision" in selected && !readOnly.has(table) && (
                <div className="screen-note">
                  <p>
                    Revision {String(selected.revision)} ·{" "}
                    {String(selected.state)}
                  </p>
                  <label>
                    Review notes
                    <textarea
                      className="field"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                    />
                  </label>
                  <div className="chipline">
                    {[
                      ["editorial", "reviewer"],
                      ["legal", "legal"],
                      ["rights", "rights_reviewer"],
                    ]
                      .filter(([, role]) => roles[role])
                      .map(([kind]) => (
                        <button
                          className="toolbar-button"
                          disabled={busy || !note.trim()}
                          key={kind}
                          onClick={() =>
                            action(async () => {
                              const { error } = await client.rpc(
                                "review_record",
                                {
                                  kind: table,
                                  rid: selected.id,
                                  review_kind: kind,
                                  note,
                                  expected_revision: selected.revision,
                                },
                              );
                              if (error) throw error;
                              say("Review recorded for this revision.");
                            })
                          }
                        >
                          Approve {kind} review
                        </button>
                      ))}
                    {Boolean(roles.reviewer) && (
                      <>
                        <button
                          className="primary"
                          disabled={busy}
                          onClick={() =>
                            action(async () => {
                              const { error } = await client.rpc(
                                "release_record",
                                {
                                  kind: table,
                                  rid: selected.id,
                                  expected_revision: selected.revision,
                                },
                              );
                              if (error) throw error;
                              say("Reviewed edition published.");
                            })
                          }
                        >
                          Publish reviewed revision
                        </button>
                        <button
                          className="toolbar-button"
                          disabled={busy || !note.trim()}
                          onClick={() =>
                            action(async () => {
                              const { error } = await client.rpc(
                                "withdraw_record",
                                { kind: table, rid: selected.id, reason: note },
                              );
                              if (error) throw error;
                              say(
                                "Edition withdrawn. The audit record is retained.",
                              );
                            })
                          }
                        >
                          Withdraw edition
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )}
              {table === "evidence_documents" && Boolean(roles.editor) && (
                <label>
                  Upload a private source document
                  <input
                    type="file"
                    accept=".pdf,.txt,.jpg,.png,.webp"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      action(async () => {
                        if (file.size > 16 * 1024 * 1024)
                          throw Error("Maximum file size is 16 MiB.");
                        const path =
                          session.user.id + "/" + crypto.randomUUID();
                        const { error } = await client.storage
                          .from("unpublished")
                          .upload(path, file);
                        if (error) throw error;
                        const fields = JSON.parse(draft);
                        write(
                          JSON.stringify(
                            { ...fields, private_path: path },
                            null,
                            2,
                          ),
                        );
                        say(
                          "Uploaded privately. Save the document record to attach it.",
                        );
                      });
                    }}
                  />
                </label>
              )}
            </section>
          </div>
        </>
      )}
      <p role="status">{status}</p>
    </>
  );
}
