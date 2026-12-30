# ahzi.tech

Handoff notes for anyone picking up this repository cold. Everything here describes the current source.

## What this is

The public website of Ahzi. It sells two things: Salesforce development and custom AI harnesses for businesses. The first screen has to say that in plain words.

- Deploy: GitHub Pages through `.github/workflows/pages.yml` on every push to `main`. There is no staging, so a push to `main` is live about a minute later.
- Domain: `public/CNAME` holds `ahzi.tech`. DNS lives at Squarespace Domains. Do not touch it from this repository.

## Layout

- `src/App.tsx`: the page shell. The home page shows every section. A focused page keeps to its practice: Salesforce pages show the team, and harness pages show how a harness gets made.
- `src/content/site-content.ts`: the words, links and company names of the home page. `process-content.ts` holds the words inside the four pictures of the process.
- `src/content/landing-content.ts`: the thirteen focused pages. `vite.config.ts` builds one HTML entry for each. Eight sell a service. The last five are guides, and one of them holds a tool: their points also carry rows, links to the sources and files to copy, and `src/lib/guides.ts` tells them apart by that.
- `src/content/examples/`: the files that the guides show. Run a file again in the program it is for before you change it or what the page says about it.
- `src/content/login-check-content.ts`: the words of the login checker. The tool is `src/components/login-check.tsx`. `src/lib/login-history.ts` reads the file, `src/lib/csv.ts` splits it and `src/lib/login-list.ts` writes the answer.
- `src/components/`: one file for each section, plus the hooks that drive motion.
- `src/scenes/`: the 3D scenes, drawn with three.js. `scene.tsx` shows a rendered picture first and starts the live scene over it when it is near the screen. `mark-scene.ts` is the logo as a sculpture and `globe-scene.ts` is the globe, with the coastlines in `src/lib/land.ts`. The pictures are in `public/scenes/`.
- `src/films/`: the product films. A film is a real screen made of HTML that acts out one piece of work. `runs.ts` holds the five examples, and `use-film.ts` is the clock.
- `src/components/line-ground.tsx`: the engraved lines behind the sections. `use-engraving.ts` runs them, `src/lib/engraving.ts` draws them with WebGL, and `surfaces.ts`, `cloud.ts` and `rings.ts` hold their three shapes: folds, the cloud on the Salesforce block and the rings on the harness block. `src/styles/ground.css` holds their ink and where they fade.
- `src/lib/pause.ts`: the switch that stops everything that moves by itself.
- `src/styles/`: one plain CSS file for each section. `tokens.css` holds the colours, type and timing.
- `index.html` and the thirteen `<route>/index.html` files: titles, descriptions, social cards and structured data.
- `src/entry-server.tsx` and `scripts/prerender.mjs`: render all fourteen pages to HTML during the build.
- `public/logos/`: the company logos in one tone. `public/404.html`: the page GitHub Pages serves for an unknown address. It stands alone and uses no script.
- `public/sitemap.xml`: change a page's `lastmod` only when its content changes.

## Design

Solid colour, solid objects and real screens, with engraved lines blended into the background. The lines are a ground and never the subject: the owner turned down a section that was made only of lines and marks. Keep them faint enough that every word over them reads easily, and do not use outlines, hairlines, line icons or wireframes in front of them.

- Colour: the tokens in `src/styles/tokens.css` are the owner's own scheme. The first screen is near-black. Then each practice lies on a whole block of its own colour, Salesforce on teal (`--proof`) and harnesses on apricot (`--action`), and the process lies on paper. Do not swap the two colours, and add no other.
- Surfaces are told apart by their fill and by soft shadow, never by a border.
- Logo: `src/lib/logo.ts` holds its shape and `src/components/ahzi-logo.tsx` draws it in the blended palette: the traces run from apricot at the foot into teal at the rings, and the name is off-white. It is the owner's original logo, traced as a vector, with the fifth end that the owner asked for. Do not redraw it or replace it with set type. The sculpture on the first screen is the same shape in metal.
- Type: Mona Sans for everything, wide and heavy in headings. Only the files that a guide shows use the system's fixed-width face.
- Do not add small labels above headings, section numbers, counters, or an italic word inside a headline.

## Motion

- First screen: the logo turns slowly and gives way to the pointer. The card beside it runs one example after another, and a light goes down one tube of the logo and waits at the collar for Rules, Skills or Hooks while the card says what happens there.
- Background lines: they drift slowly and lean a little toward the pointer.
- Practices: the colour opens to the edges of the window as it scrolls in, and then the film plays.
- Process: each card stays while the next one slides over it, and its picture builds itself up once.
- Team: the globe turns slowly, and lights come up on it.
- Pause: the button on the first screen stops everything that moves by itself. Words that change by themselves must be stoppable, so keep it.
- Nothing runs while it is off screen or while the tab is hidden.
- Reduced motion gets finished, still versions of everything. Without script all the words are visible, the films show their last state, and the form is left out.
- Hidden states are applied by script just before it starts watching an element, and keyboard focus reveals its block at once. Keep both, or content can get stuck hidden.
- Never animate an element's own clip if an observer watches that element. A fully clipped element counts as off screen, so clip a child instead.

## Copy

- Short. A headline, one sentence, and a picture of the work. The owner turned down long text, lessons about AI and counts of any kind, so there are no numbers about Ahzi on the site.
- The site speaks about the team, never about one person.
- Headings, page titles, menu items, links that name a page, and buttons are in title case, with no full stop at the end. Small stay a, an, and, as, at, but, by, for, if, in, nor, of, off, on, or, per, so, the, to, up, via and yet, except as the first or last word or after a colon. Everything else is in sentence case.
- The company logos show whose technology the team builds with, and the word under each names what we use of theirs. They are not clients, so never call them that. Add a company only when the team really builds with something of its own.
- No em dashes or en dashes anywhere, including commits and this file.
- The films and the process show invented examples. Never put a real customer into one.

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

The social pictures are made from `brand/social.html`, which holds a line for each of them. If the logo, a colour or a headline changes, open it in Chrome without a window and save the picture again:

```bash
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
for page in $(sed -n "s/^ *'\(ahzi-[a-z0-9-]*\)'.*/\1/p" brand/social.html); do
  "$CHROME" --headless --hide-scrollbars --allow-file-access-from-files --window-size=1200,630 \
    --screenshot="$PWD/public/$page.png" "file://$PWD/brand/social.html?$page"
done
rsvg-convert -w 180 -h 180 brand/touch-icon.svg -o public/apple-touch-icon.png
rsvg-convert -w 1200 -h 1200 brand/logo.svg -o public/ahzi-logo.png
```

`public/ahzi-logo.png` is the logo on near-black, for search engines. `public/favicon.svg` is the mark without the name, drawn again on a grid of 16, because the logo's own lines run together at the size of a browser tab. `public/favicon.ico` holds the same drawing at 16, 32 and 48 pixels.

## Checking a change

There are no unit tests. Check the built site in a real browser with Playwright.

1. Run `npm run lint` and `npm run build`, then check `npm run preview`.
2. Scroll with a real wheel, in small and large steps, down and back up. A jump with `scrollTo` skips the states in between and has hidden defects before.
3. Look at every section at 1440, 1024 and 390 pixels wide, with reduced motion, and with script turned off.
4. Stay on the first screen and on each film until all their examples have run.
5. Intercept requests to `script.google.com` whenever the form is sent. The live endpoint sends real email.
6. After a deploy, hard-reload the live site and look again.
