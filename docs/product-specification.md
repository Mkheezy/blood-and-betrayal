# BLOOD & BETRAYAL
## Master Product, Engineering and Creative Specification

**Version:** 2.0  
**Target development agent:** OpenAI Codex  
**Product:** Independent South African investigative archive and interactive documentary  
**Primary tagline:** Money can be recovered. Lives cannot.  
**Secondary tagline:** The human cost of power.

---

# 1. INSTRUCTIONS TO CODEX

Act as a senior creative developer, investigative data engineer, UX architect, documentary storyteller and full-stack software engineer.

Build a production-quality website called Blood & Betrayal.

This must not resemble a generic news website, corporate dashboard, government portal, political party website or conventional NGO landing page.

The experience should combine the qualities of:

- An investigative documentary.
- A digital museum.
- A national memorial.
- An interactive historical archive.
- A public evidence repository.
- An institutional accountability tracker.

Prioritise exceptional visual execution, cinematic animation, storytelling, accessibility, historical accuracy and editorial integrity.

Do not stop at scaffolding. Implement functional pages, interactions, animations, data structures, navigation and responsive layouts.

Do not fabricate historical information, victim identities, quotations, images, court outcomes or allegations.

Where verified information is unavailable, display an honest editorial placeholder.

---

# 2. PRODUCT PHILOSOPHY

Ordinary South Africans are the central subjects of this platform.

Corruption is frequently communicated through abstract financial amounts that fail to convey its human consequences.

Blood & Betrayal reverses that relationship.

Human life is the primary subject. Financial corruption is supporting context.

The platform explores deaths arising from or associated with:

- State violence.
- Police brutality.
- Institutional negligence.
- Whistleblower assassinations.
- Political killings.
- Failures of public healthcare.
- Failures of public infrastructure.
- Failures to protect vulnerable citizens.
- Corruption where a documented human consequence exists.

The archive must differentiate between direct state responsibility, indirect institutional responsibility, private criminal conduct and allegations that remain unproven.

It must preserve human dignity without sanitising verified historical evidence.

The platform is independent of political parties and must apply consistent evidentiary standards across administrations.

---

# 3. HISTORICAL SCOPE

Create two connected historical archives.

## Archive A: Apartheid South Africa

Cover historical repression, discriminatory legislation, state violence, resistance, human rights violations and the struggle for democracy.

Initial research subjects:

- Sharpeville, 1960.
- Soweto uprising, 1976.
- Steve Biko's death in detention, 1977.
- The Cradock Four.
- Apartheid detention and torture.
- Forced removals.
- The states of emergency.
- The Truth and Reconciliation Commission.

## Archive B: Democratic South Africa

Cover documented cases from 1994 onwards.

Organise records by the administration and institution responsible at the relevant time.

Distinguish national government, provincial government, municipalities, police, private companies and individual officials.

Do not attribute every historical event to the government currently in office.

Include the establishment of the Government of National Unity in 2024 as a separate historical administration milestone.

---

# 4. CREATIVE DIRECTION

The website must have a distinctive visual identity.

## Aesthetic

- Cinematic.
- Brutalist.
- Archival.
- Monumental.
- Editorial.
- Historically grounded.
- Photography-led.

## Colour system

- Obsidian: #080808
- Carbon: #151515
- Oxblood: #800F1C
- Deep crimson: #A3212D
- Archival ivory: #E9E2D6
- Concrete grey: #777777
- Paper: #F1EDE5

Use red selectively to identify important evidence, dates and active navigation.

Do not decorate every component with red.

## Typography

Use:

- Anton or an equivalent condensed display typeface.
- Barlow Condensed for oversized headings.
- Inter for accessible body text.
- IBM Plex Mono for evidence references and dates.
- An editorial serif for longer personal stories and testimony.

## Textures

Use subtle photographic grain, scanned paper textures, archival film borders and aged document treatments.

Preserve original documentary photographs without misleading manipulation.

Avoid gradients, excessive rounded cards, generic illustrations and conventional SaaS design patterns.

---

# 5. HOMEPAGE: THE OPENING DOCUMENTARY

The homepage is the flagship experience.

Build it as a series of cinematic chapters.

## Chapter 01 — Introduction

Start with an almost entirely black viewport.

Present the title:

BLOOD  
& BETRAYAL.

Reveal the typography using staggered vertical masks.

Follow with:

“Money can be recovered. Lives cannot.”

Use restrained movement, documentary grain and authentic archival photographs.

The user must retain immediate access to navigation, scrolling and a skip-introduction control.

Do not introduce a mandatory loading sequence.

## Chapter 02 — Before democracy

Present historical apartheid photographs using horizontal image panels.

Allow readers to explore the historical context, dates, institutions and sources.

Include archival photographs of demonstrations, pass laws, resistance, detention, funerals and everyday life under apartheid.

Each photograph must have an accurate caption and credit.

## Chapter 03 — The democratic transition

Transition into documented imagery of South Africa's first democratic election in 1994.

Introduce the constitutional commitments to:

- Human dignity.
- Equality.
- Life.
- Freedom and security of the person.
- Accountability.
- Peaceful assembly.
- Access to information.

Allow visitors to open the relevant constitutional provisions without leaving the experience.

## Chapter 04 — After 1994

Transition from the historical archive into documented post-apartheid investigations.

Introduce Marikana, Babita Deokaran, Life Esidimeni and other verified cases.

Historical transitions must preserve the chronology and distinguish the different political, legal and institutional contexts.

## Chapter 05 — The people

Introduce the memorial wall.

Display authorised portraits, names, occupations and dates.

Give visitors the ability to open individual stories.

Do not use a generic aggregate death toll spanning unrelated incidents.

## Chapter 06 — The public record

Introduce the accountability tracker.

Display verified investigation, prosecution, inquest and disciplinary milestones.

Show the most recent confirmed update for each case.

## Chapter 07 — Explore further

Provide direct access to:

- The complete archive.
- The memorial.
- Historical comparisons.
- The evidence room.
- The institutional network.
- Constitutional rights.
- Public accountability resources.

---

# 6. THE WALL OF NAMES

Route: `/memorial`

Create a visually monumental, interactive digital memorial.

The wall should resemble a permanent museum installation rather than a collection of ordinary website cards.

## Visual behaviour

- Responsive portrait mosaic.
- Slow opacity transitions.
- Staggered image entrances.
- Subtle zoom on selected portraits.
- Smooth expansion into victim profiles.
- Searchable names.
- Filters by case, year and province.

If an authorised photograph is unavailable, use the person's name and a neutral typographic placeholder.

Never generate artificial portraits of real victims.

## Individual profile

Each profile should include, where verified and appropriate:

- Full name.
- Photograph.
- Age.
- Occupation.
- Personal history.
- Family testimony.
- Date of death.
- Relevant investigation.
- Sources.
- Image attribution.

Family information must be consent-based or appropriately sourced from the public record.

The design must preserve the individuality and dignity of each person.

---

# 7. THE HISTORICAL COMPARISON EXPERIENCE

Route: `/then-and-now`

Create an interactive exhibition comparing documented experiences under apartheid with institutional failures during democratic South Africa.

The objective is historical inquiry.

Do not imply that two events are legally or politically identical merely because they share visual similarities.

## Comparison subjects

- Police conduct.
- Treatment of protesters.
- State detention.
- Freedom of expression.
- Protection of whistleblowers.
- Public accountability mechanisms.
- Access to justice.
- Constitutional protections.
- Institutional responses following deaths.

## Interface

Use a split-screen layout:

LEFT: Historical apartheid archive.

RIGHT: Democratic-era archive.

Each side includes:

- Verified photograph.
- Historical date.
- Event description.
- Relevant law.
- Institutional context.
- Available legal findings.
- Source links.

Allow users to drag a comparison divider.

Animate the movement between archives with smooth transitions.

On mobile, replace the horizontal comparison with stacked historical chapters.

## Featured comparison

Sharpeville and Marikana.

Present documented commonalities and differences, including the nature of the protests, governing legal frameworks, institutional responses and subsequent accountability mechanisms.

Do not fabricate equivalent camera angles or recreate historical scenes using AI.

---

# 8. THE MANDELA QUOTATION EXHIBIT

Create a permanent historical quotation component.

Use the following version, attributed to contemporary reporting on the September 1993 COSATU special congress:

“If an ANC government does not deliver the goods, you must do what you did to the apartheid regime.”

Attribution:

Nelson Mandela, as reported by Green Left, September 1993.

Include a visible link to the original reporting.

Also include a provenance note explaining that the popular alternative wording circulating online has not been independently authenticated through an original recording.

Sources:

- https://www.greenleft.org.au/1993/119/south-african-unions-democracy-more-elections
- https://africacheck.org/fact-checks/spotchecks/were-these-words-about-apartheid-and-anc-uttered-mandela

Do not represent the disputed wording as an authenticated transcript.

Do not fabricate a recording or generate Mandela's voice.

---

# 9. THE INVESTIGATION PAGES

Route: `/cases/[slug]`

Every case must function as a standalone interactive documentary.

## Standard chapter structure

1. The individual or affected community.
2. Their life and historical circumstances.
3. What the public record establishes.
4. Relevant institutional responsibilities.
5. Documented warnings and decisions.
6. Official investigations and findings.
7. Criminal, civil and disciplinary proceedings.
8. Responses from implicated institutions or individuals.
9. Unresolved questions.
10. Latest verified developments.
11. Complete evidence repository.

## Page behaviour

- Full-width archival photography.
- Scroll-linked typography.
- Pinned documentary chapters.
- Document zooming.
- Interactive source annotations.
- Expandable testimony.
- Reading progress indicator.
- Contextual links between investigations.
- Optional audio and documentary video.
- Persistent access to the case's source library.

Never reconstruct attack movements, perpetrator positioning, attack sequences or other operational details of mass-casualty incidents.

Concentrate on the victims, institutional context, evidence and accountability.

---

# 10. DISTURBING HISTORICAL MATERIAL

Do not artificially sanitise authentic historical records.

Graphic documentary photographs may be included where their publication has legitimate historical or evidentiary value and appropriate rights clearance.

Such material must be placed behind a clear, user-controlled reveal.

Requirements:

- Provide a concise content warning.
- Default to non-graphic preview images.
- Allow users to reveal or hide sensitive photographs.
- Do not autoplay disturbing footage.
- Do not use graphic images in unsolicited previews.
- Do not use simulated blood splatter or fabricated injuries.
- Preserve accurate dates, captions and provenance.
- Respect victim dignity and family privacy.
- Provide a mechanism for requesting image review or removal.

The visual intensity must come from authentic documentation rather than manipulated suffering.

---

# 11. THE ACCOUNTABILITY CLOCK

Route: `/accountability`

Create a system of live counters linked to documented legal milestones.

Examples:

- Time elapsed since a commission published its findings.
- Time elapsed since a prosecution decision was announced.
- Time elapsed since the last verified public update.
- Time elapsed since an investigation commenced.

Calculate elapsed time using actual dates.

Use South African local time where relevant.

Each clock must specify exactly what it measures.

If a case is resolved, update or stop the relevant counter.

Do not imply that nobody has taken action merely because the platform has not obtained a new public update.

## Accountability categories

Track independently:

- Investigation.
- Arrest.
- Criminal charge.
- Prosecution.
- Inquest.
- Conviction.
- Acquittal.
- Appeal.
- Civil compensation.
- Disciplinary action.
- Resignation.
- Dismissal.
- Institutional reform.

Do not collapse these into a single guilty/not-guilty status.

---

# 12. THE EVIDENCE ROOM

Route: `/evidence`

Build a searchable investigative research environment.

The evidence room should visually resemble a high-quality digital archive.

Include:

- Court judgments.
- Commission findings.
- Parliamentary records.
- Official statements.
- Public investigative reports.
- Documentary footage.
- Historical photographs.
- Credible investigative journalism.
- Authorised victim testimony.

## Document interactions

- Full-screen document viewer.
- Search within documents.
- Page navigation.
- Highlighted relevant passages.
- Source metadata.
- Publication and retrieval dates.
- External original-source links.
- Download where legally permitted.

A reader must be able to move from a material factual claim to its supporting source in no more than two interactions.

---

# 13. THE INSTITUTIONAL NETWORK

Route: `/network`

Create an interactive graph showing documented relationships between cases and institutions.

Use React Flow or D3.js.

Node categories:

- Cases.
- Government departments.
- Public institutions.
- Private companies.
- Public officials.
- Investigative agencies.
- Courts.
- Commissions.
- Documented decisions.

Each edge must have:

- Relationship type.
- Date or date range.
- Description.
- Source.
- Verification status.
- Relevant legal context.

Clicking a node opens a contextual evidence panel.

Distinguish documented institutional relationships from allegations.

An association between two people or institutions must never be represented as proof of a criminal conspiracy.

---

# 14. THE MAP OF SOUTH AFRICA

Route: `/map`

Build an interactive national map using MapLibre GL.

Allow readers to discover cases geographically.

Filters:

- Province.
- Municipality.
- Year.
- Case category.
- Relevant institution.
- Accountability status.

Clicking a geographic marker opens the related case.

Do not publish private residential addresses, sensitive witness locations or operational crime-scene reconstructions.

Support a lightweight list alternative for users with limited bandwidth.

---

# 15. INITIAL CASE RESEARCH CATALOGUE

Research the following subjects before publishing them.

## Police violence and institutional responsibility

- Marikana.
- Andries Tatane.
- Collins Khosa.
- Nathaniel Julies.
- Mthokozisi Ntumba.

## Whistleblowers and political killings

- Babita Deokaran.
- Sindiso Magaqa.
- Jimmy Mohlala.
- Moss Phakoe.
- Fikile Ntshangase.
- Sikhosiphi Rhadebe.
- Documented killings of Abahlali baseMjondolo activists.

## Institutional negligence

- Life Esidimeni.
- Michael Komape.
- Enock Mpianzi.
- Lily Mine disaster.

## Broader historical research

- Political violence in KwaZulu-Natal.
- The Moerane Commission.
- Municipal accountability failures.
- Documented failures to protect whistleblowers.

These are research candidates, not predetermined findings.

Some cases may involve private actors, disputed motives or negligence rather than corruption.

Codex must not assume a causal connection without supporting evidence.

---

# 16. FACT-CHECKING ENGINE

This is a mandatory product feature.

Every material historical or legal claim must be stored as a separately verifiable record.

## Source hierarchy

Tier 1:

- Court judgments.
- Statutes.
- Official commission reports.
- Authenticated transcripts.
- Official public records.

Tier 2:

- Independent investigative journalism.
- Credible human rights organisations.
- Academic research.
- Established historical archives.

Tier 3:

- Properly attributed interviews.
- Witness statements.
- Public statements by interested parties.

Unverified social media content must not establish a fact.

## Verification workflow

1. Identify the original claim.
2. Locate the strongest available primary source.
3. Obtain independent corroboration wherever practicable.
4. Record the event date separately from the publication date.
5. Identify conflicting accounts.
6. Verify names, occupations and institutional roles.
7. Check subsequent legal developments.
8. Record the last verification date.
9. Submit serious allegations for human editorial review.
10. Publish only approved material.

Implement editorial states:

- Research required.
- Source identified.
- Corroboration required.
- Fact-checked.
- Legal review required.
- Approved.
- Published.
- Correction required.
- Archived.

AI-generated research must never automatically become published historical content.

---

# 17. INITIAL VERIFIED SOURCE LIBRARY

Seed the source database with these starting points.

## Marikana

Official commission archive:

https://www.justice.gov.za/comm-rk/index.html

Use the Farlam Commission report, subsequent judgments, prosecution announcements and statements from the families' legal representatives.

Correctly distinguish the principal massacre from the related preceding incidents.

## Babita Deokaran

Special Investigating Unit:

https://www.siu.org.za/siu-welcomes-sentencing-of-six-men-linked-to-the-murder-of-babita-deokaran/

Six men were sentenced in August 2023.

Do not imply that nobody was prosecuted.

Research subsequent investigations into those alleged to have commissioned the murder before publishing the current status.

## Life Esidimeni

National Prosecuting Authority:

https://www.npa.gov.za/media/outcome-life-esidimeni-tragedy-inquest-and-decision-prosecute

The NPA announced its decision to institute prosecutions on 21 April 2026.

Do not misrepresent a decision to prosecute as a conviction.

## Apartheid history

Truth and Reconciliation Commission:

https://justice.gov.za/trc/

South African History Online:

https://sahistory.org.za/

Apartheid Museum:

https://www.apartheidmuseum.org/

## Constitutional rights

https://www.gov.za/documents/constitution/chapter-2-bill-rights

## Historical administrations

https://presidency.gov.za/statement-president-cyril-ramaphosa-appointment-members-national-executive

All source links must be revalidated during implementation.

---

# 18. IMAGE AND MEDIA RESEARCH

Build an asset management system for documentary photography.

Potential archives:

- South African History Online.
- National Archives of South Africa.
- Apartheid Museum.
- Nelson Mandela Foundation.
- Wits Historical Papers Research Archive.
- Truth and Reconciliation Commission.
- Licensed newspaper archives.
- Documentary filmmakers.
- Authorised family collections.

Each asset must store:

- Photographer.
- Copyright holder.
- Original source.
- Original caption.
- Event date.
- Location where appropriate.
- Subjects.
- Usage licence.
- Consent status where relevant.
- Sensitive-content classification.
- Alternative text.
- Editorial approval status.

Public availability does not imply permission to republish.

Do not hotlink copyrighted photographs without permission.

Where rights have not been cleared, provide a source link or explicitly labelled placeholder.

---

# 19. ANIMATION SYSTEM

Animation must be a core feature, not an afterthought.

Use GSAP with ScrollTrigger for complex documentary sequences and Motion for interface transitions.

## Required animation primitives

- Typography masking.
- Staggered character and line reveals.
- Scroll-linked image transitions.
- Pinned storytelling chapters.
- Image parallax.
- Horizontal gallery movement.
- Shared-layout transitions.
- Smooth contextual panel expansion.
- Document reveal.
- Animated map markers.
- Relationship graph transitions.
- Live counter updates.
- Cross-page view transitions.
- Subtle archival film grain.

## Animation timing

- Micro-interactions: 120–220ms.
- Interface transitions: 250–450ms.
- Editorial reveals: 500–900ms.
- Major chapter transitions: 800–1,400ms.

Use natural easing and consistent motion tokens.

Do not animate everything simultaneously.

## Accessibility

Support prefers-reduced-motion.

All content must remain available without animation or JavaScript-enhanced scrolling.

Do not use scroll traps, forced viewing durations, infinite outrage feeds, deceptive controls or interfaces that obstruct leaving the website.

Engagement must come from the quality of the content and the freedom to investigate further.

---

# 20. AUDIO DESIGN

Optional audio may enhance selected documentary chapters.

Potential content:

- Authenticated archival speeches.
- Family interviews.
- Public testimony.
- Historical broadcasts.
- Environmental recordings.

Audio must be opt-in.

Include:

- Visible playback controls.
- Captions.
- Transcripts.
- Source attribution.
- Volume controls.
- Global mute.

Do not synthesise the voices of historical figures or victims.

Do not use artificial screams, gunshots or heartbeat effects to manipulate emotional responses.

---

# 21. CONSTITUTIONAL ACCOUNTABILITY RESOURCES

Route: `/your-rights`

Create an accessible civic education section.

Explain:

- The right to life.
- Human dignity.
- Equality.
- Freedom of expression.
- Peaceful and unarmed assembly.
- The right to petition.
- Access to information.
- Just administrative action.
- Judicial review.
- Independent oversight institutions.

Provide verified links to:

- Parliament.
- The Public Protector.
- IPID.
- The NPA.
- The SIU.
- Relevant human rights organisations.
- Public-interest legal organisations.
- PAIA request resources.

Explain lawful mechanisms available to citizens without prescribing political affiliations or voting choices.

Support peaceful civic participation and independent decision-making.

---

# 22. TECHNICAL STACK

Use:

## Application

- Next.js App Router.
- TypeScript in strict mode.
- React.
- Tailwind CSS.

## Animation

- GSAP.
- ScrollTrigger.
- Motion.
- CSS transitions.
- Native View Transitions where supported.

## Visualisation

- D3.js.
- React Flow.
- MapLibre GL.

## Data and storage

- Supabase.
- PostgreSQL.
- Supabase Auth.
- Row-level security.
- Private object storage for unpublished material.
- Public CDN storage for approved assets.

## Content

- MDX for long-form documentary chapters.
- Database-driven structured case records.
- PostgreSQL full-text search.

## Testing

- Vitest.
- React Testing Library.
- Playwright.
- Axe accessibility testing.

## Deployment

- Vercel.
- Automated GitHub Actions.
- Preview deployments.
- Environment validation.
- Error monitoring.
- Automated database backups.

Confirm current stable package versions before installation.

---

# 23. APPLICATION ROUTES

Implement the following routes:

- `/`
- `/archive`
- `/cases/[slug]`
- `/memorial`
- `/memorial/[slug]`
- `/then-and-now`
- `/history`
- `/timeline`
- `/accountability`
- `/evidence`
- `/evidence/[id]`
- `/network`
- `/map`
- `/your-rights`
- `/methodology`
- `/corrections`
- `/about`
- `/contact`
- `/admin`

The public archive must remain accessible without account registration.

---

# 24. DATABASE ARCHITECTURE

Create relational tables for:

- cases
- victims
- case_victims
- administrations
- institutions
- individuals
- institutional_roles
- historical_events
- claims
- sources
- claim_sources
- evidence_documents
- media_assets
- media_permissions
- relationships
- legal_proceedings
- official_findings
- accountability_milestones
- institutional_responses
- quotations
- editorial_reviews
- corrections
- translations
- audit_logs

Every published claim requires at least one supporting source.

Every published media asset requires an approved rights status.

All allegations must have explicit attribution.

Ensure that relationships, allegations, findings, charges and convictions are independently modelled.

---

# 25. EDITORIAL DASHBOARD

Create a secure administrative environment.

Features:

- Create and edit investigations.
- Manage victim profiles.
- Upload source documents.
- Annotate source passages.
- Manage photographic rights.
- Maintain legal proceedings.
- Review historical quotations.
- Schedule verification reviews.
- Publish corrections.
- Track editorial approvals.
- Inspect revision history.
- Manage translations.

Require separate review permissions for serious allegations and sensitive imagery.

Maintain a permanent audit trail.

Never automatically publish anonymous submissions.

---

# 26. MULTILINGUAL SUPPORT

Design the architecture for:

- English.
- isiZulu.
- isiXhosa.
- Sesotho.
- Setswana.
- Afrikaans.

Launch with English if necessary.

Support human-reviewed translations as the archive expands.

Do not target political content differently according to a visitor's race, ethnicity or inferred political beliefs.

---

# 27. PERFORMANCE AND ACCESSIBILITY

The experience must work for ordinary South Africans using affordable smartphones and limited mobile data.

Requirements:

- Responsive from 320px upwards.
- Server-rendered primary content.
- Optimised image delivery.
- AVIF and WebP where suitable.
- Lazy-loaded media.
- No automatic video downloads.
- Optional low-data mode.
- Reduced-motion mode.
- Keyboard navigation.
- Screen-reader accessibility.
- Accessible colour contrast.
- Captions and transcripts.
- WCAG 2.2 AA target.

Target Core Web Vitals:

- LCP below 2.5 seconds.
- INP below 200 milliseconds.
- CLS below 0.1.

Keep heavy visualisation libraries outside the initial homepage bundle where possible.

---

# 28. LEGAL AND SECURITY REQUIREMENTS

Address:

- POPIA.
- Copyright.
- Defamation.
- Privacy.
- Protection of minors.
- Protection of witnesses.
- Presumption of innocence.
- Right of reply.
- Accurate publication of legal outcomes.

Do not store unnecessary personal information.

Do not expose unpublished testimony or sensitive documents through public storage buckets.

Implement input sanitisation, rate limiting, access controls, secure headers and administrative audit logs.

Publish a transparent corrections policy.

Obtain qualified South African legal review before launching serious allegations or graphic material.

---

# 29. IMPLEMENTATION ROADMAP

## Phase 1 — Foundation

Build application architecture, design tokens, typography, responsive navigation, database migrations and editorial workflows.

## Phase 2 — Flagship experience

Build the animated homepage, historical comparison exhibit, memorial wall and documentary investigation template.

## Phase 3 — Verified case content

Research and prepare:

- Marikana.
- Babita Deokaran.
- Life Esidimeni.
- Sharpeville.
- Andries Tatane.

Use clearly labelled research placeholders until sufficient evidence and media rights are available.

## Phase 4 — Interactive archive

Implement the timeline, evidence room, institutional graph, map and accountability tracker.

## Phase 5 — Production hardening

Implement accessibility, performance optimisation, security, legal review, corrections workflow and automated tests.

---

# 30. REQUIRED ENGINEERING DELIVERABLES

Produce:

- Complete runnable application.
- README.md.
- AGENTS.md.
- Architecture documentation.
- Database migrations.
- Seed data.
- Source registry.
- Media rights registry.
- Editorial methodology.
- Environment variable template.
- Unit and integration tests.
- End-to-end tests.
- Deployment configuration.
- Research backlog.
- Outstanding verification report.

The README must include exact local installation, database setup, development, testing and deployment instructions.

If external research, media licences or credentials are unavailable, document the blocker and continue implementing everything that can be completed without fabricating data.

---

# 31. ACCEPTANCE CRITERIA

The initial product is acceptable only when:

- The homepage feels like an interactive documentary.
- All major pages are functional.
- Animations are intentional and responsive.
- The memorial wall supports individual profiles.
- Historical comparisons are sourced and contextualised.
- Every published factual claim links to evidence.
- Allegations are distinguished from convictions.
- Sensitive imagery is user-controlled.
- Photographic rights are documented.
- Accountability records reflect verified legal outcomes.
- The site is usable on mobile and low-bandwidth connections.
- Reduced-motion and accessibility controls work.
- The editorial team can independently correct and update records.

---

# 32. FINAL DEVELOPMENT DIRECTIVE

Build Blood & Betrayal as an enduring, independent public record.

Make it visually exceptional.

Make it historically literate.

Make the evidence accessible.

Give ordinary South Africans their names, their stories and their dignity.

The measure of the product is not the amount of outrage it generates, but whether readers leave better informed about what happened, what the evidence establishes, and what remains unresolved.

Money can be recovered.

Lives cannot.