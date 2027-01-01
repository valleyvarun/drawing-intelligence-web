"use strict";

(() => {
  let paper;
  const main = document.querySelector("main");
  const controls = document.querySelector(".motion-toggle");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const frames = Array.from(main.querySelectorAll(".poster"), (canvas, index) => ({
    canvas, index, ctx: canvas.getContext("2d", { alpha: false }),
  }));
  if (!frames.length || frames.some(frame => !frame.ctx)) return;

  // One drawing space and clock for all the windows. The gutters and borders
  // consume no drawing space. Each canvas clips exactly one consecutive slice.
  const left = 41.6, width = 1355, hillside = 1380;
  let paused = reduced.matches, request, lastTick, time = 0;
  let cityStart = paused ? -12 : null;
  let crabStart = null;

  function art(ctx, x, y, w, h) {
    const ratio = paper.width / 1440;
    ctx.drawImage(paper, x * ratio, y * ratio, w * ratio, h * ratio, x, y, w, h);
  }

  function paint(ctx, from, height, screenWidth, margin) {
    const to = from + height;
    const bank = Math.max(0, height - 875) * .53;
    if (from < 945) drawSky(ctx, art, time, hillside - 2 * height, height, screenWidth, margin);
    if (to > 430 && from < 2140 + bank) {
      if (to > 940) {
        ctx.save();
        drawHills.clipTerrain(ctx);
        drawFriends.clipTerrain(ctx);
        drawCity.terrain(ctx, art, left, width);
        ctx.restore();
        art(ctx, 1340, 1730, 56.6, 23);
        extendHills(ctx, art, bank);
        if (margin > .01) extendLandscape(ctx, margin);
      }
      if (from < 1380) drawCity(ctx, art, cityStart === null ? 0 : time - cityStart, time);
      if (to > 810) {
        const crabTime = from >= hillside && crabStart !== null ? time - crabStart : null;
        drawHills(ctx, art, time, crabTime);
      }
      if (to > 1290) drawFriends(ctx, art, time, bank);
      if (to > 1725) {
        ctx.save();
        ctx.translate(0, bank);
        drawRiver(ctx, art, time, Math.max(0, 760 - height), margin);
        ctx.restore();
      }
    }
    // Continue the current below the boat on portrait screens.
    if (to > 2170 + bank) drawRipples(ctx, time, 2170 + bank, from, to);
  }

  function render() {
    const viewport = main.getBoundingClientRect();
    const rect = frames[0].canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const density = Math.min(Math.max(devicePixelRatio, width / rect.width), 2560 / rect.width, 4096 / rect.height);
    const w = Math.round(rect.width * density), h = Math.round(rect.height * density);
    // Measure the frame in poster units using ONE scale for both axes.
    // Keep the hillside at the second seam and give spare height to the sky.
    // On very wide displays, make room on the sides for the river to continue.
    const scale = Math.min(w / width, h / 710);
    const height = h / scale;
    const margin = Math.max(0, (w / scale - width) / 2);
    const visible = frames.filter(({canvas}) => {
      const bounds = canvas.getBoundingClientRect();
      return bounds.bottom > viewport.top && bounds.top < viewport.bottom;
    });
    if (cityStart === null && visible.includes(frames[1])) cityStart = time;
    if (crabStart === null && visible.includes(frames[2])) crabStart = time;
    for (const {canvas, ctx, index} of visible) {
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        ctx.imageSmoothingQuality = "high";
      }
      const from = hillside + (index - 2) * height;
      ctx.save();
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, w, h);
      ctx.scale(scale, scale);
      ctx.translate(margin - left, -from);
      paint(ctx, from, height, rect.width, margin);
      ctx.restore();
    }
  }

  function tick(now) {
    if (lastTick == null || now - lastTick >= 1000 / 30 - 1) {
      if (lastTick != null) time += Math.min(now - lastTick, 100) / 1000;
      lastTick = now;
      render();
    }
    request = requestAnimationFrame(tick);
  }

  function playback() {
    cancelAnimationFrame(request);
    lastTick = null;
    main.dispatchEvent(new CustomEvent("motionchange", { detail: { paused } }));
    controls.setAttribute("aria-label", paused ? "Play animation" : "Pause animation");
    controls.querySelector("path").setAttribute("d", paused ? "M5 2l11 7-11 7z" : "M4 3h3v12H4zm7 0h3v12h-3z");
    render();
    if (!paused && !document.hidden) request = requestAnimationFrame(tick);
  }

  async function prepareArtwork() {
    const lines = new Image(), fills = new Image();
    lines.src = "assets/poster.webp";
    fills.src = "assets/poster-fill.webp";
    await Promise.all([lines.decode(), fills.decode()]);
    // Tint only the pen strokes, then put white paper behind closed shapes.
    // Leave the space outside the silhouettes completely transparent.
    const sheet = document.createElement("canvas");
    sheet.width = lines.naturalWidth;
    sheet.height = lines.naturalHeight;
    const ink = sheet.getContext("2d", { willReadFrequently: true });
    ink.drawImage(lines, 0, 0);
    ink.globalCompositeOperation = "source-in";
    ink.fillStyle = DRAWING_INTELLIGENCE_PURPLE;
    ink.fillRect(0, 0, sheet.width, sheet.height);
    ink.globalCompositeOperation = "destination-over";
    ink.drawImage(fills, 0, 0);
    drawCity.repairLabels(ink, sheet.width / 1440);
    return typeof createImageBitmap === "function" ? createImageBitmap(sheet) : sheet;
  }

  prepareArtwork().then(artwork => {
    paper = artwork;
    // Use the very same ink for the lettering, including when opened locally.
    const title = document.createElement("canvas");
    title.setAttribute("aria-hidden", "true");
    title.width = 1000;
    title.height = 318;
    const label = title.getContext("2d");
    label.scale(2, 2);
    label.translate(-460, -87);
    art(label, 460, 87, 500, 159);
    document.getElementById("hero-title").append(title);
    const observer = new ResizeObserver(render);
    observer.observe(frames[0].canvas);
    main.addEventListener("scroll", render, { passive: true });
    controls.hidden = false;
    controls.addEventListener("click", () => {
      paused = !paused;
      playback();
    });
    reduced.addEventListener("change", () => {
      paused = reduced.matches;
      if (paused) cityStart = time - 12;
      playback();
    });
    document.addEventListener("visibilitychange", playback);
    main.classList.add("poster-ready");
    playback();
  }).catch(error => console.error("Could not prepare the poster", error));
})();
