# ahzi.tech

Handoff doc for any agent or engineer picking up this repo cold. Everything here is verified against the current source.

## What this is

Public marketing site for Ahzi LLC (Sam's Georgia LLC, S-Corp election) at https://ahzi.tech.

- Repo: `sam-osborne-tech/ahzi-tech` on Sam's personal GitHub (never the Wand identity; pushes as `so-wandai` get 403).
- Deploy: GitHub Pages via `.github/workflows/pages.yml`, triggered by every push to `main`. There is no staging: push equals production about 60 seconds later.
- Custom domain: `public/CNAME` (`ahzi.tech`). DNS lives at Squarespace Domains (Google Cloud DNS nameservers), A records to GitHub Pages, Google Workspace MX/SPF/DKIM/DMARC. Do not touch DNS from this repo.

## Stack and layout

Vite + React 19 + TypeScript + Tailwind 4 (via `@tailwindcss/vite`), with `motion` for reduced-motion-aware hero and Agent Lab state transitions and `react-icons` for the restored platform chip marks.

- `src/App.tsx`: page composition for the header, focused narrative, lead funnel, and scroll progress.
- `src/main.tsx`: hydrates prerendered HTML in the browser and retains a client-render fallback for development.
- `src/entry-server.tsx`: renders the nine canonical routes to HTML during the production build.
- `scripts/prerender.mjs`: injects each server render into its matching Vite HTML entry and removes the temporary server bundle.
- `src/content/site-content.ts`: typed offerings, agent patterns, Agent Lab scenarios, deep use cases, proof, controls, readiness, booking, and CTA routes.
- `src/content/landing-content.ts`: buyer-specific entry content and path mapping for workflow rescue, Salesforce service, field service operations, contract intelligence, revenue operations, and agent evaluation.
- `src/components/agent-lab.tsx`: manual synthetic run trace with scenario tabs, approval policy, human decision branch, evaluation evidence, keyboard navigation, and reduced-motion handling.
- `src/components/agent-catalog.tsx`: accessible business-function filters and detailed buildable agent pattern carousel.
- `src/components/content-carousel.tsx`: named slide picker, finite previous and next controls, deep links, keyboard navigation, touch swipes, and reduced-motion behavior shared by the offerings, agent catalog, and workflow walkthroughs.
- `src/components/hero-headline-carousel.tsx`: six-message homepage H1 carousel with a stable shared frame, direct selectors, pause control, hover and focus pausing, and reduced-motion opt-out.
- `src/components/platform-chips.tsx`: compact implementation-target chips for the ten restored AI, CRM, cloud, and open-model platforms.
- `src/components/marketing-components.tsx`: shared section shells, headings, grids, gradient cards, workflow step flows, use-case flows, proof lists, CTA blocks, and image treatments.
- `src/components/site-sections.tsx`: focused business sections for the promise, productized offerings, deep use cases, public proof, a source-to-release evidence chain, readiness, booking, and conversion.
- `src/components/workflow-diagnostic.tsx`: five-question local readiness assessment. Answers remain in browser memory and are never transmitted.
- `src/index.css`: theme variables, reveal state machine CSS, photo treatment, all custom styling.
- `src/components/`: `scroll-progress.tsx` provides the top progress bar; the header provides section links from 1024px upward; `use-section-reveals.ts` owns the reveal state machine.
- `public/photos/`: self-hosted webp photography. `public/ahzi-social-v2.png` is the OG card, `public/ahzi-logo.png` + `ahzi_logo_source.svg` the logo.

Commands: `npm run test` (Vitest), `npm run build` (tsc, client build, server build, and static prerender), `npm run lint` (ESLint), `npm run preview -- --port 4173 --strictPort` for local preview of `dist/`. Tests, lint, and build must be green before any commit.

## Design system

Calm charcoal foundation with restrained complementary accents in `src/index.css` `:root`. Warm apricot `--action` tokens are reserved for primary calls to action, approval, active headline selection, and invalid-state attention. Mineral teal `--proof` tokens identify evidence, completed steps, platform context, selected system state, and focus visibility. Do not swap these semantic roles or spread either color across every surface. Tonal black and gray surfaces, low-contrast inset highlights, restrained shadow, strong type hierarchy, and product-native evidence flows remain the visual structure. No electric blue, neon, magenta, bright green, glow shadows, rainbow card treatments, or arcade styling. Shared action, proof, line, wash, and border tokens drive all color usage; do not hardcode new interface accents. Content cards over photography use the shared opaque neutral `--photo-card-*` gradients, never a flat color fill or translucent glass surface; grayscale photography stays visible around the card bounds.

## Reveal state machine (do not regress this)

Single mechanism: IntersectionObserver class toggles in `src/components/use-section-reveals.ts`. There is deliberately NO `animation-timeline: view()` anywhere.

- Two observers with hysteresis: entry boundary pulled 15% inside both viewport edges (`enterRootMargin '-15% 0px -15% 0px'`), un-reveal ONLY when a section is fully offscreen plus 15% margin (`exitRootMargin '15% 0px 15% 0px'`). A reset while any part of a section is visible is forbidden.
- Direction-aware: each section records the viewport edge it crossed in `data-reveal-from`; entering from below animates up, re-entering from above animates down.
- Travel is capped inside the section padding budget: 64px for the section body, 32px for cards (`.reveal-pending` rules). Padding is py-28 mobile / lg:py-44 desktop, so transforms can never push pixels into a visible neighbor.
- Transitions and the 80/160/240/320ms child stagger live ONLY on `.reveal-in`; a reset snaps instantly (invisible, since it only happens offscreen).
- `prefers-reduced-motion`: fade-only variant, no travel/blur/scale.
- No-JS and unknown engines: content is visible by default; the hidden state is applied by JS right before observing.

Past defects this design exists to prevent (all shipped and hit by Sam before being fixed):

1. `animation-timeline: view()` left the last sections frozen mid-animation (contact stuck at opacity 0.25, 3px blur) because the document ends before the animation-range completes.
2. One-shot reveals (unobserve after first fire) meant nothing animated on scroll up.
3. Un-revealing at bare viewport exit reset sections while still visible, piling mid-transition content into neighboring sections.
4. Re-revealing at one-pixel entry made scroll-up animation finish before the section was visible, so users saw nothing.

## Content rules

- Concrete claims only: what Ahzi builds, for whom, with what stack, and the proof. No interchangeable consulting phrases ("unlock value", "workflows people actually use", "operating rhythm"). Sam calls that slop and has rejected it once already.
- Never name clients or employers. Engagements are described concretely but anonymously ("a contract-intelligence run over 5,000+ agreements with population-level verification", "AI delivery inside a utility-scale enterprise").
- No em dashes or en dashes anywhere, including site copy, commits, and this file.
- The Agent Lab uses sample records, requires manual progression, and keeps approval and exception branches inspectable. Describe the sample inputs directly; do not add defensive disclaimers about models, customer data, or production execution.
- Core offerings preserve the productized engagement IDs used by focused routes while covering AI transformation engineering, Salesforce and cross-stack systems, custom agent harnesses, agentic engineering enablement, business-specific model and memory systems, document intelligence, and evaluation operations.
- The platform strip contains the recovered ten implementation targets in historical order. It describes systems Ahzi builds with, not a certification or reseller relationship.

## Contact wiring

- Email: built at submit time from protected parts in `src/lib/contact.ts`. `src/components/use-protected-contact.ts` requires a trusted user event plus a 900ms page-settle before `mailto:` fires; synthetic submissions show a retry notice instead. That guard blocking automation is correct behavior, not a bug.
- The lead form validates and prepares a local email draft. Sanitized first-touch campaign source stays in the current browser tab across internal navigation and is added to the local email draft only when the visitor prepares it. The form sends no network request and loads no analytics or third-party form script.
- The readiness diagnostic scores five explicit workflow dimensions in local React state. It can add the derived score, result, and focus items to the local email draft, but it does not include individual answers or send a network request.
- Live scheduling opens the Ahzi Google Calendar appointment schedule from the single booking URL in `src/content/site-content.ts`.
- Marketing CTAs route to section anchors, the lead form, or the booking page. Marketing routes are single-sourced in `src/content/site-content.ts`.

## Focused buyer pages

Vite builds and prerenders nine HTML entry points so GitHub Pages serves each route directly with crawlable content and no single-page fallback:

- `/`: full Ahzi funnel
- `/workflow-rescue/`: one spreadsheet-bound handoff mapped into a governed agent workflow
- `/salesforce-service/`: Salesforce case triage and governed action
- `/field-service-operations/`: work-order and dispatch coordination across field service systems
- `/contract-intelligence/`: source-linked contract data and exception review
- `/revenue-operations/`: source-linked forecast, renewal, territory, and capacity decisions
- `/business-ai-harness/`: business ontology, controlled memory, custom harnessing, and evaluated model adaptation
- `/agentic-engineering-training/`: hands-on agent engineering, evaluation, release, and incident operations
- `/agent-evaluation/`: trace-based evaluation, release gates, and rollback

Each focused page supplies its own canonical URL, social metadata, Service structured data, hero, buyer brief, selected Agent Lab scenario, selected offering, and booking language. Focused pages omit the broad agent catalog, general workflow carousel, and engagement explainer so they keep a shorter buying path. Every prerendered route includes plain internal links to all focused solutions, and the header wordmark links back to the homepage.

## Photography

Current images in `public/photos/` (self-hosted WebP, lazy loaded, explicit width/height, converted to grayscale by `.section-photo`/`.inset-photo` CSS behind a black readability gradient):

- `hero-san-francisco.webp`: backdrop, hero
- `operations-containers.webp`: backdrop, `#offerings`
- `document-archive.webp`: backdrop, `#use-cases`
- `pipeline-circuit.webp`: subdued backdrop, `#agent-lab`
- `enterprise-racks.webp`: backdrop, `#proof`
- `outputs-linotype.webp`: backdrop, `#agent-catalog`
- `first-sprint-blueprints.webp`: backdrop, `#engagement`
- `build-terminal.webp`: inset card, `#engagement`
- `contact-cranes.webp`: backdrop, `#contact`

Sourcing: Unsplash and Pexels block automated access (401/Cloudflare). Openverse (`api.openverse.org/v1/images/?q=...&license=cc0,pdm,by`) works; view every candidate before use, reject anything branded, dated, or cliche (handshakes, robot hands, masked-era shots). Licenses are credited in `README.md` under Photography; keep that section updated. CC BY needs the credit; avoid by-sa/nc/nd.

## Verification protocol (hard requirement)

After every change, on the LIVE deployed site (not just preview):

1. Wheel-cadence scrolling, not `scrollTo` jumps: step in small deltas (about 140px/30ms slow, 700px/16ms flick). Programmatic jumps teleport past intermediate states and have hidden every scroll defect so far.
2. Full page DOWN and back UP at three viewports (about 1024x900, 1440x900, and a narrow mobile width; headless Chrome clamps below 500px wide).
3. Visually inspect frames (read the screenshots, do not just save them). Any overlap, clipped text, blur residue, or a section stuck hidden is a failure.
4. Verify reveals re-fire in BOTH directions (sample `reveal-in` class state and mid-transition opacities per section).
5. Deploy is done only after live validation passes. Wait for the Pages run to complete, confirm the served bundle hash changed, and hard-reload (stale tabs have produced false readings).

Use the Codex in-app Browser plugin for local and production visual verification. Reuse the current tab and session. If it is unavailable, keep implementation and deterministic checks moving, do not open another browser context, and report the pixel-level visual gap.

## History pointers

Recent commit themes, newest first: photography + contact audit (`ab07cf6`), concrete copy rewrite (`9f72b24`), scroll-up pile-up fix (`46d60fb`), scroll-up visibility + spacing + stronger motion (`63d5842`), direction-aware reveals (`243caac`), re-triggerable reveals + customer-outcome hero (`5e7c4ba`), hero overlap fix (`63e1e37`), IntersectionObserver migration (`73932e8`), calm-blue palette (`902cf9e` and `c24fac5`), professional restyle (`4655fba`), initial scroll experience (`2b36e4f`).

If the palette ever changes, regenerate BOTH `public/ahzi-logo.png` (from `ahzi_logo_source.svg`, render at 1024x1024) and `public/ahzi-social-v2.png` (from `ahzi_social_source.svg`, render at 1200x630), or the brand assets drift from the site.
