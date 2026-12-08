# Architecture

## Exhibition

Next.js App Router renders the primary reading content on the server. React client components enhance filtering, the document reader, map and comparison divider. The application uses strict TypeScript, MDX, Tailwind utilities and local archival typefaces.

The entrance is a single three-dimensional gallery with nineteen bays. Native scroll position sets the camera’s distance down a continuous aisle. A pinned stage, room arrows and a directly addressable room guide share the same position. Three.js loads on demand and renders only on scroll, resize or texture arrival. Static room photographs of the virtual set preserve wayfinding on reduced-motion and low-data devices. The silent pre-rendered camera path supports browsers without WebGL. The museum’s limestone piers, paired staircases, faceted ceiling and suspended rings draw on the light and geometry of I. M. Pei’s atrium at the [Museum of Islamic Art in Doha](https://mia.org.qa/en/about-us/architecture/). The entrance combines a generated image of an empty, fictional building with a separate unaltered documentary print of the Queenstown funeral. Native scrolling carries the visitor through the entrance into the three-dimensional set. Every case opens a complete local reading with section-level citations. Bereavement photographs load only on deliberate reveal. A text edition remains available without JavaScript.

The `scripts/render-museum.mjs` utility records the live camera path into desktop and mobile MP4 files and extracts room stills. Run against a development server with Chromium, ImageMagick and FFmpeg available, for example `CHROMIUM_PATH=/usr/bin/chromium MUSEUM_ORIGIN=http://localhost:3000 node scripts/render-museum.mjs`. The architectural set uses the CC0 [Concrete Floor 02 material from Poly Haven](https://polyhaven.com/a/concrete_floor_02). The rights and credits for each exhibited work appear in the media registry.

The data-saving preference persists in a cookie as well as local storage. The image proxy serves small WebP variants for that preference or the Save-Data request header. The map starts with a D3 geographic index. MapLibre loads on request using a local Natural Earth boundary. React Flow renders institution and administration relationships. Geographic markers are approximate locality centres.

## Edition and workflow

The initial edition, profiles, photo metadata and court milestones are versioned separately from interactive components. Each factual case sentence has a stable claim identifier and a primary source association. The document reader distinguishes editorial annotations from original constitutional text. Link retrieval results are separate from historical verification.

Supabase holds normalized case, people, institution, role, evidence, media, permission, relationship, legal proceeding, correction, review, translation and audit tables. The public projection contains explicitly released snapshots. Updating a draft leaves its last released snapshot intact. Reviews sign a revision and a content packet that includes associated claim sources. Changed evidence invalidates the signature. A withdrawal removes the public snapshot and records the reason.

RLS limits private reads to staff. Draft authors and reviewers have distinct permissions. Publication requires a separate reviewer. Special roles sign sensitive media and serious allegations. Only the release function writes a reviewed public snapshot. Private object URLs and review notes are excluded from release. The approved asset bucket accepts privileged uploads through a controlled production publication process.

## Correspondence

The corrections endpoint validates request size, fields, URL scheme and origin. A server-only HMAC creates a short-lived rate-limit bucket. The database receives the request, never the raw address. Live deployment should preserve Vercel’s trusted forwarding header and protect the origin from direct requests. All submissions remain private. With the inbox disconnected, the form creates a downloadable review request.

## Operational boundaries

The self-contained exhibition and live staff service have distinct data lifecycles. Curated timelines, network edges, quotation exhibits and rights-cleared local photographs are versioned with the application. Review and redeploy these curated exhibits after a source change. Database-backed case and memorial views use published snapshots. The repository includes tests, Vercel configuration and encrypted backup automation.

The optional gallery-wall action uploads the visitor’s already revealed print to the WebGL texture for that room. Stills and film modes use the accessible two-dimensional alcove. Moving rooms removes the print and releases its texture.
