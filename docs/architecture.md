# Architecture

## Exhibition

The public entrance is the sole visitor page. Three.js renders a connected hall with a physical camera path, lateral movement and free looking. Wheel, touch, keyboard and floor controls share one continuous position. A raycast identifies the photograph under the pointer. In the main hall it opens a dedicated exhibition chamber, with its own camera and walkable stations. In the chamber it opens an individual reading in a native dialog. Exiting the label restores focus and leaves the camera in place. Legacy URLs redirect to gallery fragments.

`lib/tour.ts` supplies the works, photographic records and sources. The layouts and station readings for the eight rooms are assembled in `lib/topic-rooms.ts` from the case records and `lib/room-plates/`. The building is a virtual set. The wall images are full-frame documentary photographs and a frame from an official commission exhibit. The concrete material comes from [Poly Haven](https://polyhaven.com/a/concrete_floor_02).

Small and desktop viewpoints are captured from the same renderer. Each includes projected photo polygons so the pictures remain selectable without WebGL. The reduced-motion and low-data modes use these stills. Without JavaScript, the server presents the open photographs and expandable summaries on the same page. Regenerate the stills against a production build with Chromium and ImageMagick using `CHROMIUM_PATH=/usr/bin/chromium MUSEUM_ORIGIN=http://localhost:3000 node scripts/render-tour.mjs`. Rebuild after capturing to include the generated geometry.

Hall and room navigation use the same motion controller. Only the visible floor holds a WebGL context, while its parent retains the previous hall camera pose. Visiting a room creates a browser history entry. A direct room bookmark returns to its corresponding hall work. Mobile and desktop room overviews preserve projected artwork hit areas, and each stop also has a photograph or written wall text for visitors who select still viewpoints. Generate these overviews with `CHROMIUM_PATH=/usr/bin/chromium MUSEUM_ORIGIN=http://localhost:3000 node scripts/render-topic-rooms.mjs`, then rebuild.

The three floor collections are assembled in `lib/museum-floors.ts`. The original case and camera identifiers continue to serve floor 1. Each upper floor has a different hall and a pair of rooms from `lib/floors/`. Each pair shares a research question. A station keeps its own sources and a documentary image retains its credit, caption and reuse terms. The visible floor supplies the lift destination, hall photographs and local room numbers. A direct bookmark resolves its floor before the camera starts.

The final room camera position lies beyond the physical doorway. A visitor can approach the opening, turn to it and select it, or follow the walking path through its threshold. Photographs, plaques, lifts and doors have separate interaction targets, with projected regions on the still cameras. Hall plaques open a magnified caption. Room plaques open their sourced wall label. The full HTML reading includes floor directories and links between paired cases.

## Edition and workflow

The initial edition, profiles, photo metadata and court milestones are versioned separately from interactive components. Each factual case sentence has a stable claim identifier and a primary source association. The document reader distinguishes editorial annotations from original constitutional text. Link retrieval results are separate from historical verification.

Supabase holds normalized case, people, institution, role, evidence, media, permission, relationship, legal proceeding, correction, review, translation and audit tables. The public projection contains explicitly released snapshots. Updating a draft leaves its last released snapshot intact. Reviews sign a revision and a content packet that includes associated claim sources. Changed evidence invalidates the signature. A withdrawal removes the public snapshot and records the reason.

RLS limits private reads to staff. Draft authors and reviewers have distinct permissions. Publication requires a separate reviewer. Special roles sign sensitive media and serious allegations. Only the release function writes a reviewed public snapshot. Private object URLs and review notes are excluded from release. The approved asset bucket accepts privileged uploads through a controlled production publication process.

## Correspondence

The corrections endpoint validates request size, fields, URL scheme and origin. A server-only HMAC creates a short-lived rate-limit bucket. The database receives the request, never the raw address. Live deployment should preserve Vercel’s trusted forwarding header and protect the origin from direct requests. All submissions remain private. With the inbox disconnected, the form creates a downloadable review request.

## Operational boundaries

The self-contained exhibition and live staff service have distinct data lifecycles. Curated timelines, network edges, quotation exhibits and rights-cleared local photographs are versioned with the application. Review and redeploy these curated exhibits after a source change. Database-backed case and memorial views use published snapshots. The repository includes tests, Vercel configuration and encrypted backup automation.
