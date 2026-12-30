# ahzi.tech

The website of Ahzi: Salesforce development and custom AI harnesses for businesses.

## Stack

React 19, TypeScript and Vite, with plain CSS. three.js draws the 3D scenes and is loaded only when one starts. Every page is rendered to static HTML at build time.

## Commands

```bash
npm run dev
npm run lint
npm run build
npm run preview
```

## Deployment

GitHub Pages serves the site at `https://ahzi.tech`. Every push to `main` lints, builds and deploys through `.github/workflows/pages.yml`, so a push to `main` is a release. The domain and its DNS are managed at Squarespace.

`PROJECT.MD` explains how the site is put together and what to check after a change.

## Typeface

Mona Sans, self-hosted in `public/fonts/` under the SIL Open Font License 1.1 (`public/fonts/mona-sans-OFL.txt`).
