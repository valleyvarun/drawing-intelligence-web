// Run with Node and ffmpeg when replacing the original poster.
// Keep outlines and paper separate so every sprite can use the live brand ink.
const {execFileSync} = require("node:child_process");
const path = require("node:path");
const assets = path.resolve(__dirname, "../assets");
const scale = 1.875;
const width = 1440 * scale;
const height = 2160 * scale;
const count = width * height;
const source = path.join(assets, "Drawing-Intelligence_Poster_Varun_SA.png");
const pixels = execFileSync("ffmpeg", ["-v", "error", "-i", source,
  "-vf", "scale=" + width + ":-1:flags=lanczos", "-pix_fmt", "rgba", "-f", "rawvideo", "-"],
  {maxBuffer: 4 * count + 1024});
const ink = Buffer.alloc(4 * count, 255);
const paper = Buffer.alloc(4 * count, 255);
const edge = new Uint8Array(count);
const state = new Uint8Array(count);

// Extract antialiased coverage from the print's green channel, including
// the texture of the crayon. Preserve the original non-ink colors of the child.
for (let i = 0; i < count; i++) {
  const k = i * 4;
  const green = pixels[k + 1];
  const child = i > 1915 * scale * width && i % width > 1245 * scale && pixels[k + 2] <= green + 1;
  if (child && green < 254) {
    paper[k] = pixels[k];
    paper[k + 1] = green;
    paper[k + 2] = pixels[k + 2];
  } else {
    paper[k + 3] = 0;
  }
  ink[k + 3] = child ? 0 : Math.min(255, Math.round((255 - green) * 255 / 209));
  edge[i] = green < 224 ? 1 : 0;
}

// Close the gaps left by the crayon in the *mask only*. Flooding the
// original contours keeps their curves and scallops right up to the ink.
function join(...points) {
  for (let j = 2; j < points.length; j += 2) {
    const x = points[j - 2], y = points[j - 1];
    const dx = points[j] - x, dy = points[j + 1] - y;
    const steps = Math.ceil(Math.hypot(dx, dy) * scale);
    for (let i = 0; i <= steps; i++) {
      const col = Math.floor((x + dx * i / steps) * scale);
      const row = Math.floor((y + dy * i / steps) * scale);
      edge[row * width + col] = 1;
    }
  }
}

// Little notches at the tips of three birds' wings.
join(570, 576, 575, 572, 575, 576);
join(962, 440, 967, 437, 967, 441);
join(1333, 383, 1337, 380, 1337, 384);

// High clouds, from left to right.
join(115, 275, 120, 280, 126, 281);
join(272, 260, 279, 263, 283, 261);
join(316, 261, 320, 264, 328, 261);
join(385, 260, 392, 263);
join(416, 272, 419, 278, 405, 279);
join(236, 493, 242, 498, 248, 499);
join(461, 468, 469, 473, 476, 470);
join(522, 471, 527, 475, 536, 472);
join(619, 469, 626, 473, 632, 473);
join(664, 486, 668, 494, 653, 497, 642, 496);
join(583, 375, 575, 383, 589, 385);
join(657, 367, 668, 371, 672, 368);
join(700, 368, 705, 370, 712, 367);
join(858, 381, 851, 386, 846, 387);

// Low clouds behind the flight paths and the skyline.
join(221, 614, 227, 619, 231, 614);
join(169, 693, 175, 696, 171, 703);
join(130, 765, 142, 768, 153, 768);
join(739, 590, 734, 601, 744, 603, 762, 603);
join(786, 572, 794, 570, 801, 566);
join(909, 568, 924, 574, 931, 569);
join(994, 570, 1001, 572, 1012, 565);
join(1300, 606, 1306, 603, 1314, 597);
join(892, 880, 901, 892, 895, 893);
join(889, 918, 895, 925, 907, 929);
join(958, 836, 967, 839);
join(1298, 904, 1302, 910, 1300, 919);

// Open toe lines and the roots of the tree beside the dinosaur.
join(1271, 1671, 1274, 1674, 1285, 1677, 1299, 1676, 1310, 1673, 1309, 1668);
join(1344, 1663, 1342, 1670, 1359, 1676, 1389, 1673, 1388, 1667);

// Close tiny pen skips before flood filling. A region reaching the page edge
// or spanning several drawings is landscape or sky, never a sprite interior.
for (let i = width + 1; i < count - width - 1; i++) {
  if (edge[i]) state[i] = state[i - 1] = state[i + 1] = state[i - width] = state[i + width] = 1;
}
const queue = new Int32Array(count);

for (let seed = 0; seed < count; seed++) {
  if (state[seed]) continue;
  let n = 1, xMin = width, xMax = 0, last = seed;
  state[seed] = 2;
  queue[0] = seed;
  for (let j = 0; j < n; j++) {
    const i = queue[j], x = i % width;
    last = Math.max(i, last);
    xMin = Math.min(xMin, x);
    xMax = Math.max(xMax, x);
    for (const next of [i - width, i - 1, i + 1, i + width]) {
      if (state[next] === 0) {
        state[next] = 2;
        queue[n++] = next;
      }
    }
  }
  const top = Math.floor(seed / width) / scale;
  const bottom = Math.floor(last / width) / scale;
  // Sky between the balloon cords, and between the small cloud and rooftop.
  // Select the three open spaces in each rig by their exact vertical span.
  // A broad height test here also dropped one basket and the smaller envelope.
  if (xMin / scale > 1200 && top > 190 && top < 212 && bottom > 260 && bottom < 270) continue;
  if (xMin / scale > 1090 && top > 295 && top < 310 && bottom > 335 && bottom < 345) continue;
  if (top > 910 && bottom < 955 && xMin / scale > 1170 && xMax - xMin > 70 * scale) continue;
  const sky = top < 940;
  if (!xMin || xMax === width - 1 || xMax - xMin > (sky ? 660 : 237) * scale ||
      bottom - top > 265 || n > (sky ? 80000 : 22000) * scale * scale) continue;
  for (let j = 0; j < n; j++) state[queue[j]] = 3;
}

// State 2 is open air, 3 is inside a shape, 1 is the padded pen stroke.
// Reclaim one pixel of air to undo the padding. Inset the paper half a stroke
// so the textured outer edge stays transparent without pinholes inside.
function touches(i, kind) {
  return state[i - 1] === kind || state[i + 1] === kind ||
    state[i - width] === kind || state[i + width] === kind;
}
for (let i = width + 1; i < count - width - 1; i++) {
  if (state[i] === 1 && touches(i, 2)) state[i] = 4;
}
for (let i = width + 1; i < count - width - 1; i++) {
  if (state[i] === 3 || (state[i] === 1 && (!touches(i, 4) || touches(i, 3)))) {
    paper[4 * i + 3] = 255;
  }
}

function encode(file, input) {
  execFileSync("ffmpeg", ["-v", "error", "-f", "rawvideo", "-pix_fmt", "rgba",
    "-s", width + "x" + height, "-i", "-", "-c:v", "libwebp", "-lossless", "1",
    "-compression_level", "6", "-frames:v", "1", "-y", path.join(assets, file)], {input});
}
encode("poster.webp", ink);
encode("poster-fill.webp", paper);
