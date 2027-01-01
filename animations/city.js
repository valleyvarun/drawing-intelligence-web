"use strict";

// Each roof stays intact while the actual printed code blocks slide out
// from underneath it. The row edges are measured in poster coordinates.
const drawCity = (() => {
  const { sin, cos, PI, max, min } = Math;
  const clamp = n => min(1, max(0, n));
  const ease = n => n * n * (3 - 2 * n);
  const towers = [
    {
      box: [76, 1139, 114], start: 1.1, beat: .51,
      rows: [1174, 1192, 1210, 1228, 1247, 1266, 1283, 1301],
      right: [148, 104, 153, 181, 152, 188, 142, 141],
      roof: "M76 1139 H130.8 V1175 H101 L99 1179 H85 L84 1175 H76Z"
    }, {
      box: [262, 1094, 142], start: .45, beat: .69,
      rows: [1116, 1136, 1155, 1175, 1194],
      right: [338, 345, 395, 403, 403],
      roof: "M262 1095 H332 V1117 H288 L286 1122 H275 L274 1117 H262Z"
    }, {
      box: [637, 793, 128], start: 0, beat: .43,
      rows: [827, 850, 874, 897, 919, 942, 966, 988, 1012, 1035, 1057, 1081, 1104],
      right: [737, 728, 730, 672, 740, 724, 717, 742, 731, 725, 750, 762, 729],
      roof: "M637 803 L649 797.5 L660 793 H710.5 V828 H665 L662 833 H650 L647 828 H637Z"
    }, {
      box: [790, 1026, 71], start: 1.8, beat: .79,
      rows: [1047, 1062, 1076, 1091],
      right: [850, 813, 842, 859],
      roof: "M790 1026 H807 L818 1031.6 H839 V1048 H806 L804 1052 H796 L795 1048 H790Z"
    }, {
      box: [925, 1091, 159], start: .75, beat: .65,
      rows: [1128, 1148, 1167, 1187, 1207],
      right: [1083, 1026, 1057, 1073, 1027],
      roof: "M925 1092.8 H1050 V1129 H956 L954 1134 H943 L941 1129 H925Z"
    }, {
      box: [1109, 867, 224], start: .25, beat: .39,
      rows: [894, 914, 930, 947, 970, 988, 1005, 1028, 1050, 1061, 1085, 1107,
        1118, 1130, 1150, 1167, 1184, 1206, 1224, 1241],
      right: [1220, 1180, 1235, 1328, 1256, 1186, 1258, 1298, 1255, 1258, 1298,
        1255, 1221, 1223, 1180, 1235, 1328, 1256, 1186, 1258],
      roof: "M1109 867 H1146 L1153 874 H1212 V895 H1130 L1128 899 H1119 L1118 895 H1109Z",
      body: `M1110 892 H1219 V915 H1178.5 V928 H1236 V946 H1329 V972
        H1258 V1002 H1299 V1110 H1255 V1119 H1224 V1165 H1236 V1183.3 H1329 V1245 H1110Z`
    }, {
      box: [480, 1246, 97], start: 2.4, beat: .73,
      rows: [1273, 1294],
      right: [550, 550],
      roof: "M480 1251 L503 1246 H577 V1274.5 H505 L503 1279 H491 L490 1274.5 H480Z",
      // The lower rows end just before the walking character's hair.
      body: "M480 1246 H577 V1275 H552 V1299 H480Z"
    }, {
      box: [783, 1208, 109], start: 3.15, beat: .69,
      rows: [1236, 1255, 1276],
      right: [858, 890, 862],
      roof: "M783 1215 Q802 1200 824 1216 H846 V1237 H805 L803 1242 H793 L792 1237 H783Z"
    }
  ];
  for (const tower of towers) {
    tower.roof = new Path2D(tower.roof);
    if (tower.body) tower.body = new Path2D(tower.body);
  }

  const repeat = towers[1];
  const builtAt = repeat.start + repeat.beat * (repeat.rows.length - 1);
  const resetAt = 25 - builtAt / 2.15;

  // A little overshoot as each new floor clicks into its socket.
  function lift({ rows, start, beat }, time) {
    const last = rows.length - 1;
    const progress = min(last, max(0, (time - start) / beat));
    const i = Math.floor(progress);
    if (i === last) return { row: 0, offset: 0 };
    const u = progress - i;
    const amount = ease(min(1, u / .64)) + .065 * sin(PI * clamp((u - .52) / .34));
    const row = last - i;
    return { row, offset: rows[row] * (1 - amount) + rows[row - 1] * amount - rows[0] };
  }

  function build(ctx, art, tower, { row, offset }) {
    const { box: [x, y, width], rows, right, roof, body } = tower;
    const edge = rows[row];
    const base = rows[rows.length - 1];
    // Fixed lower floors. Trim any overhang from the next wider block.
    ctx.save();
    if (body) ctx.clip(body);
    if (row && right[row] < right[row - 1]) {
      ctx.beginPath();
      ctx.rect(x, edge - 2, right[row] - x, 7);
      ctx.rect(x, edge + 4, width, base - edge + 1);
      ctx.clip();
    }
    art(ctx, x, edge - 1, width, base - edge + 4);
    ctx.restore();
    // Slide a complete, rigid block up from behind the previous floor.
    // Clip below the joint so the lettering keeps its original proportions.
    const height = edge - (rows[0] + offset);
    if (row && height > .1) {
      const top = rows[row - 1];
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, top - 1, right[row - 1] - x, edge - top + 1.5);
      ctx.clip();
      ctx.translate(0, max(0, edge - height - top));
      if (body) ctx.clip(body);
      art(ctx, x, top - 1, right[row - 1] - x, edge - top + 2);
      ctx.restore();
    }
    ctx.save();
    ctx.translate(0, offset);
    ctx.clip(roof);
    art(ctx, x, y, width, rows[0] - y + 9);
    ctx.restore();
  }

  // Two dashes in the print run through the "myself" and "%temp%" fields.
  // Repair their outlines once on the working sheet, before sampling the blocks.
  function repairLabels(ctx, scale) {
    ctx.save();
    ctx.scale(scale, scale);
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(858.9, 1086, 8, 16);
    ctx.fillStyle = "#fff";
    ctx.fillRect(846.7, 1105, 10.2, 14.7);
    ctx.fillRect(842.2, 1120, 8.5, 13.2);
    ctx.lineJoin = ctx.lineCap = "round";
    ctx.strokeStyle = DRAWING_INTELLIGENCE_PURPLE;
    ctx.lineWidth = 1.35;
    ctx.stroke(new Path2D("M846 1117.9 H857.5"));
    ctx.lineWidth = .98;
    ctx.stroke(new Path2D(`M846 1107.7 H851 A4.5 4.5 0 0 1 851 1116.7 H846
      M848.4 1111.5 h3.2 l-1.6 2 Z
      M851 1121.6 H846 Q844.4 1121.6 844.4 1123.5 V1130
      Q844.4 1131.6 846 1131.6 H851`));
    // Borrow the matching percent sign from the other end of the same field.
    ctx.drawImage(ctx.canvas, 861.8 * scale, 1124 * scale, 4.5 * scale, 6 * scale,
      846.4, 1124, 4.5, 6);
    ctx.restore();
  }

  // The original stack foundations follow each crayon hill. Omit only the
  // movable portions and cable runs from the static art, leaving clear air.
  const landscape = new Path2D(`M40 930 H1399 V1732 H40Z
    M76 1139 H130 V935 H500 V980 H470 V1110 L461 1153 L435 1166 V1094 H262 V1168 H190 V1303 H76Z
    M262 1094 H404 V1196 H262Z
    M451 1168 L464 1161 L505 1246 H577 V1296 H480 V1241Z
    M637 937 H765 V1106 H637Z
    M783 1208 H815 L826 1171 L833 1174 L826 1208 H892 V1278 H783Z
    M834 1135 H847 L837 1164 L829 1163Z
    M790 937 H981 V1025 H1029 V1091 H1084 V1209 H925 V1091 H861 V1093 H790Z
    M1109 937 H1333 V1243 H1109Z`);
  function terrain(ctx, art, left, width) {
    ctx.save();
    ctx.clip(landscape, "evenodd");
    art(ctx, left, 940, width, 790);
    ctx.restore();
  }

  const cloudLeft = new Path2D(`M876 888 L885 875 L887.5 864 Q891 821 962 829
    L975 815 L990 813 L1000 809 H1057 L1078 881 L1110 897 V931
    L975 925 L946 929 L923 933 H876Z`);
  const cloudSeam = new Path2D("M1109 902 C1145 915 1172 920 1220 902 M1110 927 Q1142 926 1180 925");
  const cloudTip = new Path2D("M1297 924 Q1319 925 1301 909");
  // The printed tower divides this cloud into three pieces. Rejoin their
  // interiors under the original contours as the tower and cloud move apart.
  const cloudPaper = new Path2D(`M898 890 C874 864 898 813 966 839
    C975 799 1068 805 1043 864 Q1068 862 1072 886 L1109 902
    C1145 915 1172 920 1220 902 Q1273 875 1301 909 Q1319 925 1297 924
    Q1256 921 1180 925 Q1142 926 1110 927 Q1037 916 936 927
    C868 933 872 891 898 890Z`);
  function cloud(ctx, art, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.lineWidth = 2.1;
    ctx.fill(cloudPaper);
    ctx.save();
    ctx.clip(cloudLeft);
    art(ctx, 876, 809, 235, 124);
    ctx.restore();
    ctx.stroke(cloudSeam);
    art(ctx, 1220, 886, 84, 26);
    art(ctx, 1180, 916, 118, 11);
    ctx.stroke(cloudTip);
    ctx.restore();
  }

  // These masks end at the cloud outlines, before the first printed dash.
  const westCloud = new Path2D(`M109 745 L119 684 L125 589 H349 L478 689 L557 730
    L666 701 L682 703 L697 709 L716 713 L730 715 L777 753 L753 771 L688 767
    L636 772 L610 773 L546 773 L453 771 L106 778Z`);
  const highCloud = new Path2D(`M727 592 L770 548 L987 544 L1095 446 H1334 V618
    L966 610 L928 604 L906 602.5 L814 605 L729 609Z`);

  // Use the same offsets for the clouds and their attachment points. Each
  // wire has one continuous dash phase, even across the two poster panels.
  function network(ctx, art, floors, phase, t) {
    const [left, , middle, rear, monster, right, small, front] = floors.map(floor => floor.offset);
    const wx = 23 * sin(.24 * t), wy = 6 * sin(.49 * t);
    const hx = 29 * sin(.21 * t + .7), hy = 6 * sin(.46 * t + .5);
    const lx = 9 * sin(.68 * t), ly = 3 * sin(1.15 * t);

    ctx.save();
    ctx.setLineDash([10, 6]);
    ctx.lineDashOffset = -7 * t;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(825 + hx, 600 + hy);
    ctx.quadraticCurveTo(783 + (wx + hx) / 2, 672, 699 + wx, 711 + wy);
    ctx.moveTo(906 + hx, 599 + hy);
    ctx.bezierCurveTo(896 + hx, 652, 929 + lx, 709, 990 + lx, 818 + ly);
    ctx.moveTo(698 + wx, 765 + wy);
    ctx.bezierCurveTo(756 + wx, 805, 854 + lx, 861, 892 + lx, 865 + ly);
    ctx.stroke();

    // Keep the printed crossings. Draw the blocks before the descending
    // wires so the dashes flow over them without a break.
    ctx.save();
    ctx.setLineDash([]);
    cloud(ctx, art, lx, ly);
    towers.forEach((tower, i) => build(ctx, art, tower, floors[i]));
    drawParrot(ctx, art, phase, t, builtAt, resetAt);
    ctx.restore();

    ctx.beginPath();
    ctx.moveTo(547 + wx, 769 + wy);
    ctx.bezierCurveTo(436 + wx, 966 + left * .25, 301, 1099 + left * .7, 129, 1162 + left);
    ctx.moveTo(605 + wx, 769 + wy);
    ctx.bezierCurveTo(406 + wx, 1010, 420, 1116 + small, 494, 1249 + small);
    ctx.moveTo(642 + wx, 768 + wy);
    ctx.bezierCurveTo(633 + wx, 781 + wy + middle * .25, 639 - middle * .3, 790 + middle * .8, 647, 800 + middle);
    ctx.moveTo(926 + hx, 601 + hy);
    ctx.bezierCurveTo(956 + hx, 683, 1082, 801 + right * .65, 1161, 875 + right);

    ctx.moveTo(953 + lx, 927 + ly);
    ctx.bezierCurveTo(925 + lx, 958, 853, 1007 + rear, 815, 1031 + rear);
    ctx.moveTo(964 + lx, 926 + ly);
    ctx.bezierCurveTo(917 + lx, 973, 816, 1165 + front * .75, 820, 1216 + front);
    ctx.moveTo(976 + lx, 925 + ly);
    ctx.bezierCurveTo(908 + lx, 992, 926, 1060 + monster, 945, 1094 + monster);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(wx, wy);
    ctx.clip(westCloud);
    art(ctx, 109, 588, 660, 188);
    ctx.restore();
    ctx.save();
    ctx.translate(hx, hy);
    ctx.clip(highCloud);
    art(ctx, 728, 446, 607, 164);
    ctx.restore();
  }

  const dancerPaper = new Path2D(`M979 1049 C987 1019 1016 1027 1018 1050
    Q1020 1064 1009 1069 Q1014 1082 1006 1090 L1016 1091 L1001 1093
    Q1009 1081 1005 1071 Q997 1072 990 1068 Q977 1078 974 1093
    L957 1082 L961 1081 L970 1088 L986 1066 Q977 1061 978 1049Z`);
  // The printed feet touch the roofs. Reopen the gaps around the legs
  // as the characters jump, and replace the missing soles with short strokes.
  // Cut around the right shoulder so the moving arm can pass behind the body.
  const shoulder = "M1017.1 1044.2 C1020 1051.4 1019.9 1063.4 1011.6 1067.7";
  const shoulderInk = new Path2D(shoulder);
  const dancerMask = new Path2D(`${shoulder} L1011.6 1069.3 H1028 V1092 H1016 V1093 H1001
    Q1009 1081 1005 1071 Q996 1073 990 1069 Q978 1079 975 1093 H954 V1026 H1028 V1044.2Z`);
  const dancerFeet = new Path2D("M1000.7 1092.7 Q1009 1093.4 1015.9 1092.4 M970 1091 L973 1093");

  function wave(ctx, t) {
    // Two greetings per tower cycle. Uncurl the hand as the elbow lifts,
    // letting the wrist follow the forearm a fraction of a beat later.
    const phase = t % 12.5 - 4;
    const raised = ease(clamp(min(phase, 3.6 - phase) / .7));
    const swing = ease(clamp(min(phase - .45, 3.15 - phase) / .45));
    const beat = (phase - .7) * 2 * PI / .88;
    const elbowX = 1022.9 + 3.5 * raised;
    const elbowY = 1051.7 - 6 * raised;
    const angle = 2.03 - 3.31 * raised + .37 * swing * sin(beat);
    const wristX = elbowX + 11.3 * cos(angle);
    const wristY = elbowY + 11.3 * sin(angle);

    ctx.save();
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(1015, 1046);
    ctx.lineTo(elbowX, elbowY);
    ctx.lineTo(wristX, wristY);
    ctx.lineWidth = 4.8;
    ctx.stroke();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 1.95;
    ctx.stroke();

    ctx.translate(wristX, wristY);
    ctx.rotate(angle + PI / 2 + .29 * swing * sin(beat - .65));
    ctx.strokeStyle = DRAWING_INTELLIGENCE_PURPLE;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.moveTo(-1.45, .3);
    ctx.bezierCurveTo(-4, -1, -5 - 2 * raised, -5, -2.8, -4 - raised);
    ctx.lineTo(-2.25, -3.6);
    ctx.bezierCurveTo(-3, -7 - 6 * raised, -.1, -7 - 6 * raised, -.1, -5);
    ctx.bezierCurveTo(1.4, -7 - 5 * raised, 3.6, -6 - 6 * raised, 2.8, -4.1);
    ctx.bezierCurveTo(5 + 2 * raised, -6 - 4 * raised, 4.5, -1.2, 1.35, .3);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function dancer(ctx, art, t, rise) {
    const jump = max(0, sin(t * 3.7)) ** 3;
    const blink = max(0, cos(t * 2.1 - 3.6)) ** 100;
    ctx.save();
    ctx.translate(994, 1093 + rise - 6 * jump);
    ctx.rotate(.055 * sin(t * 3.7));
    ctx.translate(-994, -1093);
    wave(ctx, t);
    ctx.save();
    ctx.clip(dancerMask);
    ctx.fill(dancerPaper);
    art(ctx, 954, 1026, 74, 67);
    ctx.restore();
    ctx.lineWidth = 1.5;
    ctx.stroke(shoulderInk);
    ctx.lineWidth = 1.65;
    ctx.stroke(dancerFeet);
    // Move the original pupil, then close an eyelid over the eye.
    ctx.beginPath();
    ctx.arc(1000.6, 1040, 5.5, 0, PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(1.25 * sin(1.3 * t), -.65 * cos(1.75 * t));
    ctx.beginPath();
    ctx.ellipse(1000.6, 1040.3, 3.65, 4.05, 0, 0, PI * 2);
    ctx.clip();
    art(ctx, 997, 1036, 7.5, 8.3);
    ctx.restore();
    if (blink > .05) {
      ctx.beginPath();
      ctx.arc(1000.6, 1040, 8.6, 0, PI * 2);
      ctx.clip();
      const lid = 1031 + 18 * blink;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(991, 1031);
      ctx.lineTo(991, lid - 4);
      ctx.quadraticCurveTo(1000.6, lid, 1010, lid - 4);
      ctx.lineTo(1010, 1031);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  const frogMask = new Path2D(`M1252 1136 H1313 V1181 H1310 V1183 H1299
    L1294 1179 L1292 1182 H1285 L1284 1179 H1281 L1279 1182 H1275
    L1273 1179 L1269 1178 L1267 1182 H1264 V1183 H1257 V1182 H1252Z`);
  const frogFeet = new Path2D("M1257 1182.6 L1264 1182.6 M1300 1182.6 L1309.8 1182.6");
  const tongue = new Path2D("M1298 1153.5 L1308 1151 H1332 V1160 H1304 L1298 1156Z");
  function frog(ctx, art, time, t) {
    const u = clamp((time - .82) / .73);
    const hop = max(0, sin(t * 1.9)) ** 12;
    ctx.save();
    ctx.translate(1282 + 27 * (1 - u), 1247 - 63 * u - 63 * sin(PI * u) - 9 * hop);
    ctx.rotate(-.12 * sin(2 * PI * u) + .055 * hop * cos(3 * t));
    ctx.translate(-1282, -1184);
    ctx.save();
    ctx.clip(frogMask);
    ctx.beginPath();
    ctx.arc(1280.6, 1143.7, 4.6, 0, 2 * PI);
    ctx.arc(1289.8, 1144.3, 4.6, 0, 2 * PI);
    ctx.fill();
    art(ctx, 1251, 1136, 49, 46.7);
    art(ctx, 1300, 1159, 13, 23.7);
    ctx.restore();
    ctx.lineWidth = 1.8;
    ctx.stroke(frogFeet);
    ctx.translate(1299.4, 1155);
    ctx.rotate(.14 * sin(5.4 * t) + .23 * sin(3.8 * t) ** 5);
    ctx.translate(-1299.4, -1155);
    ctx.clip(tongue);
    art(ctx, 1298, 1149, 34, 10.5);
    ctx.restore();
  }

  const birdShape = new Path2D(`M1299.4 928 L1300 913 L1312 913 L1321 905
    H1341 V933 L1321 941 V946 H1310 V941 L1300 935Z`);
  const wing = new Path2D(`M1299.3 927 L1300 913 Q1306 919 1317 919
    L1319 929 Q1313 939 1300 930Z`);
  const tail = new Path2D("M1317 920 Q1298 921 1301 931");
  function bird(ctx, art, time, t, leaving) {
    if (time < 5) return;
    const u = ease(clamp((time - 5) / 2.05));
    const hop = max(0, sin(3.1 * t)) ** 5;
    const flap = clamp((1 - u) * 7) * (.51 + .47 * sin(19 * t)) + .13 * hop;
    ctx.save();
    ctx.translate(1317 + 128 * (1 - u), 947 - (1 - u) * 115 - 9 * hop);
    ctx.rotate(.065 * sin(t * 3.1) + .18 * (1 - u) * sin(14 * t));
    if (!leaving && u < .92) ctx.scale(-1, 1);
    ctx.translate(-1317, -947);
    ctx.save();
    ctx.clip(birdShape);
    art(ctx, 1299, 905, 42, 42);
    if (flap > .02) {
      ctx.fill(wing);
      ctx.lineWidth = 1.55;
      ctx.stroke(tail);
    }
    ctx.restore();
    if (flap > .02) {
      ctx.translate(1316, 922);
      ctx.rotate(flap);
      ctx.translate(-1316, -922);
      ctx.clip(wing);
      art(ctx, 1299, 913, 21, 23);
    }
    ctx.restore();
  }

  function drawCity(ctx, art, t, skyTime = t) {
    // Stagger construction, hold the completed drawing, then tuck the stacks
    // away in reverse order before the next cycle.
    const phase = t % 25;
    const time = min(phase, (25 - phase) * 2.15);
    const floors = towers.map(tower => lift(tower, time));
    ctx.save();
    ctx.fillStyle = "#fff";
    ctx.strokeStyle = DRAWING_INTELLIGENCE_PURPLE;
    ctx.lineCap = "round";
    network(ctx, art, floors, phase, skyTime);
    dancer(ctx, art, t, floors[4].offset);
    frog(ctx, art, time, t);
    bird(ctx, art, time, t, phase > 20);
    ctx.restore();
  }
  drawCity.repairLabels = repairLabels;
  drawCity.terrain = terrain;
  return drawCity;
})();
