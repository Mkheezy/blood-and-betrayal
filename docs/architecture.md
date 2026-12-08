# Architecture

## Exhibition

Next.js App Router renders the primary reading content on the server. React client components enhance filtering, the document reader, map and comparison divider. The application uses strict TypeScript, MDX, Tailwind utilities and local archival typefaces.

The opening uses real photographic plates, staggered type masks and seven addressable chapter sections. GSAP ScrollTrigger handles scroll-linked imagery and reading progress. Motion supplies interface entrances. Native cross-document view transitions are progressive enhancements. The film reel uses native scrolling and explicit controls. CSS sticky positioning keeps the chapter guide in view without trapping scrolling.

The data-saving preference persists in a cookie as well as local storage. The image proxy serves small WebP variants for that preference or the Save-Data request header. The map starts with a D3 geographic index. MapLibre loads on request using a local Natural Earth boundary. React Flow renders institution and administration relationships. Geographic markers are approximate locality centres.

## Edition and workflow

The initial edition, profiles, photo metadata and court milestones are versioned separately from interactive components. Each factual case sentence has a stable claim identifier and a primary source association. The document reader distinguishes editorial annotations from original constitutional text. Link retrieval results are separate from historical verification.

Supabase holds normalized case, people, institution, role, evidence, media, permission, relationship, legal proceeding, correction, review, translation and audit tables. The public projection contains explicitly released snapshots. Updating a draft leaves its last released snapshot intact. Reviews sign a revision and a content packet that includes associated claim sources. Changed evidence invalidates the signature. A withdrawal removes the public snapshot and records the reason.

RLS limits private reads to staff. Draft authors and reviewers have distinct permissions. Publication requires a separate reviewer. Special roles sign sensitive media and serious allegations. Only the release function writes a reviewed public snapshot. Private object URLs and review notes are excluded from release. The approved asset bucket accepts privileged uploads through a controlled production publication process.

## Correspondence

The corrections endpoint validates request size, fields, URL scheme and origin. A server-only HMAC creates a short-lived rate-limit bucket. The database receives the request, never the raw address. Live deployment should preserve Vercel’s trusted forwarding header and protect the origin from direct requests. All submissions remain private. With the inbox disconnected, the form creates a downloadable review request.

## Operational boundaries

The self-contained exhibition and live staff service have distinct data lifecycles. Curated timelines, network edges, quotation exhibits and rights-cleared local photographs are versioned with the application. Review and redeploy these curated exhibits after a source change. Database-backed case and memorial views use published snapshots. The repository includes tests, Vercel configuration and encrypted backup automation.
