"use strict";

const drawHills = (() => {
  const { PI, sin, cos, max } = Math;
  // Joint outlines follow the ink, keeping the gaps between limbs transparent.
  const hair = new Path2D("M552 1314 L560 1289 H628 V1368 H552Z");
  const walker = new Path2D(`M552 1314 L560 1289 H628 V1357 H596.6 L595.6 1355.1
    Q594.4 1357.9 591 1358 L587.6 1358.4 Q584.6 1357.6 583.1 1355.7
    L582.7 1357 H552Z`);
  const tail = new Path2D("M475 1100 H494 L490 1134 L489 1140 L480 1144Z");
  // The sign travels in the crab's claws. Separate the legs at the shell
  // and follow the underside of each claw where it touches the hill.
  const crabArea = new Path2D(`M814 1568 H841 V1482 L912 1435 L1096 1655
    L1045 1695 L980 1636 H974 V1662 H814Z`);
  const crabBody = new Path2D(`M841 1482 L912 1435 L1096 1655 L1045 1695
    L980 1631 Q970 1642 954 1642 H901 L898 1613 L888 1615
    Q872 1621 864 1620 Q852 1614 853 1598 Q856 1585 863 1572
    Q852 1560 851 1549 L841 1533Z`);
  const leftFeet = new Path2D("M819 1570 H850 L862 1581 L855 1599 L845 1600 L825 1618 H818Z");
  const rightFeet = new Path2D("M849 1653 V1637 L867 1625 L868 1618 L887 1613 L898 1630 V1654Z");
  const eyes = [[911, 1545], [932, 1570]];
  const cat = new Path2D(
    "M1037 1492 L1052 1493 1065 1499 1068 1500 1071 1493 1097 1488 1104 1479 " +
    "H1146 V1540 H1105 L1092 1526 1089 1522 1083 1521 1080 1532 1078 1535 H1069 L1066 1521 1043 1507 1037 1505Z"
  );
  const spirit = new Path2D("M1143 1566 L1151 1562 V1519 H1198 V1585 H1160 L1142 1576Z");
  const teeth = new Path2D("M1270 1637 L1256 1614 L1279 1634 L1269 1606 L1290 1630 L1283 1609 L1302 1624 L1300 1612 L1315 1620");
  // The chin rests on this curve when open, but the leg stays planted.
  const dragonForeleg = new Path2D("M1268 1656 Q1266 1652 1271 1652 C1278 1646 1321 1649 1322 1631");
  // Join the printed toes with three shallow curves under the front foot.
  const dragonSole = new Path2D(`M1271 1673 Q1274 1677 1281 1676
    M1285 1677 Q1291 1678 1296 1675 M1298 1676 Q1306 1677 1309 1673`);
  // Omit the original poses while sampling the hillside. Unpainted areas
  // around each character remain transparent as it moves.
  const terrain = new Path2D(
    "M0 0 H1440 V2160 H0Z M169 941 H305 V1042 L252 1077 H169Z " +
    "M1037 1490 H1051 V1478 H1146 V1539 H1060 V1520 L1037 1507Z " +
    "M1253 1602 H1308 L1316 1614 L1326 1627 L1320 1645 L1270 1656 L1257 1642Z"
  );
  terrain.rect(544, 1043, 56, 88);
  terrain.rect(1280, 1554, 23, 21);
  // Omit the two short toe marks beside the tree roots.
  terrain.rect(1318, 1666, 18, 13);
  for (const part of [hair, tail, crabArea, spirit]) terrain.addPath(part);

  function atPlay(ctx, art, t) {
    // A curious dip followed by a shorter nod. The neck meets the back at
    // (551,1096). Continue the hill that was hidden behind its snout.
    ctx.save();
    ctx.save();
    ctx.translate(562, 1120);
    ctx.rotate(-.112);
    ctx.translate(-599, -1114);
    art(ctx, 599, 1107, 39, 15);
    ctx.restore();
    const look = max(0, cos(t * 1.09)) ** 4;
    const dx = 5 * sin(t * 1.43);
    const dy = -15 * look + 2 * sin(3.28 * t);
    // The two ends at the shoulder stay planted while the snout moves.
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(544, 1097);
    ctx.bezierCurveTo(565, 1100, 536 + dx, 1048 + dy * .3, 568 + dx, 1048 + dy * .3);
    ctx.bezierCurveTo(605 + dx, 1048 + dy * .3, 574 + dx, 1105 + dy, 597 + dx, 1112 + dy);
    ctx.bezierCurveTo(605 + dx, 1134 + dy, 575 + dx, 1135 + dy, 576 + dx, 1112 + dy);
    ctx.bezierCurveTo(576 + dx, 1094 + dy, 583 + dx, 1064 + dy * .3, 569 + dx, 1064 + dy * .3);
    ctx.bezierCurveTo(556 + dx, 1064 + dy * .3, 569, 1095, 567, 1132);
    ctx.fill();
    ctx.stroke();
    ctx.fill(new Path2D("M543 1098 L548 1098 L566 1125 V1132 H543Z"));
    ctx.translate(dx, dy);
    art(ctx, 577.9, 1113, 18.6, 8.9);
    art(ctx, 584, 1121, 10.9, 5.7);
    ctx.restore();
    ctx.save();
    ctx.translate(486, 1138);
    ctx.rotate(.17 * sin(t * 3.1));
    ctx.translate(-486, -1138);
    ctx.clip(tail);
    art(ctx, 475, 1100, 19, 44);
    ctx.restore();
  }

  // Trace the little boots up under the shirt. Each planted foot trails the
  // body while the other swings forward, lifting at the middle of its step.
  function boot(ctx, x, reach, lift) {
    const sole = 1363 - lift;
    ctx.beginPath();
    ctx.moveTo(x, 1354);
    ctx.quadraticCurveTo(x + .3, 1358, x + reach, sole - .5);
    ctx.bezierCurveTo(x + reach - .4, sole + .9, x + reach + 5.7, sole + .5, x + reach + 6.6, sole - .2);
    ctx.quadraticCurveTo(x + reach + 5.4, 1359 - lift, x + 4.6, 1354);
    ctx.fill();
    ctx.stroke();
  }

  function stroll(ctx, art, t) {
    // Rest for two of the original bounce cycles and walk for three.
    // Start and finish on the ground, between bounces.
    const cycle = 2 * PI / 2.1;
    const trip = (t / cycle + .25) % 10;
    const direction = trip < 5 ? 1 : -1;
    const u = max(0, (trip % 5 - 2) / 3);

    // Ease into a steady stroll over the first and last half-second.
    // Tie the steps to distance so they slow down with the character.
    const ramp = .06;
    const edge = Math.min(u, 1 - u);
    const pace = Math.min(1, edge / ramp);
    const offset = (edge < ramp ? edge * pace / 2 : edge - ramp / 2) / (1 - ramp);
    const progress = u < .5 ? offset : 1 - offset;
    const x = 614 + 120 * (direction === 1 ? progress : 1 - progress);
    const stride = 8 * 2 * PI * progress;
    const reach = direction * pace * 3.25 * sin(stride);
    const step = pace * cos(stride);
    const jump = (1 - pace) * max(0, sin(t * 2.1)) ** 6;

    ctx.save();
    ctx.translate(x, 1364 - 17 * jump);
    ctx.rotate((1 - pace) * .095 * sin(t * 4.2));
    ctx.scale(1 + .1 * jump, 1 + .1 * jump);
    ctx.translate(-590, -1364);
    ctx.lineWidth = 1.08;
    boot(ctx, 591.4, -reach, .9 * pace + 3.1 * max(0, -step) ** 2);
    boot(ctx, 583.9, reach, 3.1 * max(0, step) ** 2);
    ctx.translate(590, 1356 - 1.35 * step ** 2);
    ctx.rotate(pace * (.045 * direction + .035 * sin(stride)));
    ctx.translate(-590, -1356);
    ctx.clip(walker);
    art(ctx, 552, 1289, 76, 70);
    ctx.restore();
  }

  // Alternate between two bands of stops, measured uphill from the original
  // pose. Different periods vary the distance without accumulating drift.
  // At 30 units the outermost foot still clears the right edge of the path.
  const crabStop = n => n % 2 ? 20 + (n * 7) % 11 : (n * 3) % 13;

  function scuttle(ctx, art, t) {
    // Continue the stationary ridge under the crab with the neighboring
    // crayon stroke, overlapping the ends to keep the texture continuous.
    ctx.save();
    for (let i = 0; i < 3; i++) {
      ctx.translate(48, 31.25);
      art(ctx, 789, 1520, 50, 47);
    }
    ctx.restore();

    const leg = Math.floor(t / 6.5);
    const start = crabStop(leg), end = crabStop(leg + 1);
    const distance = Math.abs(end - start);
    const duration = 1.25 + distance / 23;
    const u = Math.min(1, max(0, (t % 6.5 - 3.5) / duration));
    const progress = u * u * (3 - 2 * u);
    const uphill = start + (end - start) * progress;
    const steps = Math.round(distance / 7) * 2 * PI * progress;
    const swing = sin(PI * u) * sin(steps);

    ctx.save();
    ctx.translate(-uphill, -.64 * uphill - 1.2 * swing ** 2);
    for (const [feet, x, y, angle] of [[leftFeet, 856, 1589, .15], [rightFeet, 879, 1616, -.15]]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle * swing);
      ctx.translate(-x, -y);
      ctx.clip(feet);
      art(ctx, 818, 1568, 86, 86);
      ctx.restore();
    }
    ctx.save();
    ctx.clip(crabBody);
    art(ctx, 841, 1435, 255, 260);
    ctx.restore();
    for (const [x, y] of eyes) {
      ctx.beginPath();
      ctx.arc(x, y, 7.5, 0, 2 * PI);
      ctx.fill();
      ctx.save();
      ctx.translate(1.6 * sin(t * 2), .8 * cos(t * 3));
      ctx.beginPath();
      ctx.arc(x + 1, y - 1, 4.6, 0, 2 * PI);
      ctx.fillStyle = DRAWING_INTELLIGENCE_PURPLE;
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function chase(ctx, art, t) {
    const bounce = max(0, sin(t * 2.3)) ** 2;
    const snap = max(0, sin(t * 2.3 - 1)) ** 8;
    ctx.lineWidth = 2.7;
    ctx.stroke(new Path2D("M1057 1477 Q1075 1511 1097 1540"));
    ctx.save();
    ctx.translate(1083 + 17 * cos(t * 1.15), 1516 + 15 * cos(t * 1.15) - 19 * bounce);
    ctx.rotate(-.17 * sin(t * 4.6));
    ctx.translate(-1083, -1516);
    ctx.clip(cat);
    art(ctx, 1034, 1478, 115, 63);
    ctx.restore();
    ctx.save();
    ctx.translate(1170 + 13 * cos(t * 1.15), 1548 - 21 * snap + 10 * sin(t * 2));
    ctx.rotate(-.15 * snap + .08 * cos(2.3 * t));
    ctx.translate(-1170, -1548);
    ctx.clip(spirit);
    art(ctx, 1141, 1519, 58, 67);
    ctx.restore();

    // Chomp in response. Hinge the lower jaw, keeping the teeth on the inside.
    ctx.save();
    ctx.lineJoin = "round";
    ctx.lineWidth = 3;
    ctx.stroke(dragonSole);
    ctx.fill(new Path2D("M1316 1611 L1331 1624 1326 1648 1271 1657 1271 1644 1316 1619Z"));
    ctx.stroke(new Path2D("M1270 1639 Q1260 1638 1252 1636"));
    ctx.save();
    ctx.lineWidth = 2.5;
    ctx.translate(1316, 1619);
    ctx.rotate(.17 * snap);
    ctx.translate(-1316, -1619);
    ctx.fill(teeth);
    ctx.stroke(teeth);
    // Keep a single continuous outline as the lip pivots back to the chin.
    ctx.beginPath();
    ctx.moveTo(1315, 1614);
    ctx.lineTo(1316, 1619);
    ctx.quadraticCurveTo(1293, 1634, 1270, 1638);
    ctx.quadraticCurveTo(1264, 1642, 1271, 1651.5);
    ctx.restore();
    ctx.bezierCurveTo(1278, 1646 - 7 * snap, 1321, 1649, 1322, 1631);
    ctx.fill();
    ctx.stroke();
    ctx.stroke(dragonForeleg);
    ctx.restore();
    ctx.beginPath();
    ctx.arc(1291, 1564, 16, 0, 2 * PI);
    ctx.fill();
    if (sin(t * 2.3 - 1.14) > .99) {
      ctx.stroke(new Path2D("M1282 1566 Q1290 1562 1301 1566"));
    } else art(ctx, 1280, 1554, 23, 21);
  }

  function drawHills(ctx, art, t, crabTime = t) {
    ctx.save();
    ctx.fillStyle = "#fff";
    ctx.strokeStyle = DRAWING_INTELLIGENCE_PURPLE;
    ctx.lineCap = "round";
    atPlay(ctx, art, t);
    stroll(ctx, art, t);
    if (crabTime !== null) scuttle(ctx, art, crabTime);
    chase(ctx, art, t);
    ctx.restore();
  }

  drawHills.clipTerrain = ctx => ctx.clip(terrain, "evenodd");
  return drawHills;
})();

// Add room between the hill and the river on portrait screens. Continue the
// three contour lines at their measured intersections with the artwork.
function extendHills(ctx, art, distance) {
  ctx.save();
  ctx.translate(0, 1730);
  if (distance > 0) {
    const bend = Math.min(70, distance * .58);
    ctx.strokeStyle = DRAWING_INTELLIGENCE_PURPLE;
    ctx.lineCap = "round";
    ctx.lineWidth = 7;
    for (const [x, direction] of [[510, -1], [743, -1], [1048, 1]]) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + direction * bend, distance * .32,
        x - direction * bend, distance * .68, x, distance);
      ctx.stroke();
    }
  }
  ctx.translate(0, distance - 1730);
  art(ctx, 425, 1730, 100, 44);
  art(ctx, 709, 1730, 46, 44);
  ctx.restore();
}

// The tree hides the middle of the dragon. The far foot and belly meet
// the original pen strokes at the right edge of the print (x = 1396).
const dragonFarFoot = new Path2D(`M1407 1656 Q1404 1660 1396 1664
  M1396 1673 Q1401 1676 1410 1675`);
// Keep the rump full even when the tail continues past the canvas edge.
const dragonBack = new Path2D(`M1396 1577.5 C1427 1555 1465 1554 1490 1586
  Q1526 1631 1570 1550 Q1562 1628 1484 1651
  Q1443 1668 1396 1655.7`);
// Fold the knee forward over a long, flat foot.
const dragonLeg = new Path2D(`M1454 1622 Q1426 1619 1421 1647
  Q1420 1651 1435 1656 L1411 1662 Q1401 1664 1403 1678
  Q1404 1683 1414 1682 L1474 1679 Q1483 1678 1476 1669
  L1461 1654 Q1478 1652 1480 1634`);
const dragonToes = new Path2D("M1414 1682 q-2 -7 2 -12 M1426 1681 q-1 -6 3 -11");
const dragonWing = new Path2D(`M1410 1603 Q1418 1553 1480 1534
  Q1464 1554 1476 1572 Q1451 1567 1452 1592 Q1433 1584 1427 1607`);

function drawDragonBack(ctx) {
  ctx.stroke(dragonFarFoot);
  for (const outline of [dragonBack, dragonLeg, dragonWing]) {
    ctx.fill(outline);
    ctx.stroke(outline);
  }
  ctx.stroke(dragonToes);
}

// On very wide windows only the surrounding countryside grows. Continue
// the pen lines which met the printed edges, including the rest of the tree.
function extendLandscape(ctx, margin) {
  ctx.save();
  ctx.strokeStyle = DRAWING_INTELLIGENCE_PURPLE;
  ctx.fillStyle = "#fff";
  ctx.lineJoin = ctx.lineCap = "round";
  const left = 36 - margin, right = 1400 + margin;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(43, 1371.5);
  ctx.bezierCurveTo(-16, 1393, left + 55, 1460, left, 1490);
  ctx.moveTo(1395, 1258);
  ctx.bezierCurveTo(1455, 1271, right - 80, 1325, right, 1380);
  ctx.stroke();
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(1395, 1742);
  ctx.quadraticCurveTo(1395 + margin * .6, 1743 + margin * .19, right, 1744 + margin * .14);
  ctx.stroke();
  ctx.lineWidth = 3;
  drawDragonBack(ctx);
  const crown = new Path2D("M1396 1393 Q1424 1374 1434 1408 C1478 1392 1480 1438 1472 1443 C1502 1460 1483 1492 1469 1491 Q1469 1518 1441 1512 Q1425 1539 1396 1533");
  ctx.fill(crown);
  ctx.stroke(crown);
  ctx.stroke(new Path2D(`M1396 1485 l6 -4 9 12 -6 9 -9 1 M1396 1517 l4 2 -4 12
    M1430 1431 l-8 5 -1 12 13 4 6 -10 -10 -11 v-5
    M1441 1472 l-9 7 3 11 11 1 4 -12 -9 -7 v-5`));
  ctx.restore();
}
