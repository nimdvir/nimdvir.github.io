// Moves each topic list upward in an endless loop. It advances the box's own
// scroll position, so the wheel, touch and keyboard still scroll it.
const SPEED = 16; // pixels per second
const REST = 2500; // wait after a visitor scrolls by hand, in milliseconds

export function mountTickers() {
  const wide = window.matchMedia("(min-width: 1101px)");
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");

  for (const panel of document.querySelectorAll<HTMLDetailsElement>(".topic-panel")) {
    if (panel.dataset.mounted) continue;
    panel.dataset.mounted = "true";
    const box = panel.querySelector<HTMLElement>(".topic-ticker")!;
    const list = box.querySelector<HTMLElement>(".topic-track")!;
    const button = panel.querySelector<HTMLButtonElement>(".topic-pause")!;
    const text = button.querySelector("span")!;
    const name = panel.querySelector("summary")!.textContent!.trim();

    let copy: HTMLElement | null = null;
    let stopped = false;
    let hovered = false;
    let focused = false;
    let visible = false;
    let restUntil = 0;
    let frame = 0;
    let last = 0;
    let position = 0;

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const elapsed = Math.min(now - last, 100);
      last = now;
      if (!copy) return;
      const length = copy.offsetTop - list.offsetTop;
      // The visitor scrolled: carry on from where they left the list.
      if (Math.abs(box.scrollTop - position) > 1.5) position = box.scrollTop;
      if (!stopped && !hovered && !focused && now > restUntil) position += (SPEED * elapsed) / 1000;
      if (position >= length) position -= length;
      if (Math.abs(box.scrollTop - position) > 0.01) box.scrollTop = position;
    };

    // Run only when the list is on screen, moving is welcome and there is more
    // to show than fits.
    const update = () => {
      const moves = !calm.matches && box.clientHeight > 0 && list.offsetHeight > box.clientHeight;
      if (moves && !copy) {
        // The second copy makes the loop seamless. It stays clickable, but
        // screen readers and the Tab key meet each link only once.
        copy = list.cloneNode(true) as HTMLElement;
        copy.setAttribute("aria-hidden", "true");
        copy.removeAttribute("aria-label");
        copy.querySelectorAll("a").forEach((a) => (a.tabIndex = -1));
        box.append(copy);
      } else if (!moves && copy && box.clientHeight > 0) {
        copy.remove();
        copy = null;
      }
      button.hidden = !moves;
      const run = moves && visible;
      if (run && !frame) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      } else if (!run && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    };

    button.addEventListener("click", () => {
      stopped = !stopped;
      panel.classList.toggle("is-paused", stopped);
      text.textContent = stopped ? "Play" : "Pause";
      button.setAttribute("aria-label", `${stopped ? "Play" : "Pause"} the moving list: ${name}`);
    });
    box.addEventListener("pointerenter", (e) => (hovered = e.pointerType === "mouse"));
    box.addEventListener("pointerleave", () => (hovered = false));
    box.addEventListener("focusin", () => (focused = box.querySelector(":focus-visible") !== null));
    box.addEventListener("focusout", () => (focused = false));
    const rest = () => (restUntil = performance.now() + REST);
    for (const type of ["wheel", "touchstart", "touchmove", "touchend", "keydown"])
      box.addEventListener(type, rest, { passive: true });

    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    }).observe(box);
    const sizes = new ResizeObserver(update);
    sizes.observe(box);
    sizes.observe(list);
    calm.addEventListener("change", update);
    // Wide screens hide the title, so a folded list couldn't be reopened there.
    wide.addEventListener("change", () => {
      if (wide.matches) panel.open = true;
    });
  }
}
