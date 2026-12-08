import { readFile, writeFile } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { records, people, photos } from "../lib/catalog.js";
const curl = promisify(execFile),
  history = JSON.parse(await readFile("docs/source-checks.json", "utf8"));
const urls = [
  ...new Set([
    ...history.map((s) => s.url),
    ...records.map((r) => r.url),
    ...people.map((p) => p.url),
    ...Object.values(photos).map((p) => p.source),
  ]),
];
const rows = [];
for (let i = 0; i < urls.length; i += 6) {
  rows.push(
    ...(await Promise.all(
      urls.slice(i, i + 6).map(async (url) => {
        let status = "000";
        try {
          const p = await curl("curl", [
            "-L",
            "-sS",
            "--max-time",
            "25",
            "-o",
            "/dev/null",
            "-w",
            "%{http_code}",
            url,
          ]);
          status = p.stdout;
        } catch {}
        return { url, http: status, checked_at: new Date().toISOString() };
      }),
    )),
  );
}
await writeFile(
  "docs/source-checks.json",
  JSON.stringify(rows, null, 2) + "\n",
);
