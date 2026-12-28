# ahzi.tech

Handoff notes for anyone picking up this repository cold. Everything here describes the current source.

## What this is

The public website of Ahzi. It sells two things: Salesforce development and custom AI harnesses for businesses. The first screen has to say that in plain words.

- Deploy: GitHub Pages through `.github/workflows/pages.yml` on every push to `main`. There is no staging, so a push to `main` is live about a minute later.
- Domain: `public/CNAME` holds `ahzi.tech`. DNS lives at Squarespace Domains. Do not touch it from this repository.

## Layout

- `src/App.tsx`: the page shell. The home page shows every section. A focused page shows its own points and then keeps to its practice: Salesforce pages show the team, harness pages show the method and Ahzi's own harness.
- `src/content/site-content.ts`: all home page copy, links and the example document in the method section.
- `src/content/landing-content.ts`: the thirteen focused pages. `vite.config.ts` builds one HTML entry for each. The last five are guides, and one of them holds a tool: their points also carry rows, links to the sources and files to copy.
- `src/content/examples/`: the files that the guides show. Run a file again in the program it is for before you change it or what the page says about it.
- `src/content/login-check-content.ts`: the words of the login checker. The tool is `src/components/login-check.tsx`. `src/lib/login-history.ts` reads the file, `src/lib/csv.ts` splits it and `src/lib/login-list.ts` writes the answer.
- `src/content/harness-steps.ts`: the number of steps in each document of Ahzi's own harness. The page draws one mark for each step, so update the counts, the copy and the date together.
- `src/components/`: one file for each section, plus the hooks that drive motion.
- `src/lib/engraving.ts`: draws a surface as parallel engraved lines. The surfaces are the curtain (`surfaces.ts`), the harness on the first screen (`harness.ts`, laid out by `harness-layout.ts`), the cloud (`cloud.ts`), the rings (`rings.ts`) and the globe (`globe.ts`, with the coastlines in `land.ts`). `plates.ts` says how each one is printed, and `clearing.ts` thins the lines out around words.
- `src/lib/run.ts` and `src/lib/turns.ts`: the timetables that keep the drawings and the words beside them in step. `src/lib/motion.ts` is the pause switch.
- `src/styles/`: one plain CSS file for each section. `tokens.css` holds the colours, type and timing.
- `index.html` and the thirteen `<route>/index.html` files: titles, descriptions, social cards and structured data.
- `src/entry-server.tsx` and `scripts/prerender.mjs`: render all fourteen pages to HTML during the build.
- `public/404.html`: the page GitHub Pages serves for an unknown address. It stands alone and uses no script.
- `public/sitemap.xml`: change a page's `lastmod` only when its content changes.

## Design

Near-black pages, off-white words, and pictures cut from light lines the way a banknote is engraved.

- Colour: the tokens in `src/styles/tokens.css` are the owner's own scheme, and every colour comes from them. The drawings read theirs from the same place.
  - The ground is near-black. The middle sections lie on a softer charcoal, with a hairline where the ground changes.
  - Warm apricot (`--action`) is for primary calls to action, approval and other points a person decides, and invalid fields.
  - Mineral teal (`--proof`) is for evidence, step numbers, what the system does by itself, and keyboard focus.
  - Do not swap the two roles or spread either colour across every surface. Salesforce is drawn in teal and harnesses in apricot. The logo, and the harness drawn from it, blend the two.
  - Add no other accent. No electric blue, neon, magenta or bright green.
- Logo: `src/lib/logo.ts` holds its shape and `src/components/ahzi-logo.tsx` draws it in the blended palette: the traces run from apricot at the foot into teal at the rings, and the name is off-white. It is the owner's original logo, traced as a vector. The owner asked for the fifth end and for colours that are easy to see, and the lines are a little bolder for the same reason. Do not redraw it or replace it with set type.
- Type: Newsreader for everything. Only the files that a guide shows use the system’s fixed-width face.
- Pictures: only engravings drawn in code. On the first screen the lines of the logo are the cables of a harness, held by three collars. The cloud stands for Salesforce, the interlaced rings stand for harnesses, and the globe stands for the team. The lights on the globe are an illustration, not addresses. The blend in the logo and in its harness is the only gradient. No photos, stock icons, cards, pills or shadows.
- The curtain behind the first screen is a faint background, in the colour of the hairlines (`--line`). The harness in front of it is what moves and what is looked at.
- Do not add small labels above headings, section numbers, or an italic word inside a headline.

## Motion

- First screen: the cables hang loose, then the collars Rules, Skills and Hooks close around them. After that one example after another runs down its cable. Each collar holds it for a moment while the words beside it say what happened there. The cables give way to the pointer and swing back.
- Practices: signals cross the cloud and the rings light up one after another. The list item beside them lights up in the same moment.
- Team: the globe turns once in 96 seconds. Three lights go from place to place, and a ring spreads where one of them arrives.
- Method: the example document is written step by step as the reader scrolls, from 1024px wide.
- Step marks: written as they scroll into view, and then a light reads through them. Point at one to see which document it belongs to.
- Logo: the one in the header draws itself when the page opens, and a signal runs down its lines when it is pointed at.
- Pause: the button beside the example stops everything that moves by itself. Words that change by themselves must be stoppable, so keep it.
- A plate starts once a third of it is in view.
- A canvas only draws while it is on screen.
- Reduced motion gets finished, still versions of everything. Without script all the words are visible, and the drawings and the form are left out. A printed page shows all the words, black on white, and the step marks. The engravings stay out, because they are light on dark.
- Hidden states are applied by script just before it starts watching an element, and keyboard focus reveals its block at once. Keep both, or content can get stuck hidden.
- Never animate an element's own clip if an observer watches that element. A fully clipped element counts as off screen, so clip a child instead.

## Copy

- Plain words and concrete claims: what Ahzi builds, for whom, and what they end up with.
- The site speaks about the team, never about one person.
- Headings, page titles, menu items, links that name a page, and buttons are in title case, with no full stop at the end. Small stay a, an, and, as, at, but, by, for, if, in, nor, of, off, on, or, per, so, the, to, up, via and yet, except as the first or last word or after a colon. Everything else is in sentence case.
- Never name clients or employers.
- No em dashes or en dashes anywhere, including commits and this file.
- The harness counts are real and dated. Do not round them up.
- The examples on the first screen are not client work, so the note below them keeps the word example. There is one for each end of the logo. Keep each line short enough for two rows beside the drawing at 320 pixels wide, or the drawing jumps from one example to the next.

## Login checker

- It reads the file a visitor chooses inside the browser. Never send that file, or anything from it, anywhere. The page says so, and it tells visitors to turn off their connection and see for themselves.
- The list reaches Ahzi only when a visitor puts it in the contact form and sends it.
- Salesforce does not document the exact column names of the download, so columns are found by how their names begin. If a real file is refused, add its spelling to `columnNames` in `src/lib/login-history.ts`.
- The dates and rules on this page, on the error page and in the guide belong to Salesforce. Read the linked articles again before you change one of them, and change all three together.
- The sentence about the one-time check disappears by itself after January 31, 2027. The dates in the copy do not.

## Contact

- The form posts to a Google Apps Script web app (`apps-script/Code.gs`), which adds a row to a sheet and sends an email. The live address is in `src/lib/lead-endpoint.ts`, and `VITE_LEAD_ENDPOINT` replaces it for local work.
- The script checks required fields but not the wording of the answers, so the options in `src/lib/lead-intake.ts` can change without a new script deployment.
- If the endpoint cannot confirm receipt, the form opens an email draft with the same details.
- A submission with no real pointer or key event behind it, or one sent within a moment of loading, is refused. That is intended.
- The first page a visitor opened, the referring site and any campaign tags stay in that browser tab and are sent with the form. Tag every link you share with `utm_source`, `utm_medium` and `utm_campaign`.
- Booking uses one Google Calendar address. It is in `src/content/site-content.ts` and in the structured data of the nine `index.html` files that describe a service, so change them together.

## Search engines

- After every deploy the workflow tells Bing and the other search engines that take IndexNow to read the pages in the sitemap again. The key is the repository secret `INDEXNOW_KEY`. The build writes it to a file of that name at the root of the site.
- Google does not take IndexNow. It reads the sitemap that is submitted in Search Console.
- A guide states dates and rules that belong to someone else. Read its sources again before you change it, and change `lastmod` and `dateModified` together.

## Counting visits

Umami counts visits without cookies. The deploy reads its site id from the repository variable `UMAMI_WEBSITE_ID`. While that variable is empty, no analytics code is on any page and the note under the form does not mention any. Two events are recorded: the booking page opened and the form sent.

## Brand images

`brand/` holds the vector sources and `public/` holds the rendered files. If the logo, a colour or the headline changes, change the source and render it again:

```bash
rsvg-convert -w 1200 -h 630 brand/social.svg -o public/ahzi-social-v2.png
rsvg-convert -w 1200 -h 630 brand/harness-social.svg -o public/ahzi-business-ai-harness-social.png
rsvg-convert -w 1200 -h 630 brand/salesforce-social.svg -o public/ahzi-salesforce-social.png
rsvg-convert -w 1200 -h 630 brand/soap-login-social.svg -o public/ahzi-soap-login-social.png
rsvg-convert -w 1200 -h 630 brand/login-checker-social.svg -o public/ahzi-login-checker-social.png
rsvg-convert -w 1200 -h 630 brand/login-error-social.svg -o public/ahzi-login-error-social.png
rsvg-convert -w 1200 -h 630 brand/skill-safety-social.svg -o public/ahzi-skill-safety-social.png
rsvg-convert -w 1200 -h 630 brand/sop-agent-social.svg -o public/ahzi-sop-agent-social.png
rsvg-convert -w 180 -h 180 brand/touch-icon.svg -o public/apple-touch-icon.png
rsvg-convert -w 1200 -h 1200 brand/logo.svg -o public/ahzi-logo.png
```

`public/ahzi-logo.png` is the logo on near-black, for search engines. `public/favicon.svg` is the mark without the name, drawn again on a grid of 16, because the logo's own lines run together at the size of a browser tab. `public/favicon.ico` holds the same drawing at 16, 32 and 48 pixels.

## Checking a change

There are no unit tests. Check the built site in a real browser with Playwright.

1. Run `npm run lint` and `npm run build`, then check `npm run preview`.
2. Scroll with a real wheel, in small and large steps, down and back up. A jump with `scrollTo` skips the states in between and has hidden defects before.
3. Look at every section at 1440, 1024 and 390 pixels wide, with reduced motion, and with script turned off.
4. Stay on the first screen until all five examples have run, which takes about 50 seconds.
5. Intercept requests to `script.google.com` whenever the form is sent. The live endpoint sends real email.
6. After a deploy, hard-reload the live site and look again.
