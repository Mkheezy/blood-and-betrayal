import { createClient } from "@supabase/supabase-js";
import { connection } from "next/server";
import { records, people, type CaseRecord, type Person } from "./model";
async function edition<T>(kind: string, fallback: T[]): Promise<T[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
    key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return fallback;
  await connection();
  const db = createClient(url, key, { auth: { persistSession: false } });
  const { data, error } = await db
    .from("publications")
    .select("content")
    .eq("record_kind", kind)
    .order("record_id");
  if (error) throw new Error("The published catalogue could not be loaded.");
  return data.map((row) => row.content as T);
}
export const publishedCases = () => edition<CaseRecord>("cases", records);
export async function publishedPeople() {
  const data = await edition<Person & { case_id?: string }>("victims", people);
  return data.map((p) => ({
    ...p,
    caseId: p.caseId || p.case_id || "",
    year: p.date?.slice(-4),
  }));
}

export async function searchPublishedCases(
  terms: string,
): Promise<CaseRecord[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    const words = terms.toLowerCase().trim().split(/\s+/);
    return records.filter((record) =>
      words.every((word) =>
        [record.title, record.body, record.institution]
          .join(" ")
          .toLowerCase()
          .includes(word),
      ),
    );
  }
  await connection();
  const db = createClient(url, key, { auth: { persistSession: false } });
  const { data, error } = await db.rpc("search_cases", {
    terms: terms.slice(0, 200),
  });
  if (error) throw new Error("The archive search could not be loaded.");
  return data as CaseRecord[];
}
