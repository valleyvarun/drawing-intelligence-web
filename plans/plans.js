"use strict";

const main = document.querySelector("main");
const cards = main.querySelectorAll(".plan, .contact-form");
const visibleFrames = new Set();

let editing = false;
let paused = matchMedia("(prefers-reduced-motion: reduce)").matches;
const schedules = Array.from(cards, enableMovement);

function enableMovement(card) {
  const contact = card.matches(".contact-form");
  const frame = card.closest(".plan-scroll, .contact-scroll");
  const space = card.parentElement;
  const heldPointers = new Set();
  let waitTimer, glideFrame;

  // Pause only the selected card.
  document.addEventListener("click", event => {
    if (contact && event.target.closest("dialog")) return;
    const inside = !editing && card.contains(event.target);
    if (inside === card.classList.contains("is-selected")) return;
    card.classList.toggle("is-selected", inside);
    scheduleMotion();
  });

  if (contact) {
    // Keyboard focus can arrive without a click, even halfway through a glide.
    card.addEventListener("focusin", scheduleMotion);
    card.addEventListener("focusout", () => queueMicrotask(scheduleMotion));
    document.addEventListener("close", scheduleMotion, true);
  }

  const heading = card.querySelector("h2");
  const grip = document.createElement("button");
  grip.type = "button";
  grip.className = "plan-grip";
  grip.title = "Drag or use arrow keys to move. Click to reset.";
  grip.setAttribute("aria-label", "Move " + (heading.getAttribute("aria-label") || heading.textContent) + " card");
  grip.setAttribute("aria-description", grip.title);
  card.prepend(grip);

  let x = 0, y = 0, drag = null, suppressClick = false;

  // Offsets are relative to the centered resting position.
  function translate(dx, dy) {
    x = dx;
    y = dy;
    card.style.translate = x + "px " + y + "px";
  }

  function travelRange() {
    const box = card.getBoundingClientRect();
    return {
      width: Math.max(0, space.clientWidth - box.width),
      height: Math.max(0, space.clientHeight - box.height),
    };
  }

  const range = travelRange();
  if (contact) {
    // Start on the left bank, or below the boat on portrait screens.
    const portrait = space.clientHeight > space.clientWidth;
    translate(portrait ? 0 : -.38 * range.width, (portrait ? .5 : .2) * range.height);
  } else {
    const stacked = space.clientWidth === frame.clientWidth;
    const inward = space === frame.firstElementChild ? .3 : -.3;
    translate(((Math.random() - .5) * .3 + (stacked ? 0 : inward)) * range.width,
      ((Math.random() - .5) * .3 + (stacked ? inward : 0)) * range.height);
  }

  function move(dx, dy) {
    const { width, height } = travelRange();
    translate(Math.max(-width / 2, Math.min(width / 2, dx)),
      Math.max(-height / 2, Math.min(height / 2, dy)));
  }

  function reset() {
    x = y = 0;
    card.style.removeProperty("translate");
    scheduleMotion();
  }

  card.addEventListener("pointerdown", event => {
    if (editing || !event.isPrimary || event.button !== 0 || event.target.matches(":disabled")) return;
    heldPointers.add(event.pointerId);
    scheduleMotion();
    suppressClick = false;
    if (event.target.closest(".button, .plan-price, textarea, a")) return;
    if ((contact || event.pointerType === "touch") && !event.target.closest(".plan-grip, h2")) return;

    drag = { id: event.pointerId, startX: event.clientX, startY: event.clientY, x, y };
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
    move(drag.x + event.clientX - drag.startX, drag.y + event.clientY - drag.startY);
  });

  function finish(event) {
    if (drag?.id !== event.pointerId) return;
    drag = null;
    card.classList.remove("is-dragging");
  }

  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    card.addEventListener(type, finish);
  }

  // A drag can still generate a browser click. Keep it out of card selection.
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
    move(x + delta[0], y + delta[1]);
  });

  const observer = new ResizeObserver(() => {
    scheduleMotion();
    if (x || y) move(x, y);
  });
  observer.observe(space);
  observer.observe(card);

  function glide() {
    const { width, height } = travelRange();
    const startX = x, startY = y;
    // Avoid tiny glides when there is room for a more visible move.
    let dx, dy, longest = -1;
    for (let attempt = 0; attempt < 24; attempt++) {
      const moveX = (Math.random() - .5) * width - startX;
      const moveY = (Math.random() - .5) * height - startY;
      const distance = Math.hypot(moveX, moveY);
      if (distance > longest) {
        dx = moveX;
        dy = moveY;
        longest = distance;
      }
      if (longest >= 70) break;
    }

    const start = performance.now();
    function step(now) {
      const u = Math.max(0, Math.min(1, (now - start) / 4000));
      const progress = u * u * (3 - 2 * u);
      translate(startX + dx * progress, startY + dy * progress);
      if (u < 1) glideFrame = requestAnimationFrame(step);
      else scheduleMotion();
    }
    glideFrame = requestAnimationFrame(step);
  }

  // Resume ten seconds after the last selection or drag.
  function scheduleMotion() {
    clearTimeout(waitTimer);
    cancelAnimationFrame(glideFrame);
    if (contact && (card.matches(":focus-within") || document.querySelector("dialog[open]"))) return;
    if (visibleFrames.has(frame) && !document.hidden && !paused && !editing && !card.classList.contains("is-selected") && !heldPointers.size) {
      waitTimer = setTimeout(glide, 10000);
    }
  }

  function release(event) {
    if (heldPointers.delete(event.pointerId)) scheduleMotion();
  }
  document.addEventListener("pointerup", release, true);
  document.addEventListener("pointercancel", release, true);
  return scheduleMotion;
}

function scheduleAllCards() {
  schedules.forEach(schedule => schedule());
}
document.addEventListener("visibilitychange", scheduleAllCards);
document.addEventListener("sitemodechange", event => {
  editing = event.detail.editing;
  scheduleAllCards();
});
main.addEventListener("motionchange", event => {
  paused = event.detail.paused;
  scheduleAllCards();
});
const frameObserver = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.intersectionRatio >= .95) visibleFrames.add(entry.target);
    else visibleFrames.delete(entry.target);
  }
  scheduleAllCards();
}, { root: main, threshold: .95 });
for (const frame of main.querySelectorAll(".plan-scroll, .contact-scroll")) {
  frame.addEventListener("scroll", scheduleAllCards, { passive: true });
  frameObserver.observe(frame);
}
