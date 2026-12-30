"use strict";

// All positions here are in the poster's 1440 × 2160 drawing space.
// The skyline follows the upper hill on either side of the code buildings.
// A balloon becomes visible as its envelope clears this contour.
const skyline = new Path2D(`M-10000 -50000 H12000 V1260 L1396 1259
  Q1210 1222 1026 1293 Q845 1140 653 1112
  C494 1098 331 1240 201 1344 Q104 1346 42 1371 H-10000Z`);

function drawSky(ctx, art, t, top, height, screenWidth, margin = 0) {
  const { sin, cos } = Math;
  function sprite(rect, x, y, size = 1, angle = 0) {
    const [sx, sy, w, h] = rect;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(size, size);
    ctx.translate(-sx - w / 2, -sy - h / 2);
    if (rect === near) ctx.clip(new Path2D("M224 417 L258 381 H400 V419 L680 449 V510 H223Z"));
    art(ctx, ...rect);
    ctx.restore();
  }

  const near = [219, 381, 454, 124];
  const far = [105, 195, 316, 91];
  const wisps = [573, 307, 295, 83];
  const balloon = [1202, 95, 138, 210];
  const smaller = [1082, 233, 90, 134];

  // Each flock has three families. Vary the phase down the V so a turn travels
  // from the leader to the two trailing groups, then down to the smallest chick.
  function flock(x, y, size, phase, direction, offset, side = false) {
    // Use the resting position so crossing a frame edge never changes the flock.
    const inHero = y < top + height;
    const flightTime = inHero ? t * .85 : t;
    if (inHero) size *= 1.2;
    const edge = direction > 0 ? 1590 + margin : -155 - margin;
    const entry = side ? edge : 1438 - edge;
    // Keep departures staggered on a common clock, even after many loops.
    // Longer crossings get more time, so the flocks glide at a similar pace.
    const period = side ? 20 : 40;
    const hold = side ? 9.5 : 13;
    const out = Math.abs(edge - x), back = Math.abs(entry - x);
    const outbound = (period - hold) * out / (out + back);
    const inbound = period - hold - outbound;
    const cycle = (flightTime + offset) % period;
    const leaving = cycle < hold + outbound;
    const away = leaving ? Math.max(0, (cycle - hold) / outbound)
      : (period - cycle) / inbound;
    const distance = ((leaving ? edge : entry) - x) * away * away * (2 - away);
    const travel = Math.min(1, away * 4);
    const wave = distance / 58 + phase;
    const lift = Math.min(40, height * .038) * travel;
    ctx.save();
    ctx.translate(x + distance + 36 * sin(.34 * flightTime + phase), y + 12 * sin(.63 * flightTime + phase));
    ctx.scale(-direction * size, size);
    for (const [dx, dy, delay] of [[0, 0, 0], [87, -39, .45], [99, 28, .75]]) {
      const beat = flightTime * 2.65 + phase - delay;
      const bx = dx - 85 + 4 * cos(beat * .43);
      const by = dy + 5 * sin(beat) + lift * sin(wave - .38 * delay) / size;
      sprite([1107, 695, 33, 40], bx, by, 1, .13 * sin(beat));
      sprite([1138, 686, 27, 29], bx + 28, by - 14 + 3 * sin(beat - .7), 1, .17 * sin(beat - .7));
      sprite([1136, 715, 30, 33], bx + 28, by + 16 + 4 * sin(beat - .9), 1, .14 * sin(beat - .9));
      sprite([1091, 726, 22, 20], bx - 23, by + 20 + 4 * sin(beat + .6), 1, .12 * sin(beat + .6));
      sprite([1089, 702, 19, 19], bx - 26, by - 9, 1, .36 * sin(beat * 2));
    }
    ctx.restore();
  }

  const narrow = screenWidth < 880 && height > 950;
  const y = fraction => top + height * fraction;
  const ease = u => u * u * (3 - 2 * u);

  // Flights overlap. The next balloon can peek over the ridge while the
  // previous one is still leaving the sky two windows above it.
  function flights(rect, ageAtStart, phase, size) {
    const large = rect === balloon;
    const period = 29, climb = 21, hover = 16, exit = 10;
    const clock = t + ageAtStart;
    const latest = Math.floor(clock / period);
    for (let n = latest - 1; n <= latest; n++) {
      const age = clock - n * period;
      if (age > climb + hover + exit) continue;
      const rise = 1 - Math.max(0, 1 - age / climb) ** 1.55;
      const leave = Math.max(0, (age - climb - hover) / exit);
      const wind = t * .25 + phase + n * 1.7;
      const fromLeft = !large && n % 2 !== 0;
      const startX = fromLeft ? 172 : large ? 1260 : narrow ? 1160 : 1014;
      const endX = large ? (narrow ? 1180 : 1248 + margin * .83)
        : fromLeft ? (narrow ? 474 : 349 - margin * .66)
        : (narrow ? 915 : 1064 + margin * .67);
      const hoverY = y(large ? (narrow ? .19 : .25) : (narrow ? .13 : .42));
      const startY = 1380 + rect[3] * size * .6;
      const endY = top - size * (rect[3] / 2 + 54);
      const zoom = size * (.77 + .23 * rise);
      const drift = narrow ? ease(Math.max(0, (rise - .84) / .16)) : rise;
      const x = startX + (endX - startX) * drift;
      const altitude = startY + (hoverY - startY) * rise + (endY - hoverY) * ease(leave);
      sprite(rect, x + zoom * (42 * sin(wind) + 9 * cos(wind * 2)),
        altitude + zoom * (28 * cos(wind * 1.57) + 7 * sin(wind * 2.6)),
        zoom, .065 * sin(wind * 2.8));
    }
  }

  const highCloudScale = 1.3;
  const leftCloudScale = highCloudScale * .9;
  const cloudX = narrow ? 1090 : 986 + margin * .59;
  sprite(wisps, cloudX + 22 * sin(.16 * t), y(narrow ? .315 : .225) + 5 * cos(.32 * t),
    (narrow ? .92 : .69) * highCloudScale);

  ctx.save();
  ctx.clip(skyline);
  flights(balloon, 27, .35, narrow ? 1.32 : 1.03);
  flights(smaller, 19, 3.4, narrow ? 1.13 : 1.04);
  ctx.restore();

  if (narrow) {
    sprite(far, 323 + 36 * sin(.26 * t), y(.19), 1.15 * leftCloudScale);
    flock(186, y(.30), .8, 3, -1, 7, true);
    sprite(near, 239 + 38 * sin(.18 * t), y(.68), .78);
    sprite(wisps, 1204 + 40 * cos(.25 * t), y(.67), .8);
  } else {
    sprite(far, 266 - margin * .82 + 24 * sin(.21 * t), y(.22) + 10 * cos(.41 * t), .92 * leftCloudScale);
    flock(225 - margin * .78, y(.43), .61, 4, -1, 7, true);
    sprite(near, 302 - margin * .71 + 48 * sin(.18 * t), y(.62) + 12 * sin(.33 * t), .96);
  }

  // Upper crossings stay above the lettering. The two flocks beside the
  // copy use shorter routes so they never fly through the words.
  flock(530 - margin * .38, y(narrow ? .08 : .115), narrow ? .85 : .54, 1.2, -1, 6);
  const upperRoute = narrow ? Math.min(y(.235), y(.31) - 190) : y(.132);
  flock(885 + margin * .36, upperRoute, narrow ? .75 : .62, 3.6, -1, .3);
  flock(1248 + margin * .85, y(.56), narrow ? .77 : .54, 2.5, 1, 0, true);
  flock(460, y(.88), narrow ? .97 : .71, 1.8, -1, 12.8);
  sprite(wisps, 695 + 48 * sin(.24 * t), y(narrow ? .8 : .76) + 9 * cos(.45 * t), narrow ? 1.12 : .9);

  // On tall screens, let the open sky continue down into the second frame.
  if (height > 2050) {
    const drift = 55 * sin(.34 * t);
    sprite(near, 401 + drift, y(1.54), 1.26);
    flock(1117 - drift, y(1.49), 1.07, 2.7, 1, 3);
  }
  if (height > 1050) {
    sprite(near, 323 + 62 * sin(.23 * t), y(1.02), .95);
    if (height > 1650) {
      sprite(far, 863 + 94 * cos(.23 * t), y(1.31), 1.28);
      flock(370, y(1.35), .86, 2.2, -1, 6);
    }
  }
  flock(1194 + margin * .64, 746, .97, .4, 1, 8);

  // Cloud-to-cloud routes connect to the city layer below.
  ctx.save();
  ctx.strokeStyle = DRAWING_INTELLIGENCE_PURPLE;
  ctx.lineWidth = 2.35;
  ctx.lineCap = "round";
  ctx.setLineDash([10, 6]);
  ctx.lineDashOffset = -t * 7;
  ctx.stroke(new Path2D("M659 723 Q779 683 836 589 M558 748 Q497 866 434 941 M625 746 Q545 845 484 941 M673 750 Q820 848 905 864 M905 585 C892 652 952 751 995 823"));
  ctx.restore();

  // The actual illustrations overlap the routes. Clip off the few stray dashes
  // just outside the cloud silhouettes while keeping their textured edges.
  ctx.save();
  ctx.translate(23 * sin(.24 * t), 6 * sin(.49 * t));
  ctx.clip(new Path2D("M109 745 L119 684 L125 589 H349 L478 689 L557 730 L692 697 L730 715 L777 753 L753 771 L688 767 L636 774 L546 775 L453 771 L106 778Z"));
  art(ctx, 109, 588, 660, 188);
  ctx.restore();
  ctx.save();
  ctx.translate(29 * sin(.21 * t + .7), 6 * sin(.46 * t + .5));
  ctx.clip(new Path2D("M727 592 L770 548 L987 544 L1095 446 H1334 V618 L966 610 L901 604 L814 605 L729 609Z"));
  art(ctx, 728, 446, 607, 164);
  ctx.restore();
}
