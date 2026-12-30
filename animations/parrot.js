"use strict";

// The talons, the tab on the underside of "define Life" and the notch in
// "repeat 100" are measured in the same coordinates as the tower artwork.
const drawParrot = (() => {
  const { sin, cos, PI, min, max } = Math;
  const frontWing = new Path2D("M241 998 L229 984 L218 949 H169 V985 L199 992 L216 996 Q219 1006 240 1005Z");
  const backWing = new Path2D("M237 996 L234 989 L234 941 H264 V982 L249 985 L242 989Z");
  const body = new Path2D(`M188 993 L221 999 L235 1003 L237 993 Q259 972 277 996
    L275.5 1006 L272.2 1017.6 H270.1 Q267 1002 261.3 1000.6 Q258 1001 256.8 1005.8
    L253.3 1006 L251.6 1005 Q248 1017.5 236 1020.9 L228 1023 H187Z`);
  const claws = new Path2D(`M237 1016 Q239 1022 244 1029 M241.4 1026 L248 1028
    M246 1012.4 Q254 1013 256 1022.9 L251.4 1023.4 Q252.4 1020.6 255.6 1020.5`);
  const block = new Path2D(`M218 1040 L239 1029 241 1030.8 249.8 1030.3 250 1025.1
    257.5 1024.8 268.4 1017.9 272.5 1017.9 276.2 1005 H287 L304 1035 V1040 L255 1077 H226Z`);
  const top = new Path2D("M238.5 1029 L276.5 1007.2");
  const level = .544;
  const dx = 249.5 - 253, dy = 1024.5 - 1071;
  const gripX = 279 + dx * cos(level) - dy * sin(level);
  const gripY = 1101.2 + dx * sin(level) + dy * cos(level);

  function ease(n) {
    const v = min(1, max(0, n));
    return v * v * (3 - 2 * v);
  }

  // Trace the parts just once, before rotating them. This keeps the fine
  // feathers and separate toe lines crisp at every angle of a wingbeat.
  let parts;
  function prepare(art) {
    function piece(mask, extra) {
      const canvas = document.createElement("canvas");
      canvas.width = 280;
      canvas.height = 280;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.scale(2, 2);
      ctx.translate(-168, -940);
      ctx.save();
      ctx.clip(mask);
      art(ctx, 168, 940, 140, 140);
      ctx.restore();
      ctx.lineCap = ctx.lineJoin = "round";
      ctx.strokeStyle = DRAWING_INTELLIGENCE_PURPLE;
      if (extra) extra(ctx);
      return canvas;
    }
    const load = piece(block, ctx => {
      // Restore the edge hidden by the claws and the tip of the beak.
      ctx.fillStyle = "#fff";
      ctx.fill(new Path2D("M238.5 1029 L276.5 1007.2 L264 1036Z"));
      ctx.lineWidth = 1.8;
      ctx.stroke(top);
    });
    const bird = piece(body, ctx => {
      ctx.lineWidth = 2.5;
      ctx.stroke(claws);
    });
    return { load, bird, back: piece(backWing), front: piece(frontWing) };
  }

  function fly(ctx, flap) {
    for (const [part, angle] of [[parts.back, .22 * flap], [parts.bird, 0], [parts.front, -.37 * flap]]) {
      ctx.save();
      ctx.translate(237, 998);
      ctx.rotate(angle);
      ctx.drawImage(part, 168 - 237, 940 - 998, 140, 140);
      ctx.restore();
    }
  }

  return function drawParrot(ctx, art, phase, t, builtAt, resetAt) {
    if (!parts) parts = prepare(art);
    // Approach only after the last floor is in. Reverse the handoff just
    // before the stack comes apart, so there's only ever one Life block.
    const land = builtAt + 2.1, retrieve = resetAt - 1.75;
    const approach = ease((phase - builtAt) / (land - builtAt));
    const depart = ease((phase - retrieve) / (25 - retrieve));
    const dock = approach * (1 - depart);
    const flap = sin(10.5 * t + .6 * cos(t * 1.8));
    const arc = sin(PI * dock);
    const x = gripX * dock + (207 + 40 * cos(1.24 * t)) * (1 - dock);
    const y = gripY * dock + (971 + 27 * sin(1.64 * t) + 5 * flap) * (1 - dock) - 54 * arc;
    const angle = level * dock + (.085 * cos(1.7 * t) + .03 * flap) * (1 - dock);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.translate(-249.5, -1024.5);
    ctx.drawImage(parts.load, 168, 940, 140, 140);
    ctx.restore();

    // Fly free of the resting block, circle over the lower tower, and
    // return to the exact same handhold when the next cycle is due.
    const away = ease((phase - land - .2) / 2.1) * ease((retrieve - phase - .15) / 2.4);
    const sweep = sin(PI * away);
    ctx.save();
    ctx.translate(x + away * (-115 + 48 * sin(.95 * t)),
      y - 88 * sweep + away * (-96 + 48 * cos(1.44 * t) + 4 * flap));
    ctx.rotate(angle * (1 - away) + away * .17 * sin(1.55 * t) - .32 * sweep);
    ctx.translate(-249.5, -1024.5);
    fly(ctx, flap);
    ctx.restore();

    const click = (phase - land) / .38;
    if (click > 0 && click < 1) {
      ctx.save();
      ctx.lineWidth = 2 * sin(PI * click);
      ctx.beginPath();
      for (const [vx, vy] of [[-1, -.55], [-1, .12], [-.6, .8]]) {
        ctx.moveTo(265 + vx * (5 + click * 10), 1097 + vy * (5 + click * 10));
        ctx.lineTo(265 + vx * (14 + click * 10), 1097 + vy * (14 + click * 10));
      }
      ctx.stroke();
      ctx.restore();
    }
  };
})();
