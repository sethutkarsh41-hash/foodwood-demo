# Pixel Fish Motion

A reusable, lightweight pixel-fish animation built from canvas cells. The fish are drawn in code, so no external image assets or animation packages are required.

## Preview

Open `pixel-fish-preview.html` in a browser or visit the corresponding GitHub Pages URL after this branch is deployed.

## Add it to a page

1. Add the stylesheet and script to the page:

```html
<link rel="stylesheet" href="/pixel-fish-motion.css">
<script src="/pixel-fish-motion.js" defer></script>
```

2. Add the marker to the section that should contain the fish:

```html
<section class="hero pixel-fish-host" data-pixel-fish data-fish-count="5">
  <div class="hero-content">
    <!-- Existing Foodwood hero content stays here. -->
  </div>
</section>
```

The script creates a transparent canvas inside that section. Existing content stays above the fish, and the canvas never intercepts clicks.

## Controls

- `data-fish-count="5"` controls the number of fish (1–8).
- `window.PixelFish.pauseAll()` pauses every mounted scene.
- `window.PixelFish.resumeAll()` resumes animation.
- `window.PixelFish.destroyAll()` removes the canvases and listeners.
- `window.PixelFish.mount(element, { count: 4 })` mounts one scene manually.

The animation responds gently to pointer movement and creates a small ripple on click. It also pauses when the page is hidden and renders a still composition when reduced motion is enabled.

## Visual notes

Fish use small square cells, restrained charcoal/cream/coral/gold palettes, subtle tail movement, and slow horizontal drift. The preview is a motion study; place the reusable layer on the actual Foodwood hero after confirming the target section and its background treatment.
