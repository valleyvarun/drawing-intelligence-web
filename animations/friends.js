"use strict";

// Cutouts follow the original pen marks, in 1/5 scale poster coordinates.
const drawFriends = (() => {
  const hammer = new Path2D(
    "M185 1486 L211 1460 226 1449 209 1434 216 1429 262 1444 262 1469 " +
    "L248 1476 236 1459 222 1473 217 1485 197 1502 186 1494Z"
  );
  const pencil = new Path2D("M188 1581 L202 1576 230 1644 223 1642 215 1641Z");
  const flyer = new Path2D(
    "M384 1621 L391 1604 423 1573 Q419 1549 442 1532 L466 1511 518 1538 " +
    "V1631 H437 L423 1602 410 1612 397 1618Z"
  );
  const trunk = new Path2D(
    "M329.5 1352 Q329 1346 333 1343 L387 1315 Q393 1314 395 1319 " +
    "L408 1345 401 1349.5 408 1367.5 435 1354 Q437 1354 438 1356 " +
    "L443 1368 Q444 1371 442 1372 L419 1384 425 1396 386 1415 " +
    "L382 1433 387 1436 398 1431 403 1436 412 1444 407 1457 366 1455 366 1425 361 1423Z"
  );
  const tail = new Path2D("M490 1416 L501 1412 509 1438 498 1439 496 1426Z");
  const body = new Path2D("M866 1796 H960 V1919 H846 V1890 L866 1839Z");
  const head = new Path2D("M791 1758 H866 V1839 L846 1880 H791Z");
  const guide = new Path2D("M572 1754 L598 1708 V1685 H648 V1720 H644 V1738 H659 V1820 H572Z");
  const sleeve = new Path2D("M644 1720 L660 1710 H710 V1738 H644Z");
  // The printed poses are omitted from the terrain. Only the paper inside
  // each moving silhouette should ever cover objects behind it.
  const terrain = new Path2D(
    "M0 0 H1440 V2160 H0Z M325 1314 H445 V1399 H405 L386 1415 " +
    "L382 1433 387 1436 398 1431 403 1436 412 1444 407 1457 H325Z " +
    "M572 1754 L598 1708 V1685 H648 V1705 H708 V1740 H659 V1820 H572Z"
  );
  for (const part of [hammer, pencil, flyer, tail]) terrain.addPath(part);
  for (const x of [174.5, 196]) terrain.rect(x - 3.5, 1435, 7, 8);
  const cube = [[0,0],[17,-9],[34,0],[34,19],[17,28],[0,19],[0,0],[17,9],[34,0],[17,9],[17,28]];

  const ease = v => {
    v = Math.max(0, Math.min(1, v));
    return v * v * (3 - 2 * v);
  };
  const pulse = (time, start, end, ramp) =>
    ease((time - start) / ramp) * ease((end - time) / ramp);

  // The flying artist traces a little isometric cube in a single pass.
  function drawSketch(ctx, art, t) {
    const cycle = t % 10;
    const progress = Math.max(0, Math.min(cube.length - 1, (cycle - 2) * 2.25));
    const approach = pulse(cycle, 0, 8.5, 2);
    const tip = [385.8 + 8 * Math.sin(t * 2), 1619 + 6 * Math.cos(t * 3)];
    const at = Math.min(cube.length - 2, Math.floor(progress));
    const fraction = ease(progress - at);
    const x = 333 + cube[at][0] + (cube[at + 1][0] - cube[at][0]) * fraction;
    const y = 1661 + cube[at][1] + (cube[at + 1][1] - cube[at][1]) * fraction;
    tip[0] += (x - tip[0]) * approach;
    tip[1] += (y - tip[1]) * approach;
    const angle = .05 * Math.sin(t * 2.7);
    ctx.save();
    ctx.strokeStyle = DRAWING_INTELLIGENCE_PURPLE;
    ctx.lineWidth = 1.65;
    ctx.globalAlpha *= ease((9 - cycle) / 1.6);
    ctx.beginPath();
    for (let i = 0; i <= at; i++) ctx.lineTo(333 + cube[i][0], 1661 + cube[i][1]);
    ctx.lineTo(x, y);
    if (progress > 0) ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.translate(...tip);
    ctx.rotate(angle);
    ctx.translate(-385.8, -1619);
    ctx.clip(flyer);
    art(ctx, 381, 1512, 137, 119);
    ctx.restore();
  }

  function drawFriends(ctx, art, t, bank = 0) {
    ctx.save();
    ctx.fillStyle = "white";
    ctx.strokeStyle = DRAWING_INTELLIGENCE_PURPLE;
    ctx.lineWidth = 1.8;
    ctx.lineCap = ctx.lineJoin = "round";
    const pivot = (shape, x, y, angle, sx, sy, w, h) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.translate(-x, -y);
      ctx.clip(shape);
      art(ctx, sx, sy, w, h);
      ctx.restore();
    };

    // Two uneven hammer blows, each with a wind-up and a short rebound.
    const beat = t % 4.8;
    const swing = d => -.095 * pulse(d, -.55, 0, .16) + .316 * pulse(d, -.16, .25, .16);
    pivot(hammer, 186.5, 1487, swing(beat - 1) + swing(beat - 1.82), 186, 1429, 76, 73);
    for (const hit of [1, 1.82]) {
      const f = (beat - hit) / .25;
      if (f < 0 || f > 1) continue;
      ctx.beginPath();
      for (const [x, y] of [[-.3,-1],[.2,-1],[.7,-.86]]) {
        ctx.moveTo(260 + x * (10 + 12 * f), 1471 + y * (10 + 12 * f));
        ctx.lineTo(260 + x * (17 + 5 * f), 1471 + y * (17 + 5 * f));
      }
      ctx.stroke();
    }
    for (const x of [174.5, 196]) {
      ctx.beginPath();
      ctx.arc(x, 1439, 6, 0, 2 * Math.PI);
      ctx.fill();
      if (beat > 1.78 && beat < 1.94) {
        ctx.beginPath();
        ctx.moveTo(x - 2.5, 1439);
        ctx.lineTo(x + 2.5, 1439);
        ctx.stroke();
      } else {
        art(ctx, x - 3.5, 1435, 7, 8);
      }
    }

    // The elephant balances its stack on the tip of a curling trunk.
    // Restore the strip of hill concealed by the stack with neighboring crayon.
    ctx.save();
    ctx.translate(324, 1350);
    ctx.rotate(.104);
    ctx.scale(1.11, 1.11);
    ctx.translate(-216, -1344);
    art(ctx, 216, 1338, 110, 19);
    ctx.restore();
    const lift = .095 * pulse(t % 6, .3, 4.1, 1.2) + .018 * Math.sin(t * 4);
    ctx.fill(new Path2D("M401 1435 L403 1435 412 1442 409 1445 401 1437Z"));
    pivot(trunk, 406, 1440, lift, 328, 1314, 117, 143);
    pivot(tail, 491, 1417, -.42 * Math.pow(Math.sin(t * 2), 4), 489, 1412, 20, 27);
    ctx.beginPath();
    ctx.moveTo(489.5, 1416.5);
    ctx.quadraticCurveTo(494, 1422, 494, 1428);
    ctx.stroke();

    // Swish the marker in the pot. Continue the cheek behind it.
    ctx.beginPath();
    ctx.moveTo(219.4, 1611);
    ctx.quadraticCurveTo(218, 1618, 225, 1623);
    ctx.stroke();
    pivot(pencil, 224, 1642, -.13 * Math.pow(Math.sin(t * 2.5), 2), 188, 1576, 41, 68);
    drawSketch(ctx, art, t);

    // The guide points out the deer, which raises its head in reply.
    const call = t % 7;
    const point = .3 * pulse(call, .6, 3.9, .55) + .04 * Math.sin(t * 3);
    ctx.save();
    const guideSize = 1 + Math.min(.36, bank / 1200);
    // Allow room for the extended finger before the path bends on phones.
    ctx.translate(628 - Math.min(26, bank * .036), 1728 + bank * .45);
    ctx.scale(guideSize, guideSize);
    ctx.translate(-628, -1728);
    ctx.save();
    ctx.clip(guide);
    art(ctx, 573, 1684, 86, 136);
    ctx.restore();

    // Hinge at the armpit. Close the small arc at the top of the sleeve.
    const shoulderX = 644 + 13.5 * Math.sin(point);
    const shoulderY = 1737 - 13.5 * Math.cos(point);
    ctx.beginPath();
    ctx.moveTo(643.5, 1723.5);
    ctx.lineTo(shoulderX, shoulderY);
    ctx.lineTo(643.5, 1737);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(643, 1723.5);
    ctx.lineTo(shoulderX, shoulderY);
    ctx.stroke();
    ctx.translate(644, 1737);
    ctx.rotate(point);
    ctx.translate(-644, -1737);
    ctx.clip(sleeve);
    art(ctx, 644, 1711, 66, 27);
    ctx.restore();
    const deerSize = 1 + Math.min(.5, bank / 1200);
    ctx.translate(881 + Math.min(18, bank * .036), 1830 + bank * .76);
    ctx.scale(deerSize, deerSize);
    ctx.translate(-881, -1830);
    const tilt = .31 * pulse(call, 1.3, 5.8, 1) + .054 * Math.sin(t * 3.4);
    ctx.save();
    ctx.clip(body);
    art(ctx, 846, 1796, 114, 123);
    ctx.restore();
    pivot(head, 866, 1830, tilt, 791, 1758, 75, 122);
    ctx.lineWidth = 3.9;
    ctx.strokeStyle = DRAWING_INTELLIGENCE_PURPLE;
    ctx.beginPath();
    ctx.moveTo(871, 1816.5);
    ctx.quadraticCurveTo(869, 1820, 865 + Math.sin(tilt) * 8, 1830 - Math.cos(tilt) * 8);
    ctx.moveTo(866, 1839);
    ctx.lineTo(866 - Math.sin(tilt) * 9, 1830 + Math.cos(tilt) * 9);
    ctx.stroke();
    ctx.restore();
  }

  drawFriends.clipTerrain = ctx => ctx.clip(terrain, "evenodd");
  return drawFriends;
})();
