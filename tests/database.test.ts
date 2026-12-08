import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import { beforeAll, afterAll, expect, it } from "vitest";
const db = new PGlite();
const author = "00000000-0000-4000-8000-000000000001",
  reviewer = "00000000-0000-4000-8000-000000000002";
async function user(id: string) {
  await db.exec(
    "reset role;set role authenticated;select set_config('request.jwt.claim.sub','" +
      id +
      "',false)",
  );
}
beforeAll(async () => {
  await db.exec(
    `create role anon;create role authenticated;create role service_role;create schema auth;create table auth.users(id uuid primary key);insert into auth.users values('${author}'),('${reviewer}');create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;grant usage on schema auth to authenticated,anon;create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit integer,allowed_mime_types text[]);create table storage.objects(id bigint,bucket_id text);alter table storage.objects enable row level security;`,
  );
  await db.exec(
    await readFile("supabase/migrations/202612080001_archive.sql", "utf8"),
  );
  await db.exec(await readFile("supabase/seed.sql", "utf8"));
  await db.exec(
    `insert into public.staff_permissions(user_id,editor,reviewer) values('${author}',true,true),('${reviewer}',false,true)`,
  );
});
afterAll(() => db.close());
it("holds seeds privately and enforces independent revision-specific review", async () => {
  await db.exec("set role anon");
  expect((await db.query("select * from publications")).rows).toEqual([]);
  await expect(db.query("select * from cases")).rejects.toThrow();
  await user(author);
  await db.exec(
    "update cases set title='Marikana',state='Fact-checked' where id='marikana'",
  );
  await expect(
    db.exec(
      "select review_record('cases','marikana','editorial','Checked sources',2)",
    ),
  ).rejects.toThrow(/Independent/);
  await user(reviewer);
  await expect(
    db.exec("select release_record('cases','marikana',2)"),
  ).rejects.toThrow(/Missing/);
  await db.exec(
    "select review_record('cases','marikana','editorial','Checked cited edition',2);select release_record('cases','marikana',2)",
  );
  await db.exec("reset role;set role anon");
  expect(
    (await db.query("select * from search_cases('Marikana')")).rows,
  ).toHaveLength(1);
  expect((await db.query("select record_id from publications")).rows).toEqual([
    { record_id: "marikana" },
  ]);
  await user(author);
  await db.exec(
    "update cases set body=body||' Revised.',state='Correction required' where id='marikana'",
  );
  await user(reviewer);
  await expect(
    db.exec("select release_record('cases','marikana',3)"),
  ).rejects.toThrow(/Missing/);
  await db.exec(
    "select withdraw_record('cases','marikana','A correction is pending')",
  );
  expect((await db.query("select record_id from publications")).rows).toEqual(
    [],
  );
});
