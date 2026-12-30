"use strict";

// Plan prices in US dollars.
const MONTHLY_PRICE = 5;
const YEARLY_PRICE = 25;

const dollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 0,
});

document.getElementById("monthly-price").textContent = dollars.format(MONTHLY_PRICE);
document.getElementById("yearly-price").textContent = dollars.format(YEARLY_PRICE);

const planFrame = document.querySelector(".plan-scroll");
const plans = planFrame.querySelectorAll(".plan");
const cards = Array.from(plans, enableDragging);
const heldPointers = new Set();
let selectedPlan = null;
let onPage = false;
let paused = matchMedia("(prefers-reduced-motion: reduce)").matches;
let waitTimer, glideFrame;

// Selection is visual only. Clicking outside both cards clears it.
document.addEventListener("click", event => {
  const selected = event.target.closest(".plan");
  if (selectedPlan === selected) return;
  selectedPlan = selected;
  scheduleMotion();
  for (const plan of plans) {
    const active = plan === selected;
    plan.classList.toggle("is-selected", active);
    plan.querySelector(".button").setAttribute("aria-pressed", String(active));
  }
});

function enableDragging(card) {
  const grip = document.createElement("button");
  grip.type = "button";
  grip.className = "plan-grip";
  grip.title = "Drag or use arrow keys to move. Click to reset.";
  grip.setAttribute("aria-label", "Move " + card.querySelector("h2").textContent + " plan");
  grip.setAttribute("aria-description", grip.title);
  card.prepend(grip);

  let x = 0, y = 0, drag = null, suppressClick = false;

  function raise() {
    for (const plan of plans) plan.classList.toggle("is-front", plan === card);
  }

  // Both manual and automatic movement use the same offset from the grid slot.
  function translate(dx, dy) {
    x = dx;
    y = dy;
    card.style.translate = x + "px " + y + "px";
  }

  // Save the starting layout once, before animating either card.
  function snapshot(frame) {
    const box = card.getBoundingClientRect();
    const startX = x, startY = y;
    return {
      left: box.left - frame.left, top: box.top - frame.top,
      width: box.width, height: box.height,
      shift: (dx, dy) => translate(startX + dx, startY + dy),
    };
  }

  function move(left, top) {
    const frame = planFrame.getBoundingClientRect();
    const box = card.getBoundingClientRect();
    const maxX = frame.left + planFrame.clientWidth - box.width;
    const maxY = frame.top + planFrame.clientHeight - box.height;
    translate(x + Math.max(frame.left, Math.min(maxX, left)) - box.left,
      y + Math.max(frame.top, Math.min(maxY, top)) - box.top);
  }

  function reset() {
    x = y = 0;
    card.style.removeProperty("translate");
    scheduleMotion();
  }

  card.addEventListener("focusin", raise);
  card.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) return;
    heldPointers.add(event.pointerId);
    scheduleMotion();
    suppressClick = false;
    raise();
    if (event.target.closest(".button")) return;
    if (event.pointerType === "touch" && !event.target.closest(".plan-grip, h2, .plan-price")) return;

    const box = card.getBoundingClientRect();
    drag = { id: event.pointerId, startX: event.clientX, startY: event.clientY,
      grabX: event.clientX - box.left, grabY: event.clientY - box.top };
    const target = event.target.closest(".plan-grip") || card;
    target.setPointerCapture(event.pointerId);
  });

  card.addEventListener("pointermove", event => {
    if (!drag || event.pointerId !== drag.id) return;
    if (!suppressClick) {
      if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 5) return;
      suppressClick = true;
      card.classList.add("is-dragging");
    }
    move(event.clientX - drag.grabX, event.clientY - drag.grabY);
  });

  function finish(event) {
    if (drag?.id !== event.pointerId) return;
    drag = null;
    card.classList.remove("is-dragging");
  }

  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    card.addEventListener(type, finish);
  }

  // A drag can still generate a browser click. Keep it out of plan selection.
  card.addEventListener("click", event => {
    if (suppressClick && event.detail) {
      event.preventDefault();
      event.stopPropagation();
    } else if (event.target.closest(".plan-grip")) {
      event.stopPropagation();
      reset();
    }
    suppressClick = false;
  }, true);

  grip.addEventListener("keydown", event => {
    const step = event.shiftKey ? 30 : 10;
    const directions = { ArrowUp: [0, -step], ArrowDown: [0, step],
      ArrowLeft: [-step, 0], ArrowRight: [step, 0] };
    const delta = directions[event.key];
    if (!delta) return;
    event.preventDefault();
    scheduleMotion();
    const box = card.getBoundingClientRect();
    move(box.left + delta[0], box.top + delta[1]);
  });

  const observer = new ResizeObserver(() => {
    scheduleMotion();
    if (x || y) {
      const box = card.getBoundingClientRect();
      move(box.left, box.top);
    }
  });
  observer.observe(planFrame);
  observer.observe(card);
  return snapshot;
}

// Keep the cards in their current left/right or top/bottom order. Sharing the
// same easing preserves the gap all the way to their new positions.
function destinations(boxes) {
  const width = planFrame.clientWidth, height = planFrame.clientHeight;
  const [a, b] = boxes;
  const gap = 12;
  const across = width >= a.width + b.width + gap;
  const stacked = height >= a.height + b.height + gap;
  const horizontal = across && (!stacked || Math.abs(a.left - b.left) >= a.width);
  const axis = horizontal ? "left" : "top";
  const size = horizontal ? "width" : "height";
  const first = a[axis] <= b[axis] ? 0 : 1;
  const space = (horizontal ? width : height) - a[size] - b[size] - gap;

  let best, longest = -1;
  for (let attempt = 0; attempt < 24; attempt++) {
    const targets = boxes.map(box => ({
      left: Math.random() * Math.max(0, width - box.width),
      top: Math.random() * Math.max(0, height - box.height),
    }));
    if (space >= 0) {
      const start = Math.random() * space;
      const end = Math.random() * space;
      targets[first][axis] = Math.min(start, end);
      targets[1 - first][axis] = Math.max(start, end) + boxes[first][size] + gap;
    } else {
      // On very short phones, preserve the scrollable stack and drift sideways.
      targets.forEach((target, i) => { target.top = boxes[i].top; });
    }

    const moves = targets.map((target, i) => ({
      dx: target.left - boxes[i].left, dy: target.top - boxes[i].top,
    }));
    // Avoid a barely visible move if a destination is near its starting point.
    const shortest = Math.min(...moves.map(({dx, dy}) => Math.hypot(dx, dy)));
    if (shortest > longest) {
      best = moves;
      longest = shortest;
    }
    if (longest >= 70) break;
  }
  return best;
}

function glide() {
  const frame = planFrame.getBoundingClientRect();
  const boxes = cards.map(snapshot => snapshot(frame));
  const moves = destinations(boxes);
  const start = performance.now();
  function step(now) {
    const u = Math.max(0, Math.min(1, (now - start) / 4000));
    const progress = u * u * (3 - 2 * u);
    boxes.forEach((box, i) => box.shift(moves[i].dx * progress, moves[i].dy * progress));
    if (u < 1) glideFrame = requestAnimationFrame(step);
    else scheduleMotion();
  }
  glideFrame = requestAnimationFrame(step);
}

// Interrupting a glide leaves both cards exactly where they were. Always
// wait a full ten seconds after the last selection or drag is released.
function scheduleMotion() {
  clearTimeout(waitTimer);
  cancelAnimationFrame(glideFrame);
  if (onPage && !document.hidden && !paused && !selectedPlan && !heldPointers.size) {
    waitTimer = setTimeout(glide, 10000);
  }
}

function release(event) {
  if (heldPointers.delete(event.pointerId)) scheduleMotion();
}
document.addEventListener("pointerup", release, true);
document.addEventListener("pointercancel", release, true);
document.addEventListener("visibilitychange", scheduleMotion);
planFrame.addEventListener("scroll", scheduleMotion, { passive: true });

const main = planFrame.closest("main");
main.addEventListener("motionchange", event => {
  paused = event.detail.paused;
  scheduleMotion();
});
new IntersectionObserver(([entry]) => {
  onPage = entry.intersectionRatio >= .95;
  scheduleMotion();
}, { root: main, threshold: .95 }).observe(planFrame);
