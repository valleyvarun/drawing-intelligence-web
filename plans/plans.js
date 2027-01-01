"use strict";

// Plan prices in US dollars.
const PLAN_PRICES = {
  crayon: { monthly: 5, yearly: 25 },
  launcher: { monthly: 15, yearly: 75 },
};

const dollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 0,
});

const planFrame = document.querySelector(".plan-scroll");
const cards = planFrame.querySelectorAll(".plan");
for (const card of cards) {
  const prices = PLAN_PRICES[card.dataset.plan];
  card.querySelector(".monthly-price").textContent = dollars.format(prices.monthly);
  card.querySelector(".yearly-price").textContent = dollars.format(prices.yearly);
}

let onPage = false;
let paused = matchMedia("(prefers-reduced-motion: reduce)").matches;
const schedules = Array.from(cards, enableMovement);

function enableMovement(card) {
  const space = card.parentElement;
  const heldPointers = new Set();
  let waitTimer, glideFrame;

  // Pause only the selected card.
  document.addEventListener("click", event => {
    const inside = card.contains(event.target);
    if (inside === card.classList.contains("is-selected")) return;
    card.classList.toggle("is-selected", inside);
    scheduleMotion();
  });

  const grip = document.createElement("button");
  grip.type = "button";
  grip.className = "plan-grip";
  grip.title = "Drag or use arrow keys to move. Click to reset.";
  grip.setAttribute("aria-label", "Move " + card.querySelector("h2").getAttribute("aria-label") + " card");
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

  // Start near the shared center, then glide throughout each card's space.
  const range = travelRange();
  const stacked = space.clientWidth === planFrame.clientWidth;
  const inward = space === planFrame.firstElementChild ? .3 : -.3;
  translate(((Math.random() - .5) * .3 + (stacked ? 0 : inward)) * range.width,
    ((Math.random() - .5) * .3 + (stacked ? inward : 0)) * range.height);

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
    if (!event.isPrimary || event.button !== 0 || event.target.matches(":disabled")) return;
    heldPointers.add(event.pointerId);
    scheduleMotion();
    suppressClick = false;
    if (event.target.closest(".button, .plan-price")) return;
    if (event.pointerType === "touch" && !event.target.closest(".plan-grip, h2")) return;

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
    if (onPage && !document.hidden && !paused && !card.classList.contains("is-selected") && !heldPointers.size) {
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
planFrame.addEventListener("scroll", scheduleAllCards, { passive: true });

const main = planFrame.closest("main");
main.addEventListener("motionchange", event => {
  paused = event.detail.paused;
  scheduleAllCards();
});
new IntersectionObserver(([entry]) => {
  onPage = entry.intersectionRatio >= .95;
  scheduleAllCards();
}, { root: main, threshold: .95 }).observe(planFrame);
