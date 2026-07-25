# Ahzi Tech

A React lead funnel for Ahzi's productized agent builds, document intelligence, embedded copilots, and evaluation operations.

## Stack

- React with Vite
- Tailwind CSS v4
- shadcn/ui-style owned components
- Motion for interface animation
- Lucide icons

## Commands

```bash
npm run dev
npm run test
npm run lint
npm run build
```

## Deployment

Production is served by GitHub Pages at `https://ahzi.tech`; Squarespace manages the domain and DNS.

The `main` branch deploys through the Pages workflow. Run `npm run build` before release; the static output is written to `dist/`.

The build publishes the home page plus focused buyer pages at `/workflow-rescue/`, `/salesforce-service/`, `/field-service-operations/`, `/contract-intelligence/`, `/revenue-operations/`, and `/agent-evaluation/`. Each page routes visitors through the local workflow readiness check, the protected email intake, or the live Google Calendar booking page.

## Photography

Backdrop and inset photos are free-license, self-hosted in `public/photos/`, and processed into the site's duotone treatment:

- `operations-containers.webp`: "Multicolored containers" by Hakan Dahlstrom, CC BY 2.0, via Openverse/Flickr
- `document-archive.webp`: "Documents stacks in a repository at The National Archives" by The National Archives UK, CC BY, via Wikimedia Commons
- `enterprise-racks.webp`: "San Antonio data center" by Robert Scoble, CC BY 2.0, via Openverse/Flickr
- `build-terminal.webp`: "julia vim editing terminal" by cormullion, CC0, via Openverse/Flickr
- `hero-san-francisco.webp`: ["SanFran (Explored)"](https://www.flickr.com/photos/158652122@N02/48902261571) by M McBey, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/), via Openverse/Flickr
- `platform-patch-panel.webp`: ["Patch panel cables"](https://www.flickr.com/photos/15805954@N00/3905694973) by Wiki.will, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/), via Openverse/Flickr
- `pipeline-circuit.webp`: ["A close-up view of a circuit board bathed in green light highlights various electronic components"](https://www.flickr.com/photos/202846129@N03/54568795655) by nenadstojkovicart, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/), via Openverse/Flickr
- `outputs-linotype.webp`: ["ETAOIN SHRDLU"](https://www.flickr.com/photos/27119837@N06/6986437749) by Cargo Cult, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/), via Openverse/Flickr
- `first-sprint-blueprints.webp`: ["Plan blueprints"](https://www.flickr.com/photos/12801018@N00/4723533670) by KOMUnews, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/), via Openverse/Flickr
- `contact-cranes.webp`: ["Night sky crane"](https://www.rawpixel.com/image/6033195/night-sky-crane-free-public-domain-cc0-photo), CC0, via Openverse/rawpixel
