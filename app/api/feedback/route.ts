import { createClient } from "@supabase/supabase-js";
import { createHmac } from "node:crypto";
export async function POST(req: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
    key = process.env.SUPABASE_SERVICE_ROLE_KEY,
    salt = process.env.SUBMISSION_HASH_KEY;
  if (!url || !key || !salt) return new Response(null, { status: 503 });
  if (req.headers.get("origin") !== new URL(req.url).origin)
    return new Response(null, { status: 403 });
  const reader = req.body?.getReader();
  if (!reader) return new Response(null, { status: 400 });
  let size = 0;
  const chunks: Uint8Array[] = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 16000) {
      await reader.cancel();
      return new Response(null, { status: 413 });
    }
    chunks.push(value);
  }
  try {
    const b = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    const fields = ["record", "kind", "details", "source"];
    if (
      !fields.every((f) => typeof b[f] === "string") ||
      !b.record.trim() ||
      b.record.length > 400 ||
      b.details.trim().length < 10 ||
      b.details.length > 4000 ||
      b.source.length > 1200 ||
      (b.source && !/^https?:\/\//i.test(b.source)) ||
      ![
        "Factual correction",
        "Image review or removal",
        "Right of reply",
        "Source submission",
      ].includes(b.kind)
    )
      return new Response(null, { status: 400 });
    const address =
      req.headers.get("x-vercel-forwarded-for")?.split(",")[0] || "shared";
    const bucket = createHmac("sha256", salt)
      .update(new Date().toISOString().slice(0, 10) + "|" + address)
      .digest("hex");
    const db = createClient(url, key, { auth: { persistSession: false } });
    const { error } = await db.rpc("submit_review_request", {
      bucket_key: bucket,
      request_body: Object.fromEntries(fields.map((f) => [f, b[f]])),
    });
    return new Response(null, {
      status: error ? (error.message.includes("rate limit") ? 429 : 503) : 201,
    });
  } catch {
    return new Response(null, { status: 400 });
  }
}
