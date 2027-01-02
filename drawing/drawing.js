// Adapted from drawing-intelligence/drawing and harold-eve/js/drawing.js.
// The controls and all ink live here, independently of the animated canvases.
document.addEventListener("siteadminready", event => {
  "use strict";

  const signal = event.detail;
  const main = document.querySelector("main");
  const actions = document.querySelector(".header-actions");
  const panels = main?.querySelectorAll(":scope > section");
  if (!actions || !panels?.length) return;

  const tools = document.createElement("div");
  tools.className = "header-tools drawing-tools";
  tools.setAttribute("role", "group");
  tools.setAttribute("aria-label", "Drawing tools");
  tools.innerHTML = `
    <button type="button" aria-label="Draw" aria-pressed="false" title="Draw on the page. Press Escape to stop.">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="m4 15 12-12a2.12 2.12 0 0 1 3 0l2 2a2.12 2.12 0 0 1 0 3L9 20l-6 1 1-6Z"/>
        <path d="m4 15 5 5m5-15 5 5M13 21h8"/>
      </svg>
      <span>Draw</span>
    </button>
    <button type="button" aria-label="Clear" title="Clear drawings on this panel" disabled>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="m7 20-4.5-4.5a2.12 2.12 0 0 1 0-3l9-9a2.12 2.12 0 0 1 3 0l6 6a2.12 2.12 0 0 1 0 3L13 20H7Z"/>
        <path d="m6 9 9 9m-3 2h10"/>
      </svg>
      <span>Clear</span>
    </button>`;
  const [draw, clear] = tools.children;
  actions.prepend(tools);

  const svg = "http://www.w3.org/2000/svg";
  let enabled = false;
  let stroke;

  function finish() {
    if (!stroke) return;
    const { layer, pointerId } = stroke;
    stroke = null;
    if (layer.hasPointerCapture(pointerId)) layer.releasePointerCapture(pointerId);
  }

  function toggle(value) {
    finish();
    enabled = value;
    draw.setAttribute("aria-pressed", String(enabled));
    for (const layer of layers) layer.classList.toggle("is-drawing", enabled);
  }

  // Relative coordinates keep the ink on its panel through scrolling and resizing.
  function point(event, rect) {
    return [
      Math.round(10000 * (event.clientX - rect.left) / rect.width),
      Math.round(10000 * (event.clientY - rect.top) / rect.height)
    ];
  }

  function newPath() {
    const path = document.createElementNS(svg, "path");
    stroke.data = "M" + stroke.x + " " + stroke.y;
    path.setAttribute("d", stroke.data + "l0 0"); // Round caps make a tap a dot.
    stroke.layer.append(path);
    stroke.path = path;
  }

  function start(event) {
    if (!enabled || stroke || !event.isPrimary || event.button !== 0) return;
    event.preventDefault();
    const layer = event.currentTarget;
    const [x, y] = point(event, layer.getBoundingClientRect());
    layer.setPointerCapture(event.pointerId);
    stroke = { layer, pointerId: event.pointerId, x, y };
    newPath();
    clear.disabled = false;
  }

  function move(event) {
    if (event.pointerId !== stroke?.pointerId) return;
    const rect = stroke.layer.getBoundingClientRect();
    const samples = event.getCoalescedEvents?.();
    for (const sample of samples?.length ? samples : [event]) {
      const [px, py] = point(sample, rect);
      const { x, y } = stroke;
      if (px === x && py === y) continue;
      // Bound the amount of SVG reparsed on each move during a long stroke.
      if (stroke.data.length > 8192) {
        stroke.path.setAttribute("d", stroke.data + "L" + x + " " + y);
        newPath();
      }
      // Smooth the line through the midpoints between pen samples.
      stroke.data += `Q${x} ${y} ${(x + px) / 2} ${(y + py) / 2}`;
      stroke.x = px;
      stroke.y = py;
    }
    stroke.path.setAttribute("d", stroke.data + "L" + stroke.x + " " + stroke.y);
  }

  const layers = Array.from(panels, panel => {
    const layer = document.createElementNS(svg, "svg");
    layer.classList.add("drawing-overlay");
    layer.setAttribute("aria-hidden", "true");
    layer.setAttribute("viewBox", "0 0 10000 10000");
    layer.setAttribute("preserveAspectRatio", "none");
    panel.append(layer);
    layer.addEventListener("pointerdown", start);
    layer.addEventListener("pointermove", move);
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
      layer.addEventListener(type, event => {
        if (event.pointerId !== stroke?.pointerId) return;
        if (type === "pointerup") move(event);
        finish();
      });
    }
    return layer;
  });

  function currentLayer() {
    const middle = main.getBoundingClientRect().top + main.clientHeight / 2;
    return layers.find(layer => layer.getBoundingClientRect().bottom >= middle);
  }

  draw.addEventListener("click", () => toggle(!enabled));
  // Release the drawing overlay so the newly visible controls are clickable.
  document.addEventListener("sitemodechange", () => toggle(false), { signal });
  clear.addEventListener("click", () => {
    finish();
    currentLayer()?.replaceChildren();
    clear.disabled = true;
  });
  main.addEventListener("scroll", () => {
    finish();
    clear.disabled = !currentLayer()?.childElementCount;
  }, { passive: true, signal });
  window.addEventListener("blur", finish, { signal });
  window.addEventListener("keydown", event => {
    if (enabled && event.key === "Escape") toggle(false);
  }, { signal });

  signal.addEventListener("abort", () => {
    finish();
    tools.remove();
    for (const layer of layers) {
      layer.replaceChildren();
      layer.remove();
    }
  }, { once: true });
});
