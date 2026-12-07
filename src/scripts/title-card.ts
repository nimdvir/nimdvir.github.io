/*
 * Particle field behind page title cards (src/components/TitleCard.astro).
 *
 * The card is covered by a grid of small squares. Their colors come from the
 * card's CSS custom properties (--tc-c1, --tc-c2, --tc-c3), so the field always
 * follows the site palette. Each square is tied to its grid spot by a spring:
 *
 *   - moving the pointer pushes nearby squares out of a circle around it;
 *   - pressing and holding widens that circle; letting go scatters the squares;
 *   - on first load the squares fly in and settle.
 *
 * Animation runs only while something is moving and the card is on screen.
 * With prefers-reduced-motion the field is drawn once and stays still.
 *
 * A quieter version runs on elements marked data-particle-field (the home page
 * cards): sparser, fainter squares in the element's own --gold, --link and
 * --particle colors, no fly-in. The element gets its canvas from this script.
 * Pointer events are read from the closest [data-particle-scope] ancestor, so
 * a field drawn behind text still reacts.
 */

const LOOK = {
  title: { spacing: 7, size: 2.6, alpha: 1 }, // CSS px between spots, square size
  subtle: { spacing: 10, size: 2, alpha: 0.4 },
};
const RADIUS = 62; // pointer push radius
const PUSH = 5.5;
const SPRING = 0.055;
const FRICTION = 0.84;
const HOLD_GROWTH = 2.4; // radius multiplier after a full long press
const HOLD_MS = 900;

type RGB = [number, number, number];

function parseColor(value: string, fallback: RGB): RGB {
  const v = value.trim();
  const hex = v.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex) {
    let h = hex[1];
    if (h.length === 3) h = h.replace(/./g, (c) => c + c);
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const rgb = v.match(/rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)/i);
  if (rgb) return [+rgb[1], +rgb[2], +rgb[3]];
  return fallback;
}

const mix = (a: RGB, b: RGB, t: number): RGB => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

class TitleField {
  card: HTMLElement;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  reduce: boolean;
  subtle: boolean;
  look: (typeof LOOK)["title"];
  w = 0;
  h = 0;
  dpr = 1;
  count = 0;
  ox = new Float32Array(0);
  oy = new Float32Array(0);
  x = new Float32Array(0);
  y = new Float32Array(0);
  vx = new Float32Array(0);
  vy = new Float32Array(0);
  // Squares grouped by (quantized) fill style, to keep state changes low.
  buckets: { style: string; items: number[] }[] = [];
  px = -1e5;
  py = -1e5;
  inside = false;
  pressAt = 0;
  pressing = false;
  visible = true;
  frame = 0;
  built = false;

  constructor(card: HTMLElement, reduce: boolean, subtle: boolean) {
    this.card = card;
    this.subtle = subtle;
    this.look = subtle ? LOOK.subtle : LOOK.title;
    let canvas = card.querySelector<HTMLCanvasElement>(":scope > canvas");
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.className = "particle-field-canvas";
      canvas.setAttribute("aria-hidden", "true");
      card.prepend(canvas);
    }
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d")!;
    this.reduce = reduce;
  }

  palette(): RGB[] {
    const s = getComputedStyle(this.card);
    if (this.subtle)
      return [
        parseColor(s.getPropertyValue("--gold"), [135, 101, 15]),
        parseColor(s.getPropertyValue("--link"), [29, 63, 134]),
        parseColor(s.getPropertyValue("--particle"), [138, 154, 181]),
      ];
    return [
      parseColor(s.getPropertyValue("--tc-c1"), [207, 184, 255]),
      parseColor(s.getPropertyValue("--tc-c2"), [169, 201, 255]),
      parseColor(s.getPropertyValue("--tc-c3"), [134, 232, 210]),
    ];
  }

  // Color and opacity of the square at (u, v) in 0..1 card coordinates: a
  // slow blend through the three palette colors with soft light patches, kept
  // dimmer on the left where the title text starts.
  shade(u: number, v: number, [c1, c2, c3]: RGB[], seed: number): [RGB, number] {
    const t = Math.min(
      1,
      Math.max(0, 0.55 * u + 0.35 * (1 - v) + 0.12 * Math.sin(u * 7.1 + v * 3.3)),
    );
    const color = t < 0.5 ? mix(c3, c2, t / 0.5) : mix(c2, c1, (t - 0.5) / 0.5);
    const patch =
      0.5 +
      0.25 * Math.sin(u * 9.4 + Math.cos(v * 5.2) * 1.8) +
      0.25 * Math.cos(v * 8.6 - u * 3.9);
    const side = this.subtle ? 1 : 0.42 + 0.58 * smooth(0.15, 0.9, u);
    const alpha = Math.min(
      0.95,
      (0.3 + 0.7 * patch) * side * (0.7 + 0.3 * seed) * this.look.alpha,
    );
    return [color, alpha];
  }

  build(intro: boolean) {
    const rect = this.card.getBoundingClientRect();
    this.w = rect.width;
    this.h = rect.height;
    if (!this.w || !this.h) return;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);

    const SPACING = this.look.spacing;
    const cols = Math.floor(this.w / SPACING);
    const rows = Math.floor(this.h / SPACING);
    const offX = (this.w - (cols - 1) * SPACING) / 2;
    const offY = (this.h - (rows - 1) * SPACING) / 2;
    const n = cols * rows;
    this.count = n;
    this.ox = new Float32Array(n);
    this.oy = new Float32Array(n);
    this.x = new Float32Array(n);
    this.y = new Float32Array(n);
    this.vx = new Float32Array(n);
    this.vy = new Float32Array(n);

    const pal = this.palette();
    const groups = new Map<string, number[]>();
    let i = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++, i++) {
        const gx = offX + c * SPACING;
        const gy = offY + r * SPACING;
        this.ox[i] = gx;
        this.oy[i] = gy;
        // Deterministic per-square jitter so the field doesn't look flat.
        const seed = (Math.sin(i * 12.9898) * 43758.5453) % 1;
        const [rgb, a] = this.shade(gx / this.w, gy / this.h, pal, Math.abs(seed));
        const q = (n: number) => Math.round(n / 12) * 12;
        const style = `rgba(${q(rgb[0])},${q(rgb[1])},${q(rgb[2])},${(Math.round(a * 20) / 20).toFixed(2)})`;
        if (!groups.has(style)) groups.set(style, []);
        groups.get(style)!.push(i);
        if (intro) {
          const angle = Math.random() * Math.PI * 2;
          const dist = 40 + Math.random() * Math.max(this.w, this.h) * 0.6;
          this.x[i] = gx + Math.cos(angle) * dist;
          this.y[i] = gy + Math.sin(angle) * dist;
        } else {
          this.x[i] = gx;
          this.y[i] = gy;
        }
      }
    }
    this.buckets = [...groups].map(([style, items]) => ({ style, items }));
    this.built = true;
    this.draw();
    if (intro) this.wake();
  }

  draw() {
    const { ctx, dpr } = this;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, this.w, this.h);
    const size = this.look.size;
    const half = size / 2;
    for (const { style, items } of this.buckets) {
      ctx.fillStyle = style;
      for (const i of items) ctx.fillRect(this.x[i] - half, this.y[i] - half, size, size);
    }
  }

  radius(now: number) {
    if (!this.pressing) return RADIUS;
    const t = Math.min(1, (now - this.pressAt) / HOLD_MS);
    return RADIUS * (1 + (HOLD_GROWTH - 1) * t * t * (3 - 2 * t));
  }

  step(now: number): boolean {
    const R = this.radius(now);
    const R2 = R * R;
    const { px, py, inside } = this;
    let moving = false;
    for (let i = 0; i < this.count; i++) {
      let vx = this.vx[i];
      let vy = this.vy[i];
      const x = this.x[i];
      const y = this.y[i];
      if (inside) {
        const dx = x - px;
        const dy = y - py;
        const d2 = dx * dx + dy * dy;
        if (d2 < R2 && d2 > 0.01) {
          const d = Math.sqrt(d2);
          const f = (1 - d / R) * PUSH;
          vx += (dx / d) * f;
          vy += (dy / d) * f;
        }
      }
      vx = (vx + (this.ox[i] - x) * SPRING) * FRICTION;
      vy = (vy + (this.oy[i] - y) * SPRING) * FRICTION;
      this.vx[i] = vx;
      this.vy[i] = vy;
      this.x[i] = x + vx;
      this.y[i] = y + vy;
      if (!moving && (Math.abs(vx) + Math.abs(vy) > 0.02 ||
        Math.abs(this.ox[i] - x) + Math.abs(this.oy[i] - y) > 0.3)) moving = true;
    }
    return moving || inside;
  }

  wake() {
    if (this.reduce || this.frame || !this.visible || !this.built) return;
    const tick = (now: number) => {
      const keep = this.step(now);
      this.draw();
      this.frame = keep && this.visible ? requestAnimationFrame(tick) : 0;
      if (!keep) this.settle();
    };
    this.frame = requestAnimationFrame(tick);
  }

  settle() {
    // Snap the last fraction of a pixel so the grid ends perfectly aligned.
    this.x.set(this.ox);
    this.y.set(this.oy);
    this.vx.fill(0);
    this.vy.fill(0);
    this.draw();
  }

  scatter() {
    const held = Math.min(1, (performance.now() - this.pressAt) / HOLD_MS);
    const strength = 10 + 26 * held;
    for (let i = 0; i < this.count; i++) {
      const dx = this.x[i] - this.px;
      const dy = this.y[i] - this.py;
      const d = Math.hypot(dx, dy) || 1;
      const fall = Math.max(0.15, 1 - d / Math.max(this.w, 320));
      const kick = strength * fall * (0.5 + Math.random());
      this.vx[i] += (dx / d) * kick + (Math.random() - 0.5) * 2;
      this.vy[i] += (dy / d) * kick + (Math.random() - 0.5) * 2;
    }
  }

  listen() {
    const card = this.card.closest<HTMLElement>("[data-particle-scope]") ?? this.card;
    const locate = (e: PointerEvent) => {
      const r = this.card.getBoundingClientRect();
      this.px = e.clientX - r.left;
      this.py = e.clientY - r.top;
    };
    card.addEventListener("pointermove", (e) => {
      locate(e);
      this.inside = true;
      this.wake();
    });
    card.addEventListener("pointerenter", (e) => {
      locate(e);
      this.inside = true;
      this.wake();
    });
    const leave = () => {
      this.inside = false;
      this.pressing = false;
      this.px = this.py = -1e5;
    };
    card.addEventListener("pointerleave", leave);
    card.addEventListener("pointercancel", leave);
    card.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      locate(e);
      this.inside = true;
      this.pressing = true;
      this.pressAt = performance.now();
      this.wake();
    });
    card.addEventListener("pointerup", (e) => {
      if (!this.pressing) return;
      locate(e);
      // A quick click still gives a small burst; a long press a big one.
      this.scatter();
      this.pressing = false;
      if (e.pointerType !== "mouse") this.inside = false;
      this.wake();
    });
  }
}

export function mountTitleCards() {
  const cards = document.querySelectorAll<HTMLElement>(
    "[data-title-card], [data-particle-field]",
  );
  if (!cards.length) return;
  const reduceQuery = matchMedia("(prefers-reduced-motion: reduce)");

  cards.forEach((card) => {
    if (card.dataset.titleCardReady) return;
    card.dataset.titleCardReady = "1";
    const subtle = card.hasAttribute("data-particle-field");
    const field = new TitleField(card, reduceQuery.matches, subtle);

    let first = true;
    let lastW = 0;
    let lastH = 0;
    new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (Math.abs(width - lastW) < 1 && Math.abs(height - lastH) < 1) return;
      lastW = width;
      lastH = height;
      if (field.frame) cancelAnimationFrame(field.frame);
      field.frame = 0;
      field.build(first && !field.reduce && !field.subtle);
      first = false;
    }).observe(card);

    new IntersectionObserver(([entry]) => {
      field.visible = entry.isIntersecting;
      if (field.visible) field.wake();
    }).observe(card);

    // Theme changes can alter the palette variables.
    new MutationObserver(() => field.build(false)).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    reduceQuery.addEventListener("change", (e) => {
      field.reduce = e.matches;
      field.build(false);
    });

    field.listen();
  });
}
