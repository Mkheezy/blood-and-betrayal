# Blood & Betrayal

An independent South African frontend exhibition about individual lives, historical evidence and institutional accountability.

**Money can be recovered. Lives cannot.**

## Run the exhibition

Use Node.js 24 LTS and npm. The exhibition edition works without accounts or API keys. Photographs, typefaces, geographic boundaries and the searchable Bill of Rights text are served locally.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. For a production build, run `npm run build` followed by `npm start`.

The entrance opens a nineteen-room virtual museum. Scroll to walk, use the arrows to change rooms, or choose a destination in the room guide. Enter Marikana at `/#marikana`, Life Esidimeni at `/#life-esidimeni` and Babita Deokaran at `/#babita-deokaran`. Each of the sixteen historical subjects has its own bay and an on-site reading. The room guide shows the entire route. A visitor can reveal a photograph, hang it on the wall and remove it. Moving on clears that choice. Photographs of grief are revealed individually. Reduced-motion and low-data visitors can use room stills and the same controls.

## Explore

- `/museum` indexes sixteen case readings. Each entry includes local source notes and its photographic record where available.
- `/archive`, `/cases/[slug]`, `/history` and `/timeline` present historical and institutional context.
- `/memorial` and `/memorial/[slug]` hold individually sourced biographies.
- `/then-and-now` compares historical and democratic-era records across nine subjects.
- `/evidence` and `/evidence/[id]` contain the source-linked catalogue, full-frame photographic records and document reader.
- `/accountability`, `/network` and `/map` provide legal milestones, institutional relationships and geographic discovery.
- `/your-rights`, `/about`, `/contact`, `/corrections` and `/methodology` explain the public-interest context and editorial process.
- `/admin` provides the authenticated editorial desk when a database is connected.

## Database and staff access

The public preview uses a versioned exhibition edition in `lib/catalog.js`. Supabase adds staff authentication, private source storage, review records, correspondence and approved editions. Case and memorial directories can read released database snapshots. Documentary chapters and curatorial exhibits remain versioned with the application.

1. Install the Supabase CLI and Docker for local development. Run `supabase start` from this directory. The SQL migration and `supabase/seed.sql` initialize a fresh local database.
2. For a new hosted project, run `supabase login`, `supabase link --project-ref YOUR_PROJECT_REF`, then `supabase db push --include-seed`. Apply migrations to a staging project before production.
3. Copy `.env.example` to `.env.local`. Enter the project's URL and public anon key. The server-only service role key and a random `SUBMISSION_HASH_KEY` enable the private corrections inbox. Never put either server secret in a NEXT_PUBLIC variable.
4. In Supabase Auth, invite the staff users. Disable public signups. Grant the appropriate roles in the SQL editor using their real user UUIDs.

```sql
insert into public.staff_permissions(user_id,editor)
values ('AUTHOR_USER_UUID',true);
insert into public.staff_permissions(user_id,reviewer)
values ('INDEPENDENT_REVIEWER_UUID',true);
```

Grant `legal` to qualified legal reviewers and `rights_reviewer` to rights editors. Seeded records enter the private research queue. Before switching a public installation to database mode, prepare and review the initial release. An empty publication table yields an empty database-backed catalogue.

5. Sign in at `/admin`. Open a collection, select or create a record, edit its fields and save the draft. Record identifiers link cases, people, sources and claims. The source-document uploader writes to the private bucket.
6. Attach sources to individual claims, record passage annotations, set a review date and flag allegations or sensitive assets. A second staff account signs the current evidence packet. Publication checks the revision and the required review signatures. Earlier public editions remain stable throughout draft edits.
7. Use a correction record and publish a reviewed replacement, or withdraw a publication with a reason. The audit table retains changes. Human-reviewed translations carry a locale, target identifier and review history.

## Verify

```sh
npm test
npm run build
npx playwright install --with-deps chromium
npm run test:e2e
```

Vitest covers source references, elapsed-time logic, memorial filtering and the publication workflow using an embedded PostgreSQL engine. Playwright exercises routes, responsive controls, the document reader, no-JavaScript reading and axe accessibility checks. With an existing Chromium installation, set `CHROMIUM_PATH`. To test a running production service, set `TEST_BASE_URL`.

Run `npm run registry` and `npm run db:seed` after changing the source edition. Review generated changes before committing.

## Deploy

Import the repository into Vercel, select the Next.js preset, choose Node.js 24 and retain the npm build commands in `vercel.json`. Vercel's Git integration provides branch previews. Leave the database variables empty for the self-contained exhibition. Configure production and preview databases separately when enabling editorial services.

The verification workflow runs on GitHub pushes and pull requests. A scheduled workflow can encrypt a dump of the public database schema using `ARCHIVE_BACKUP_DATABASE_URL` and `ARCHIVE_BACKUP_PASSPHRASE` repository secrets. Use a database role with read access to the archive and a compatible pg_dump client. Retain the passphrase separately. Supabase Auth, storage objects and the rest of the managed database require provider backups and a tested restoration plan.

Runtime error logs record the route pattern and error digest. Deployment health, retention policies, Core Web Vitals and qualified legal sign-off require verification on the production host.

## Editorial and engineering records

- [Full product specification](docs/product-specification.md)
- [Architecture](docs/architecture.md)
- [Editorial methodology](content/methodology.mdx)
- [Source checks](docs/source-checks.json) and [media rights registry](docs/registries/media-rights.json)
- [Research backlog](docs/research-backlog.md) and [outstanding verification](docs/verification.md)
- [Contributor instructions](AGENTS.md)
