"use strict";

// Adapted from the Harold artwork in rhino-sketching-tool. All distances are
// in character units (about 250 from crown to sole), and time is in seconds.
(() => {
  const ink = "#795328";
  const skin = "#fff4df";
  const cloth = "#fffdf7";
  const violet = DRAWING_INTELLIGENCE_PURPLE;
  const tau = 2 * Math.PI;
  const { sin, cos, hypot, atan2 } = Math;
  const mix = (a, b, t) => a + (b - a) * t;
  const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
  const smooth = t => t * t * (3 - 2 * t);

  // Repeat the same gesture choices if the page is resized mid-stroke.
  function randomRange(seed) {
    return (a, b) => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return mix(a, b, seed / 4294967296);
    };
  }

  function choreography(width, height, copyWidth, copyHeight, seed, above) {
    const random = randomRange(seed);
    const band = (height - copyHeight) / 2;
    const scale = Math.min(176, width * .14 + 40, band * .69, height * .205) / 250;
    const w = width / scale, h = height / scale;
    const margin = (width - copyWidth) / (2 * scale);
    const lane = band / (2 * scale);
    const baseline = above ? lane : h - lane - 14;
    const side = above ? 1 : -1;
    const keys = [];
    // Each beat sets the travel, crayon angle and reach, and how much
    // weight has come off the feet. Small gestures can take their own time.
    function beat(x, y, angle, reach, air = 0, seconds) {
      const last = keys.at(-1);
      const duration = last ? seconds ?? Math.max(.46, hypot(x - last.x, y - last.y) / random(305, 385)) : 0;
      keys.push({ time: (last?.time ?? 0) + duration, x, y, angle, reach, air });
    }

    // Leave space for both the child and the crayon beside the actual text.
    // On narrow screens the whole drawing stays in the open band instead.
    const wide = margin > 455;
    if (wide) {
      const right = margin - 283;
      const span = h - 2 * lane;
      const sweep = (x, y, angle, air = 1) =>
        beat(97 + x * right, baseline + side * y * span, side * angle, random(110, 132), air);
      const entry = random(.23, .56);
      sweep(-335 / right, entry, .26, 0);
      sweep(-.05, entry, -.04, .12);
      sweep(.6, entry + random(-.12, .12), -.13, .72);
      sweep(.98, .13, -.87);
      sweep(random(.63, .84), .02, -.58);
      sweep(.22, random(.1, .29), .07);
      sweep(.04, random(.55, .78), .77);
      sweep(random(.26, .67), random(.85, 1), .48);
      sweep(.95, random(.61, .8), -.31);
      if (random(0, 1) < .58) {
        sweep(.68, .46, -.56);
        sweep(.34, .54, -.29);
        sweep(.35, .69, .52);
        sweep(.68, .64, -.37);
      }
      sweep(random(.55, .92), .32, -.96);
      beat(margin - 112, baseline + side * 24, side * -.61, 127, .48);
      beat(margin + 100, baseline, -.18, 114);
    } else {
      beat(-218, baseline, .34, 125);
      beat(-20, baseline, -.26, 116, 0, .97);
    }

    const start = keys.at(-1).x;
    const end = wide ? w - margin + 108 : w + 45;
    const count = Math.max(2, Math.round((end - start) / random(395, 520)));
    const step = (end - start) / count;
    const curl = Math.floor(random(0, count));
    for (let i = 0; i < count; i++) {
      const direction = random(0, 1) < .6 ? 1 : -1;
      const intensity = random(.72, 1);
      const gesture = (u, angle, reach, seconds) =>
        beat(start + step * (i + u), baseline, direction * angle * intensity, reach, 0, seconds);
      // Mix loose arcs, a curling backstroke and quick changes of direction.
      // The hand can double back while a foot stays planted.
      const kind = i === curl ? 1 : random(0, 1) < .52 ? 0 : 2;
      if (kind === 0) {
        gesture(.28, .58, 109, step * .28 / 195);
        gesture(.72, -.91, 132, step * .44 / 230);
        gesture(1, -.12, 119, step * .28 / 195);
      } else if (kind === 1) {
        gesture(.32, .48, 130, step * .32 / 201);
        gesture(.5, -.3, 135, step * .18 / 181);
        gesture(.51, -1.03, 112, .36);
        gesture(.52, -.26, 63, .24);
        gesture(.56, .52, 90, .32);
        gesture(.77, .18, 133, step * .21 / 210);
        gesture(1, -.52, 109, step * .23 / 184);
      } else {
        gesture(.27, -.68, 122, step * .27 / 193);
        gesture(.45, .56, 100, step * .18 / 225);
        gesture(.56, -.41, 115, .29);
        gesture(.71, .74, 132, .38);
        gesture(1, -.24, 117, step * .29 / 194);
      }
    }

    if (wide) {
      const span = h - 2 * lane;
      const sweep = (x, y, angle, air = 1) =>
        beat(end + (w - end - 155) * x, baseline + side * span * y,
          angle * side, random(106, 132), air);
      const crest = random(.58, .99);
      sweep(.48, random(-.05, .11), .45, .35);
      sweep(.66, .29, .89);
      sweep(random(.35, .54), crest * .94, .81);
      sweep(random(.09, .22), crest, -.02);
      sweep(.01, crest * .68, -.62);
      sweep(.52, crest * .49, -.42);
      sweep(.98, crest * .76, .55);
      if (random(0, 1) < .48) {
        sweep(.91, .93, .92);
        sweep(.62, .89, -.14);
        sweep(.8, .56, -.88, .78);
        sweep(1.07, .3, -.15, .26);
      } else {
        sweep(1.055, .85, .17, .47);
      }
      beat(w + 150, keys.at(-1).y, -.31, 109);
    } else {
      beat(w + 205, baseline, .17, 121, 0, .87);
    }

    // Let the feet and the loose sleeve trail behind the body through a turn.
    for (const [i, key] of keys.entries()) {
      const prev = keys[i - 1] ?? key;
      const next = keys[i + 1] ?? key;
      key.drift = clamp((next.x - prev.x) / (next.time - prev.time) / 260, -1, 1);
    }

    // Cubic interpolation in time. Limit the tangent at reversals so a
    // small wrist flourish doesn't pull the feet backwards or overshoot.
    function slope(a, b, c, key) {
      if (!a || !c) return 0;
      const before = (b[key] - a[key]) / (b.time - a.time);
      const after = (c[key] - b[key]) / (c.time - b.time);
      if (b.air === 1 && (key === "x" || key === "y")) return .5 * (before + after);
      return before * after <= 0 ? 0 : 2 * before * after / (before + after);
    }

    function at(time) {
      let i = 1;
      while (i < keys.length - 1 && time > keys[i].time) i++;
      const a = keys[i - 1], b = keys[i];
      const dt = b.time - a.time;
      const u = clamp((time - a.time) / dt);
      function value(key) {
        return mix(a[key], b[key], smooth(u)) + u * (1 - u) * dt *
          ((1 - u) * slope(keys[i - 2], a, b, key) - u * slope(a, b, keys[i + 1], key));
      }
      const x = value("x"), y = value("y"), air = value("air");
      const angle = value("angle") + .032 * sin(time * 9.2);
      const reach = value("reach") + 2 * sin(time * 6);
      const tipX = x + 9 + cos(angle) * reach;
      const tipY = y + sin(angle) * reach;
      const drift = value("drift");
      return { time, x, y, air, angle, reach, tipX, tipY, drift };
    }

    return { at, scale, duration: keys.at(-1).time + .86 };
  }

  // The original profile and ear, with a moving eyelid, gaze and mouth.
  const head = new Path2D("M-12-155 C-34-157-51-173-50-194 C-49-217-34-236-12-243 C7-250 27-245 35-232 C41-224 38-216 40-208 L51-209 L49-201 C60-192 62-179 53-169 C45-160 33-156 22-155 Z");
  const ear = new Path2D("M5-201 C-6-208-17-198-12-188 C-9-181-3-177 5-180 M-2-197 Q-8-199-6-192 L-1-188");
  const hair = new Path2D("M-9-237 Q-17-229-17-220 M4-239 Q-4-230-4-221 M18-236 Q15-237 12-232");
  const backHand = new Path2D("M-8-4 L-11 6 Q-13 12-9 11 L-6 8 L-7 17 Q-6 21-3 18 L0 11 L1 20 Q3 23 5 19 L6 11 L9 17 Q13 19 12 14 L10 7 Q16 11 15 6 L8-4Z");
  const grip = new Path2D("M-12-6 Q-5-14 3-10 Q11-13 12-8 Q17-6 14-2 Q18 1 14 5 Q14 11 5 11 L-4 10 Q-13 8-12-6Z");
  const belly = new Path2D("M-6-29 Q-31-24-33 4 C-33 23-43 43-39 65 Q-38 89 0 90 Q36 91 37 54 C36 26 24-18 13-24Z");
  const waist = new Path2D("M-34 47 Q-38 86-5 87 Q34 90 33 47Z");
  const crayon = new Path2D("M-23-7 Q-26 0-23 7 L43 7 L59 1 Q61 0 59-1 L43-7Z");

  function paint(ctx, path, fill, width = 2.7) {
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill(path);
    }
    ctx.lineWidth = width;
    ctx.strokeStyle = ink;
    ctx.stroke(path);
  }

  function face(ctx, look, time) {
    ctx.save();
    ctx.translate(1, -26);
    ctx.rotate(look);
    ctx.translate(-1, 155);
    paint(ctx, head, skin);
    paint(ctx, ear, null, 2.2);
    paint(ctx, hair, null, 2.3);
    ctx.beginPath();
    ctx.ellipse(29, -188, 10, 5.3, -.1, 0, tau);
    ctx.fillStyle = "#f8c49988";
    ctx.fill();
    const blink = smooth(clamp((Math.abs(time % 3.53 - 2.1) - .025) / .085));
    ctx.save();
    ctx.translate(27, -211);
    ctx.scale(1, .1 + .9 * blink);
    ctx.globalAlpha = smooth(clamp(blink * 3));
    paint(ctx, new Path2D("M-5 7 Q-11-11-4-12 Q4-14 6 4"), null, 2.5);
    ctx.beginPath();
    ctx.ellipse(3.3, -1 + look * 6, 2.6, 6, -.19, 0, tau);
    ctx.fillStyle = "#4d321d";
    ctx.fill();
    ctx.restore();
    if (blink < .45) paint(ctx, new Path2D("M22-207 Q27-204 33-208"), null, 2.2);
    paint(ctx, new Path2D("M40-183 Q45-177 53-182"), null, 2.1);
    ctx.restore();
  }

  // The support foot moves back by exactly the distance the hip advances.
  // During swing, roll the heel up, bend the knee and lead with the toe.
  function leg(ctx, phase, far, bob, air, kick, drift) {
    const p = (phase + (far ? .5 : 0)) % 1;
    const u = clamp((p - .5) * 2);
    const lift = sin(Math.PI * u);
    const groundX = p < .5 ? 38 - p * 152 : mix(-38, 38, smooth(u));
    const footX = mix(groundX, -7 - drift * 36 + 32 * sin(kick), air);
    const footY = mix(119 - lift * (17 + 5 * cos(u * Math.PI)), 103 + 11 * sin(kick + .7) - 9 * Math.abs(drift), air);
    const heel = -.15 * Math.exp(-((Math.min(p, 1 - p) * 17) ** 2));
    const roll = mix(.51 * sin(tau * u) * lift + heel, .42 + .36 * drift - .43 * sin(kick), air);
    const hipX = far ? -10 : 7;
    const hipY = 72 + bob;
    const kneeX = mix(hipX, footX, .49) + 5 + mix(14 * lift, 18, air);
    const kneeY = mix(hipY, footY, .47) + Math.min(0, footX * .13);
    const shoe = (x, y) => [footX + cos(roll) * x - sin(roll) * y, footY + sin(roll) * x + cos(roll) * y];
    const outline = new Path2D();
    outline.moveTo(hipX - 21, hipY - 12);
    outline.quadraticCurveTo(kneeX - 23, kneeY, ...shoe(-13, -5));
    outline.bezierCurveTo(...shoe(-15, 9), ...shoe(-11, 13), ...shoe(1, 13));
    outline.quadraticCurveTo(...shoe(30, 15), ...shoe(31, 9));
    outline.quadraticCurveTo(...shoe(32, 1), ...shoe(13, -2));
    outline.quadraticCurveTo(kneeX + 24, kneeY - 4, hipX + 20, hipY - 13);
    paint(ctx, outline, far ? "#f5ecda" : cloth);
    const fold = new Path2D();
    fold.moveTo(...shoe(6, -5));
    fold.quadraticCurveTo(...shoe(8, -1), ...shoe(16, 1));
    paint(ctx, fold, null, 1.7);
  }

  // A round, tapered sleeve around the shoulder, elbow and cuff.
  function sleeve(ctx, sx, sy, ex, ey, wx, wy, color) {
    const a = atan2(ey - sy, ex - sx), b = atan2(wy - ey, wx - ex);
    const offset = (x, y, angle, r) => [x - sin(angle) * r, y + cos(angle) * r];
    const path = new Path2D();
    path.moveTo(...offset(sx, sy, a, 16));
    path.quadraticCurveTo(...offset(ex, ey, a, 23), ...offset(wx, wy, b, 11));
    path.quadraticCurveTo(wx + 6 * cos(b), wy + 6 * sin(b), ...offset(wx, wy, b, -11));
    path.quadraticCurveTo(...offset(ex, ey, b, -22), ...offset(sx, sy, a, -16));
    path.quadraticCurveTo(sx - 21 * cos(a), sy - 21 * sin(a), ...offset(sx, sy, a, 16));
    paint(ctx, path, color);
  }

  function drawChild(ctx, pose, lookAhead) {
    const { time, x, y, angle, air, tipX, tipY, drift } = pose;
    const phase = ((x / 152) % 1 + 1) % 1;
    const swing = cos(tau * phase);
    const kick = time * 3.85;
    const bob = mix(3.6 * cos(2 * tau * phase - .5), 3 * sin(kick), air);
    const lean = .06 + angle * .075 + .025 * swing * (1 - air) + .18 * air * drift;
    ctx.save();
    ctx.translate(x, y);
    ctx.lineCap = ctx.lineJoin = "round";

    if (air < 1) {
      ctx.beginPath();
      ctx.ellipse(0, 133, 63, 4, 0, 0, tau);
      ctx.fillStyle = "rgba(121,83,40," + .11 * (1 - air) + ")";
      ctx.fill();
    }
    leg(ctx, phase, true, bob, air, kick + Math.PI, drift);
    function torso() {
      ctx.save();
      ctx.translate(0, 72 + bob);
      ctx.rotate(lean);
      ctx.translate(0, -72);
    }
    torso();
    const trail = mix(.45 + .61 * swing, .80 + .41 * drift + .32 * sin(kick - .4), air);
    ctx.save();
    ctx.translate(-17, 3);
    ctx.rotate(trail);
    ctx.translate(0, 62);
    ctx.rotate(-.28);
    paint(ctx, backHand, skin, 2.2);
    ctx.restore();
    sleeve(ctx, -17, 3, -23 - 32 * sin(trail), 3 + 32 * cos(trail),
      -17 - 61 * sin(trail), 3 + 61 * cos(trail), "#f7f1e5");
    paint(ctx, belly, cloth);
    ctx.restore();
    leg(ctx, phase, false, bob, air, kick, drift);
    torso();
    ctx.fillStyle = cloth;
    ctx.fill(waist);
    paint(ctx, new Path2D("M-16-25 Q-3-13 17-22 M-33 55 Q-30 59-22 59"), null, 1.8);
    face(ctx, .4 * lookAhead + .06 + .03 * sin(7 * time) - lean, time);
    ctx.restore();

    // Solve the elbow after the body has moved. The crayon's local tip
    // (60, 0) must always land on the last painted point of the line.
    const sx = 72 * sin(lean), sy = 72 * (1 - cos(lean)) + bob;
    const pitch = angle - .26 + .09 * sin(time * 5.2) - .54 * clamp((97 - pose.reach) / 32);
    const wx = tipX - x - 60 * cos(pitch);
    const wy = tipY - y - 60 * sin(pitch);
    const dx = wx - sx, dy = wy - sy;
    const dist = Math.max(.1, hypot(dx, dy));
    const bend = Math.sqrt(Math.max(64, 43 * 43 - .25 * dist * dist));
    const ex = sx + dx / 2 - bend * dy / dist;
    const ey = sy + dy / 2 + bend * dx / dist;
    const cuff = atan2(wy - ey, wx - ex);
    sleeve(ctx, sx, sy, ex, ey, wx - 8 * cos(cuff), wy - 8 * sin(cuff), cloth);
    ctx.translate(wx, wy);
    ctx.rotate(pitch);
    ctx.fillStyle = violet;
    ctx.fill(crayon);
    ctx.fillStyle = violet;
    ctx.fillRect(35, -7, 3, 14);
    ctx.fillRect(-20, -7, 3, 14);
    ctx.fillStyle = "#fff7";
    ctx.fillRect(15, -5, 17, 2);
    paint(ctx, grip, skin, 2.2);
    paint(ctx, new Path2D("M14-2 L7-2 M14 4 L8 4 M-4-8 Q0-3 6-6"), null, 1.7);
    ctx.restore();
  }

  // Accumulate wax on a separate sheet. Only the new bit of the stroke
  // is drawn each frame. A fixed sampling interval keeps the texture and
  // curvature consistent regardless of the display's refresh rate.
  function createScene(ctx, paper, seed, above) {
    const wax = paper.getContext("2d");
    let motion, last, sample, grain, previousPose, scale;
    const rate = 120;

    function reset() {
      wax.clearRect(0, 0, paper.width / scale, paper.height / scale);
      wax.lineCap = "round";
      grain = randomRange(seed);
      sample = 0;
      previousPose = null;
      last = motion.at(0);
    }

    function resize(width, height, copyWidth, copyHeight) {
      motion = choreography(width, height, copyWidth, copyHeight, seed, above);
      if (paper.width !== ctx.canvas.width) paper.width = ctx.canvas.width;
      if (paper.height !== ctx.canvas.height) paper.height = ctx.canvas.height;
      scale = paper.width / width * motion.scale;
      wax.setTransform(scale, 0, 0, scale, 0, 0);
      reset();
    }

    function stroke(a, b) {
      const dx = b.tipX - a.tipX, dy = b.tipY - a.tipY;
      const length = hypot(dx, dy) || 1;
      const pressure = 9.8 + 1.4 * sin(b.time * 3.1) + .75 * sin(b.time * 13) + grain(-.6, .6);
      wax.lineWidth = pressure;
      wax.strokeStyle = violet;
      wax.beginPath();
      wax.moveTo(a.tipX, a.tipY);
      wax.lineTo(b.tipX, b.tipY);
      wax.stroke();
      // Tiny skips in the pigment and a broken outer edge.
      for (let i = 0; i < length * 1.4; i++) {
        const offset = grain(-.6, .6) * pressure;
        const t = grain(0, 1);
        wax.fillStyle = Math.abs(offset) > pressure * .47 ? violet + "77" : "#ffffff40";
        wax.fillRect(a.tipX + dx * t - dy * offset / length, a.tipY + dy * t + dx * offset / length,
          grain(.5, 2.3), grain(.5, 1.9));
      }
    }

    function render(time) {
      if (time * rate < sample) reset();
      while (sample < Math.floor(time * rate)) {
        const next = motion.at(++sample / rate);
        stroke(last, next);
        last = next;
      }
      const pose = motion.at(time);
      const alpha = smooth(clamp((motion.duration - time) / .86));
      // Repaint only Harold's neighborhood until the entire stroke fades.
      ctx.save();
      if (previousPose && alpha === 1) {
        const left = Math.floor((Math.min(previousPose.x, pose.x) - 165) * scale);
        const top = Math.floor((Math.min(previousPose.y, pose.y) - 165) * scale);
        const width = Math.ceil((Math.abs(previousPose.x - pose.x) + 335) * scale);
        const height = Math.ceil((Math.abs(previousPose.y - pose.y) + 335) * scale);
        ctx.clearRect(left, top, width, height);
        ctx.drawImage(paper, left, top, width, height, left, top, width, height);
      } else {
        ctx.clearRect(0, 0, paper.width, paper.height);
        ctx.globalAlpha = alpha;
        ctx.drawImage(paper, 0, 0);
      }
      previousPose = pose;
      ctx.scale(scale, scale);
      // Finish the fraction of a sample between the last mark and the tip.
      ctx.lineWidth = wax.lineWidth;
      ctx.strokeStyle = violet;
      ctx.beginPath();
      ctx.moveTo(last.tipX, last.tipY);
      ctx.lineTo(pose.tipX, pose.tipY);
      ctx.stroke();
      drawChild(ctx, pose, motion.at(time + .08).angle);
      ctx.restore();
    }

    return { resize, render, get duration() { return motion.duration; } };
  }

  const canvas = document.querySelector(".hero-art");
  const ctx = canvas?.getContext("2d");
  if (!ctx) return;
  const copy = document.querySelector(".hero-copy");
  const toggle = document.querySelector(".motion-toggle");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const paper = document.createElement("canvas");
  let above = false;
  let scene, elapsed, previous, frame;
  let paused = reduced.matches;
  let visible = true;

  function resize() {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const progress = scene ? elapsed / scene.duration : paused ? .56 : .45;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    scene ??= createScene(ctx, paper, Math.random() * 2 ** 32, above);
    scene.resize(width, height, copy.offsetWidth, copy.offsetHeight);
    elapsed = progress * scene.duration;
    scene.render(elapsed);
  }

  function tick(now) {
    if (previous != null) elapsed += Math.min(now - previous, 64) / 1000;
    previous = now;
    if (elapsed >= scene.duration) {
      above = !above;
      scene = createScene(ctx, paper, Math.random() * 2 ** 32, above);
      scene.resize(canvas.clientWidth, canvas.clientHeight, copy.offsetWidth, copy.offsetHeight);
      elapsed = 0;
    }
    scene.render(elapsed);
    frame = requestAnimationFrame(tick);
  }

  function playback() {
    cancelAnimationFrame(frame);
    previous = null;
    toggle.setAttribute("aria-label", paused ? "Play animation" : "Pause animation");
    toggle.querySelector("path").setAttribute("d", paused ? "M5 2l11 7-11 7z" : "M4 3h3v12H4zm7 0h3v12h-3z");
    if (visible && !paused && !document.hidden) frame = requestAnimationFrame(tick);
  }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  observer.observe(copy);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      playback();
    }).observe(canvas);
  }
  toggle.hidden = false;
  toggle.addEventListener("click", () => {
    paused = !paused;
    playback();
  });
  reduced.addEventListener("change", () => {
    paused = reduced.matches;
    playback();
  });
  document.addEventListener("visibilitychange", playback);
  resize();
  playback();
})();
