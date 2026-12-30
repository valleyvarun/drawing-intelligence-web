"use strict";

// Coordinates in the poster's 1440 x 2160 drawing space.
const drawRiver = (() => {

  const { sin, cos } = Math;
  const left = new Path2D("M41.5 1730 H225 V1918 L228 1932 L223 1949 L150 1923 L41.5 1755 Z");
  const right = new Path2D(`
    M1030 1730 H1200 V2075 H1030 V2052
    C1128 1996 1178 1927 1184 1848 S1118 1731 1072 1753
    C1172 1764 1205 1966 938 2017
    C810 2034 437 2004 369 1989
    L369 1966 C601 2005 911 2048 1032 1940 L1103 1880 Z`);
  // The hand, neck and sail have separate pivots. Keep the crayon's point and
  // the bottoms of the slippers while excluding the adjacent printed frame.
  const crayon = new Path2D(`
    M1348 2020 L1360 2011 L1402 1982.5 L1408 1982.5 L1410 1995
    L1369 2024 L1373 2038 L1350 2040 Z`);
  const head = new Path2D("M1270 1924 H1377 V1980 Q1370 1998 1336 2007 H1298 L1270 1994 Z");
  const body = new Path2D(`
    M1304 2007 Q1321 2002 1336 2007 Q1342 2011 1347 2018
    C1351 2023 1357 2032 1357 2039 V2115 H1362 V2134 H1299
    L1293 2125 L1284.8 2119 L1286 2117 L1292 2115 H1259 V2022 Z`);
  const sail = new Path2D(`
    M211 1974 L229 1940 L249 1899 L289 1826 L350 1834 V1814 H361
    L363 1973 L367 2014 H359 L356 1993 L210 1981 Z`);
  const hull = new Path2D(`
    M237 2055 V2019 L272 2012 V1991 H304 V2011 L376 2008
    L416 2014 V2055 Z`);

  // Preserve the original two banks and reconnect the short stretch hidden
  // behind the printed sail. Draw fresh, moving ink lines between them.
  function cut(ctx, art, path, x, y, width, height) {
    ctx.save();
    ctx.clip(path);
    art(ctx, x, y, width, height);
    ctx.restore();
  }

  const hiddenBank = new Path2D("M218 1939.5 C268 1954 319 1967 375 1978.5");
  // Omit the printed ripples where the moving current replaces them.
  const banks = new Path2D(`M345 1730 H1200 V2075 H345Z
    M1093 1748 Q1116 1743 1141 1764 L1137 1769 Q1117 1749 1093 1753Z
    M1052 1966 Q1093 1938 1117 1909 L1123 1916 Q1088 1953 1056 1972Z`);
  const streams = [
    "M1068 1751 C1178 1741 1205 1908 1025 1988 S538 2011 364 1996",
    "M1163 1795 C1232 1938 1017 2049 985 2049",
    "M65 1910 C192 2036 480 2038 874 2052",
    "M50 1789 C97 1851 66 1935 329 1991",
    "M73 1994 Q213 2035 431 2042"
  ].map(d => new Path2D(d));

  function current(ctx, t) {
    ctx.save();
    streams.forEach((line, i) => {
      ctx.lineWidth = [2.3, 1.6, 2.2, 1.3, 1.8][i];
      ctx.setLineDash([86, 51, 104, 91, 65, 40, 116, 95]);
      ctx.lineDashOffset = 91 * i + (i < 2 ? -1 : 1) * (56 + 7 * i) * t;
      ctx.stroke(line);
    });
    ctx.restore();
  }

  // Travel around the bend at an even pace in drawing space, then accelerate
  // and grow in perspective as the boat reaches the foreground.
  const course = document.createElementNS("http://www.w3.org/2000/svg", "path");
  course.setAttribute("d", "M1066 1751 C1200 1732 1218 1987 950 2041 C770 2064 345 2061 -93 2061");
  const distance = course.getTotalLength();
  function boat(ctx, art, t, margin) {
    const u = (t / 24 + .63) % 1;
    const along = (distance + margin) * (.48 * u + .52 * u * u);
    const point = course.getPointAtLength(Math.min(distance, along));
    const x = point.x - Math.max(0, along - distance), y = point.y;
    const size = Math.min(1.04, .06 + .59 * u + .68 * u * u);
    ctx.save();
    ctx.translate(x, y + size * (2 * sin(3.8 * t) + sin(5 * t)));
    ctx.scale(size, size);
    // The little broken wake under the hull disappears into the near waves.
    ctx.save();
    ctx.translate(0, 6);
    ctx.setLineDash([42, 13, 70, 16, 38, 24]);
    ctx.lineDashOffset = -35 * t;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-90, 0);
    ctx.quadraticCurveTo(12, 8, 115, -1);
    ctx.stroke();
    ctx.restore();
    ctx.rotate(.024 * sin(3.8 * t + 1.5) + .012 * sin(2.1 * t));
    ctx.translate(-320, -2061);

    // The sail catches a little wind. Its foot stays fixed to the mast.
    ctx.save();
    ctx.translate(360, 2014);
    ctx.rotate(.018 * sin(2.6 * t) + .004 * sin(6.2 * t));
    ctx.translate(-360, -2014);
    cut(ctx, art, sail, 210, 1814, 158, 202);
    ctx.restore();
    cut(ctx, art, hull, 236, 1990, 182, 67);
    ctx.strokeStyle = DRAWING_INTELLIGENCE_PURPLE;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(248, 2054);
    ctx.lineTo(251, 2065);
    ctx.lineTo(396, 2065);
    ctx.lineTo(399, 2054);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function wavelets(ctx, art, t, margin) {
    const shift = (t * 32) % 15.5;
    const wave = new Path2D();
    for (let i = 0; i < 70 + margin / 15.5; i++) {
      const x = 1060 - i * 15.5 - shift;
      const y = 2058 + 1.7 * sin(.016 * x - 2.6 * t) + .7 * cos(.086 * x + t);
      if (!i) wave.moveTo(x, y);
      else wave.quadraticCurveTo(x + 8.1, y + 10, x, y);
    }
    ctx.save();
    // Cut the hull at the moving waterline. The waves meet its sides
    // without painting a white strip over the background.
    const above = new Path2D(wave);
    above.lineTo(-60 - margin, 1500);
    above.lineTo(1400, 1500);
    above.lineTo(1400, 2080);
    ctx.clip(above);
    boat(ctx, art, t, margin);
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    ctx.rect(41.5 - margin, 2050, 989.5 + margin, 35);
    ctx.clip();
    ctx.lineWidth = 5.2;
    ctx.stroke(wave);
    ctx.restore();
  }

  function harold(ctx, art, t, lift, margin) {
    ctx.save();
    ctx.translate(-30 + margin * .76, -lift);
    const swing = .37 * sin(1.65 * t) + .08 * sin(4.95 * t);
    ctx.save();
    ctx.translate(1321, 2005);
    ctx.rotate(.08 * sin(1.65 * t - .8) - .07 * cos(.7 * t));
    ctx.translate(-1321, -2005);
    cut(ctx, art, head, 1270, 1924, 107, 85);
    ctx.restore();
    ctx.save();
    ctx.translate(1351, 2034);
    ctx.rotate(swing);
    ctx.translate(-1351, -2034);
    cut(ctx, art, crayon, 1347, 1982, 64, 59);
    ctx.restore();
    cut(ctx, art, body, 1259, 2003, 104, 131);
    ctx.restore();
  }

  return function drawRiver(ctx, art, t, lift = 0, margin = 0) {
    ctx.save();
    ctx.fillStyle = "white";
    ctx.strokeStyle = DRAWING_INTELLIGENCE_PURPLE;
    ctx.lineJoin = ctx.lineCap = "round";
    ctx.lineWidth = 6.3;
    ctx.stroke(hiddenBank);
    cut(ctx, art, left, 41.5, 1730, 187, 220);
    ctx.save();
    ctx.clip(banks, "evenodd");
    cut(ctx, art, right, 345, 1730, 855, 345);
    ctx.restore();
    if (margin > 0) {
      ctx.beginPath();
      ctx.moveTo(43, 1737.8);
      ctx.bezierCurveTo(-15, 1690, -margin * .55, 1640, 38 - margin, 1662);
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.setLineDash([58, 39, 90, 72]);
      ctx.lineDashOffset = 55 * t;
      ctx.beginPath();
      ctx.moveTo(54, 1893);
      ctx.quadraticCurveTo(-60, 1775, -margin, 1772);
      ctx.moveTo(70, 1994);
      ctx.quadraticCurveTo(-95, 1950, -margin, 1906);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineWidth = 6.3;
    }
    current(ctx, t);
    wavelets(ctx, art, t, margin);
    harold(ctx, art, t, lift, margin);
    ctx.restore();
  };
})();

// Sparse, travelling pen strokes beneath the main current.
function drawRipples(ctx, t, start, from, to) {
  ctx.save();
  ctx.strokeStyle = DRAWING_INTELLIGENCE_PURPLE;
  ctx.lineWidth = 2.2;
  ctx.lineCap = "round";
  for (let i = 0; start + 104 * i < to + 18; i++) {
    const y = start + 104 * i + 9 * Math.sin(t * .84 + i);
    if (y < from - 18) continue;
    const x = ((i * 383 + 330 + 55 * Math.cos(t * .52 + i)) % 1220) + 65;
    for (const offset of [0, 17]) {
      const length = offset ? 72 : 145;
      const a = x + offset * 1.5;
      ctx.beginPath();
      ctx.moveTo(a - length / 2, y + offset);
      ctx.quadraticCurveTo(a, y + offset + 8 * Math.sin(t + i), a + length / 2, y + offset);
      ctx.stroke();
    }
  }
  ctx.restore();
}
