/* Pixel Fish Motion
 * Lightweight canvas fish made from individual pixel cells.
 * No image assets or animation library required.
 */
(() => {
  "use strict";

  const TAU = Math.PI * 2;
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const mod = (n, m) => ((n % m) + m) % m;
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const activeScenes = new Set();

  const palettes = {
    ember: {
      body: ["#e9e4d8", "#d3cfc5", "#a7a7a0", "#707477"],
      dark: ["#41474a", "#575d60", "#777b7a"],
      accent: ["#c95e49", "#db775b", "#ee9b78"],
      eye: "#303437"
    },
    silver: {
      body: ["#f0ede4", "#d7d4cc", "#b9b9b2", "#929895"],
      dark: ["#343a3d", "#51585a", "#737a79"],
      accent: ["#cf634e", "#e18b70"],
      eye: "#292e31"
    },
    gold: {
      body: ["#f4e7c7", "#e2c27c", "#d5a642", "#b78327"],
      dark: ["#856126", "#a77a28", "#c49331"],
      accent: ["#f0c35d", "#dca13a"],
      eye: "#51401e"
    },
    pale: {
      body: ["#f2eee4", "#d9d5ca", "#b7b8b2", "#8e9695"],
      dark: ["#4a5154", "#687074"],
      accent: ["#c86d58", "#dd9277"],
      eye: "#353a3c"
    }
  };

  function hash(x, y, salt = 0) {
    const v = Math.sin(x * 127.1 + y * 311.7 + salt * 74.7) * 43758.5453;
    return v - Math.floor(v);
  }

  function buildPixels() {
    const cells = [];
    // Rounded body, narrowing towards both ends.
    for (let x = -9; x <= 8; x++) {
      const radius = 3.7 * Math.sqrt(Math.max(0, 1 - Math.pow(x / 9.4, 2)));
      for (let y = -4; y <= 4; y++) {
        if (Math.abs(y) <= radius) cells.push({ x, y, part: "body" });
      }
    }

    // Forked, tapering tail.
    for (let x = -14; x <= -9; x++) {
      const reach = (x + 14) * 0.82;
      for (let y = -4; y <= 4; y++) {
        if (Math.abs(y) <= reach && !(x === -14 && y !== 0)) {
          cells.push({ x, y, part: "tail" });
        }
      }
    }

    // Dorsal fin and a small lower fin.
    for (let x = -3; x <= 3; x++) {
      const y = -4 - (x === -1 || x === 0 || x === 1 ? 1 : 0);
      cells.push({ x, y, part: "fin" });
    }
    for (let x = 0; x <= 3; x++) cells.push({ x, y: 4, part: "fin" });

    return cells;
  }

  const PIXELS = buildPixels();

  class PixelFishScene {
    constructor(host, options = {}) {
      this.host = host;
      this.options = options;
      this.canvas = document.createElement("canvas");
      this.canvas.className = "pixel-fish-canvas";
      this.canvas.setAttribute("aria-hidden", "true");
      this.ctx = this.canvas.getContext("2d", { alpha: true });
      this.host.classList.add("pixel-fish-host");
      this.host.prepend(this.canvas);

      this.width = 1;
      this.height = 1;
      this.dpr = 1;
      this.time = 0;
      this.last = 0;
      this.frame = 0;
      this.paused = false;
      this.destroyed = false;
      this.pointer = { x: -9999, y: -9999, active: false };
      this.ripples = [];
      this.cells = PIXELS;
      this.fish = this.makeFish();

      this.onPointerMove = this.onPointerMove.bind(this);
      this.onPointerLeave = this.onPointerLeave.bind(this);
      this.onClick = this.onClick.bind(this);
      this.onVisibility = this.onVisibility.bind(this);
      this.host.addEventListener("pointermove", this.onPointerMove, { passive: true });
      this.host.addEventListener("pointerleave", this.onPointerLeave, { passive: true });
      this.host.addEventListener("click", this.onClick);
      document.addEventListener("visibilitychange", this.onVisibility);

      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(this.host);
      this.motionQuery = prefersReducedMotion;
      this.motionQuery.addEventListener?.("change", this.onMotionPreferenceChange.bind(this));
      this.resize();
      activeScenes.add(this);
      this.start();
    }

    makeFish() {
      const mobile = window.matchMedia("(max-width: 650px)").matches;
      const count = clamp(Number(this.options.count || this.host.dataset.fishCount || (mobile ? 3 : 5)), 1, 8);
      const types = ["ember", "silver", "gold", "pale", "ember", "gold", "silver", "pale"];
      const lanes = mobile ? [0.18, 0.78, 0.48, 0.33, 0.9] : [0.18, 0.34, 0.68, 0.82, 0.5, 0.25, 0.76, 0.43];
      return Array.from({ length: count }, (_, i) => ({
        lane: lanes[i % lanes.length],
        start: (i / count) * 1.1 + hash(i, 2, 8) * 0.22,
        speed: 0.018 + hash(i, 3, 2) * 0.018,
        dir: i % 3 === 1 ? -1 : 1,
        scale: (0.82 + hash(i, 4, 9) * 0.47) * (mobile ? 0.82 : 1),
        phase: hash(i, 5, 1) * TAU,
        amplitude: 0.022 + hash(i, 6, 3) * 0.035,
        wave: 0.55 + hash(i, 7, 4) * 0.45,
        palette: palettes[types[i % types.length]]
      }));
    }

    resize() {
      const rect = this.host.getBoundingClientRect();
      this.width = Math.max(1, rect.width);
      this.height = Math.max(1, rect.height);
      this.dpr = Math.min(window.devicePixelRatio || 1, 1.6);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.canvas.style.width = this.width + "px";
      this.canvas.style.height = this.height + "px";
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.draw(this.time);
    }

    onPointerMove(event) {
      const rect = this.host.getBoundingClientRect();
      this.pointer.x = event.clientX - rect.left;
      this.pointer.y = event.clientY - rect.top;
      this.pointer.active = true;
    }

    onPointerLeave() {
      this.pointer.active = false;
    }

    onClick(event) {
      const rect = this.host.getBoundingClientRect();
      this.ripples.push({
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
        radius: 2,
        alpha: 0.42
      });
    }

    onVisibility() {
      if (document.hidden) this.stop();
      else this.start();
    }

    onMotionPreferenceChange() {
      if (prefersReducedMotion.matches) {
        this.stop();
        this.draw(this.time);
      } else {
        this.start();
      }
    }

    start() {
      if (this.destroyed || this.paused || document.hidden || prefersReducedMotion.matches) {
        this.draw(this.time);
        return;
      }
      if (!this.frame) {
        this.last = 0;
        this.frame = requestAnimationFrame((now) => this.tick(now));
      }
    }

    stop() {
      if (this.frame) cancelAnimationFrame(this.frame);
      this.frame = 0;
    }

    pause() {
      this.paused = true;
      this.stop();
      this.draw(this.time);
    }

    resume() {
      this.paused = false;
      this.start();
    }

    tick(now) {
      if (this.destroyed || this.paused || document.hidden || prefersReducedMotion.matches) {
        this.frame = 0;
        this.draw(this.time);
        return;
      }
      const delta = this.last ? Math.min((now - this.last) / 1000, 0.04) : 0;
      this.last = now;
      this.time += delta;
      this.draw(this.time);
      this.frame = requestAnimationFrame((next) => this.tick(next));
    }

    draw(time) {
      const ctx = this.ctx;
      if (!ctx) return;
      ctx.clearRect(0, 0, this.width, this.height);

      this.fish.forEach((fish, index) => {
        const travel = mod(fish.start + fish.speed * time * fish.dir, 1.18) - 0.09;
        const x = travel * this.width;
        const y = (fish.lane + Math.sin(time * fish.wave + fish.phase) * fish.amplitude) * this.height;
        const pitch = Math.sin(time * 1.1 + fish.phase) * 0.035;
        let nudgeX = 0;
        let nudgeY = 0;

        if (this.pointer.active) {
          const dx = x - this.pointer.x;
          const dy = y - this.pointer.y;
          const distance = Math.max(1, Math.hypot(dx, dy));
          const force = clamp((100 - distance) / 100, 0, 1);
          nudgeX = (dx / distance) * force * 7;
          nudgeY = (dy / distance) * force * 5;
        }

        this.drawFish(ctx, fish, x + nudgeX, y + nudgeY, time, pitch, index);
      });

      this.drawRipples(ctx);
    }

    drawFish(ctx, fish, x, y, time, pitch, index) {
      const cell = 4.05 * fish.scale;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(pitch);
      ctx.scale(fish.dir, 1);

      const palette = fish.palette;
      this.cells.forEach((pixel) => {
        const seed = hash(pixel.x, pixel.y, index + (pixel.part === "tail" ? 11 : 0));
        let colors;
        if (pixel.part === "tail") colors = palette.accent;
        else if (pixel.part === "fin") colors = palette.dark;
        else if (pixel.y < -1.2) colors = palette.dark;
        else if (pixel.x > 5 && seed > 0.35) colors = palette.accent;
        else if (pixel.x < -5 && seed > 0.52) colors = palette.accent;
        else colors = palette.body;

        const color = colors[Math.floor(seed * colors.length) % colors.length];
        const wave = Math.sin(time * 5 + pixel.x * 0.42 + fish.phase) * cell * 0.17;
        const tailMove = pixel.part === "tail"
          ? Math.sin(time * 7 + fish.phase) * cell * 0.72
          : Math.sin(time * 5 + pixel.x * 0.42 + fish.phase) * cell * 0.17;
        const px = pixel.x * cell + (pixel.part === "tail" ? tailMove : 0);
        const py = pixel.y * cell + wave;
        const alpha = 0.46 + seed * 0.5;

        ctx.globalAlpha = alpha;
        ctx.fillStyle = color;
        ctx.fillRect(Math.round(px), Math.round(py), Math.ceil(cell * 0.82), Math.ceil(cell * 0.82));
      });

      // A single dark eye keeps the fish readable at small sizes.
      ctx.globalAlpha = 0.86;
      ctx.fillStyle = palette.eye;
      ctx.fillRect(7.15 * cell, -0.7 * cell, Math.max(2, cell * 0.55), Math.max(2, cell * 0.55));

      // A few loose cells make the silhouettes feel airy, like the reference.
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = palette.body[1];
      for (let i = 0; i < 5; i++) {
        const drift = Math.sin(time * 1.5 + fish.phase + i) * cell * 0.8;
        ctx.fillRect((-15 - i * 1.2) * cell, (Math.cos(i * 2 + fish.phase) * 2 + drift / cell) * cell, Math.max(1, cell * 0.4), Math.max(1, cell * 0.4));
      }

      ctx.restore();
    }

    drawRipples(ctx) {
      this.ripples = this.ripples.filter((ripple) => ripple.alpha > 0.015);
      this.ripples.forEach((ripple) => {
        ctx.beginPath();
        ctx.arc(ripple.x, ripple.y, ripple.radius, 0, TAU);
        ctx.strokeStyle = "rgba(190, 143, 65, " + ripple.alpha + ")";
        ctx.lineWidth = 1;
        ctx.stroke();
        ripple.radius += 1.7;
        ripple.alpha *= 0.965;
      });
    }

    destroy() {
      this.destroyed = true;
      this.stop();
      this.resizeObserver?.disconnect();
      this.host.removeEventListener("pointermove", this.onPointerMove);
      this.host.removeEventListener("pointerleave", this.onPointerLeave);
      this.host.removeEventListener("click", this.onClick);
      document.removeEventListener("visibilitychange", this.onVisibility);
      this.canvas.remove();
      activeScenes.delete(this);
    }
  }

  function mount(host, options) {
    if (!host) throw new Error("PixelFish.mount needs a host element.");
    if (host.__pixelFishScene) return host.__pixelFishScene;
    const scene = new PixelFishScene(host, options || {});
    host.__pixelFishScene = scene;
    return scene;
  }

  function mountAll() {
    document.querySelectorAll("[data-pixel-fish]").forEach((host) => mount(host));
  }

  window.PixelFish = {
    mount,
    mountAll,
    pauseAll() { activeScenes.forEach((scene) => scene.pause()); },
    resumeAll() { activeScenes.forEach((scene) => scene.resume()); },
    destroyAll() { Array.from(activeScenes).forEach((scene) => scene.destroy()); }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountAll, { once: true });
  } else {
    mountAll();
  }
})();
