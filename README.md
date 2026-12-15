# MOTION/PLAY — Interactive Interface Lab

A standalone playground for experimenting with interface motion, transitions and hands-on UI patterns. This repository is intentionally a test site, not a restaurant or commerce demo.

## Experiments

- Magnetic pointer response (with touch-safe fallback)
- 3D tilt card
- Animated number counter
- In-place animated tabs
- Expand / collapse accordion
- Drag-to-reorder chips, with keyboard arrow-key support
- Live accent palette, motion intensity and light/dark controls
- Reset control for the experiments

## Pixel fish motion study

A standalone preview is available at `pixel-fish-preview.html`. The reusable canvas layer is in `pixel-fish-motion.js` and `pixel-fish-motion.css`; integration steps are in `PIXEL-FISH-INTEGRATION.md`.

## Motion system

- GSAP 3.14.2 powers hero reveals, scroll-triggered section reveals, the progress indicator, counter, magnetic button, tilt card and continuous hero motion.
- ScrollTrigger is synchronized with Lenis.
- Lenis 1.3.30 manages page scrolling.
- The orbital sculpture loops continuously in the hero; the editorial ticker has a separate continuous loop.
- The hero loop pauses when it leaves the viewport and when the document is hidden.
- The reduced-motion preference and the manual Motion toggle provide static / paused behavior.
- A CSS motion fallback remains when the animation libraries fail to load.

## Run locally

Open `index.html` in a browser or serve the repository with any static file server. No build step is required. GSAP and Lenis are loaded from jsDelivr; Google Fonts are loaded from Google Fonts.

## Notes

This is an experimental playground. Controls are local to the current page session; there is no backend, analytics, account system, order flow or data persistence.


## Deployment

The site is configured to deploy from the `main` branch to GitHub Pages using `.github/workflows/deploy-pages.yml`. The workflow enables Pages automatically before publishing the repository root.
