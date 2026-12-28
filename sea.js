(function () {
var canvasC = document.getElementById('sea'), ctxC = canvasC.getContext('2d', { alpha: false });
var pauseBtn = document.getElementById('pauseSea');
var paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
var gridC = 24, ripples = [], tC = 0, crossPts = [];
var LEVELS = (function () { var a = []; for (var i = 0; i < 8; i++) a.push(0.15 + i * (1.15 / 7)); return a; })();
var viewW, viewH, shark = null, eggFish = [], foods = [];
function sizeSea() {
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  viewW = window.innerWidth; viewH = window.innerHeight;
  canvasC.width = Math.round(viewW * dpr); canvasC.height = Math.round(viewH * dpr);
  canvasC.style.width = viewW + 'px'; canvasC.style.height = viewH + 'px';
  ctxC.setTransform(dpr, 0, 0, dpr, 0, 0);
  crossPts = [];
  var n = Math.round((viewW * viewH) / 14000);
  for (var i = 0; i < n; i++) crossPts.push({ x: Math.random() * viewW, y: Math.random() * viewH, r: 3 + Math.random() * 4, ph: Math.random() * Math.PI * 2 });
  if (!shark) shark = newShark();
  /* a window made smaller leaves the shark just out of sight, and it swims back in */
  if (shark.x > viewW + BODY || shark.y > viewH + BODY) {
    shark.x = Math.min(shark.x, viewW + BODY); shark.y = Math.min(shark.y, viewH + BODY); shark.trail = straightTrail(shark);
  }
  updateHeroZone();
}
function spawnRipple(x, y, strength) { ripples.push({ x: x, y: y, t: 0, s: strength || 1 }); if (ripples.length > 8) ripples.shift(); }
function spawnFood(x, y) { foods.push({ x: x, y: y, floatY: y, drift: (Math.random() - 0.5) * 0.5, seed: Math.random() * 10, age: 0, sinking: true }); if (foods.length > 6) foods.shift(); }
function stepFoods(k) {
  for (var i = foods.length - 1; i >= 0; i--) {
    var f = foods[i]; f.age += k;
    if (f.sinking) {
      f.y += 1.6 * Math.sin(Math.PI * Math.min(f.age, 30) / 30) * k;
      if (f.age >= 30) { f.sinking = false; f.floatY = f.y - Math.sin(f.age * 0.05 + f.seed) * 2.2; }
    } else {
      f.y = f.floatY + Math.sin(f.age * 0.05 + f.seed) * 2.2;
    }
    f.x += Math.sin(f.age * 0.05 + f.seed) * f.drift * k;
    if (f.y > viewH + 20 || f.age > 600) foods.splice(i, 1);
  }
}
function drawFoods() {
  for (var i = 0; i < foods.length; i++) {
    var f = foods[i];
    var settle = Math.min(1, f.age / 16);
    var expireFade = f.age > 560 ? Math.max(0, (600 - f.age) / 40) : 1;
    var a = settle * expireFade;
    ctxC.save();
    ctxC.translate(f.x, f.y);
    ctxC.rotate(f.sinking ? f.age * 0.05 + f.seed : Math.sin(f.age * 0.04 + f.seed) * 0.3);
    ctxC.beginPath(); ctxC.ellipse(0, 0, 2.7, 1.5, 0, 0, Math.PI * 2);
    ctxC.fillStyle = 'rgba(255,255,255,' + (0.55 * a) + ')'; ctxC.fill();
    ctxC.lineWidth = 1; ctxC.strokeStyle = 'rgba(255,255,255,' + (0.25 * a) + ')'; ctxC.stroke();
    ctxC.restore();
  }
}
function spawnEggFish() {
  var right = Math.random() > 0.5, v = 1.6 + Math.random() * 0.8;
  eggFish.push({ x: right ? -90 : viewW + 10, y: viewH * (0.15 + Math.random() * 0.6), v: right ? v : -v, glyph: right ? '><((\'>' : '<\'))><' });
}
function stepEggFish(k) {
  for (var i = eggFish.length - 1; i >= 0; i--) {
    var f = eggFish[i];
    f.x += f.v * k; f.y += Math.sin((tC + i * 10) * 0.03) * 0.4 * k;
    if (f.x > viewW + 100 || f.x < -100) eggFish.splice(i, 1);
  }
}
function drawEggFish() {
  ctxC.font = (gridC * 1.4) + 'px ui-monospace, monospace'; ctxC.textBaseline = 'top';
  ctxC.fillStyle = 'rgba(255,255,255,0.9)';
  eggFish.forEach(function (f) { ctxC.fillText(f.glyph, f.x, f.y); });
}
var HERO_ZONE = null;
/* the part of the window the shark steers around: Lumi and the words beside her */
function updateHeroZone() {
  var r = document.querySelector('.lumi').getBoundingClientRect(), pad = 10;
  HERO_ZONE = { cx: (r.left + r.right) / 2, cy: (r.top + r.bottom) / 2, rx: r.width / 2 + pad, ry: r.height / 2 + pad };
}
/* The shark only ever moves forward along an arc no tighter than TIGHTEST, and its body lies on the path its head took.
   Lengths are pixels, speeds are pixels per 1/30 s. */
var SCALE = 3, BODY = 140, MOUTH = 45, TRAIL_GAP = 3, TIGHTEST = 1 / 95, CRUISE = 1.7, CHASE = 3.2;
function newShark() {
  var s = { x: viewW * 0.5, y: viewH * 0.8, angle: Math.random() * Math.PI * 2, curve: 0, aim: 0, wob: 0, speed: CRUISE, think: 0, goal: null };
  s.trail = straightTrail(s);
  return s;
}
function straightTrail(s) {
  var trail = [];
  for (var d = 0; d <= BODY + 4 * TRAIL_GAP; d += TRAIL_GAP) trail.push({ x: s.x - Math.cos(s.angle) * d, y: s.y - Math.sin(s.angle) * d, angle: s.angle });
  return trail;
}
/* where the spine is, and which way it points, this many pixels ahead of the shoulders (behind when negative) */
function spineAt(ahead) {
  if (ahead >= 0) {
    var mid = shark.angle + shark.curve * ahead / 2;
    return { x: shark.x + Math.cos(mid) * ahead, y: shark.y + Math.sin(mid) * ahead, angle: shark.angle + shark.curve * ahead };
  }
  var head = shark.trail[0], first = Math.hypot(shark.x - head.x, shark.y - head.y), a = shark, b = head, f = -ahead / (first || 1);
  if (-ahead > first) {
    var steps = (-ahead - first) / TRAIL_GAP, i = Math.min(Math.floor(steps), shark.trail.length - 2);
    a = shark.trail[i]; b = shark.trail[i + 1]; f = steps - i;
  }
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, angle: a.angle + (b.angle - a.angle) * f };
}
function pathCost(curve, to, hungry) {
  var x = shark.x, y = shark.y, angle = shark.angle, bend = shark.curve, nearest = Infinity, STEP = 12, REACH = 28;
  var margin = Math.min(75, viewW * 0.17, viewH * 0.17) * (hungry ? 0.5 : 1);
  var cost = 20 * (Math.abs(curve - shark.aim) + Math.abs(curve)) / TIGHTEST;
  for (var n = 0; n < REACH; n++) {
    bend += (curve - bend) * 0.5; angle += bend * STEP;
    x += Math.cos(angle) * STEP; y += Math.sin(angle) * STEP;
    var soon = 1 - n / (REACH * 1.5);
    var past = Math.max(0, margin - x, x - viewW + margin, margin - y, y - viewH + margin) / margin;
    var hx = (x - HERO_ZONE.cx) / (HERO_ZONE.rx + 30), hy = (y - HERO_ZONE.cy) / (HERO_ZONE.ry + 30);
    var under = Math.max(0, 1 - Math.sqrt(hx * hx + hy * hy));
    cost += soon * (60 * past * past + 60 * past + (hungry ? 30 : 90) * under);
    nearest = Math.min(nearest, Math.hypot(x + Math.cos(angle) * MOUTH - to.x, y + Math.sin(angle) * MOUTH - to.y));
  }
  return cost + nearest * (hungry ? 4 : 0.6);
}
/* food inside the tightest circle the shark can swim is out of reach until the shark has moved on */
function reachable(f) {
  for (var side = -1; side <= 1; side += 2) {
    var cx = shark.x - Math.sin(shark.angle) * side / TIGHTEST, cy = shark.y + Math.cos(shark.angle) * side / TIGHTEST;
    if (Math.hypot(f.x - cx, f.y - cy) < 1 / TIGHTEST - 10) return false;
  }
  return true;
}
function nearestFood() {
  var best = null, bestD = Infinity;
  foods.forEach(function (f) {
    var d = Math.hypot(f.x - shark.x, f.y - shark.y);
    if (d < bestD && reachable(f)) { best = f; bestD = d; }
  });
  return best;
}
/* somewhere to swim to when there is nothing to eat */
function openWater() {
  return { x: viewW * (0.12 + Math.random() * 0.76), y: viewH * (0.12 + Math.random() * 0.76), until: tC + 300 };
}
function chooseCurve() {
  var food = nearestFood(), best = Infinity, pick = 0;
  if (!shark.goal || tC > shark.goal.until || Math.hypot(shark.goal.x - shark.x, shark.goal.y - shark.y) < 90) shark.goal = openWater();
  for (var i = -6; i <= 6; i++) {
    var curve = TIGHTEST * i / 6, cost = pathCost(curve, food || shark.goal, !!food);
    if (cost < best) { best = cost; pick = curve; }
  }
  shark.aim = pick;
}
function stepShark(k) {
  shark.think -= k;
  if (shark.think <= 0) { chooseCurve(); shark.think = 3; }
  shark.curve += (shark.aim - shark.curve) * (1 - Math.exp(-0.1 * k));
  shark.speed += ((foods.length ? CHASE : CRUISE) - shark.speed) * (1 - Math.exp(-0.06 * k));
  var dist = shark.speed * k, mid = shark.angle + shark.curve * dist / 2;
  shark.x += Math.cos(mid) * dist; shark.y += Math.sin(mid) * dist;
  shark.angle += shark.curve * dist;
  shark.wob += 0.14 * dist / CRUISE;
  var last = shark.trail[0], gone = Math.hypot(shark.x - last.x, shark.y - last.y);
  for (; gone >= TRAIL_GAP; gone -= TRAIL_GAP) {
    var f = TRAIL_GAP / gone;
    last = { x: last.x + (shark.x - last.x) * f, y: last.y + (shark.y - last.y) * f, angle: last.angle + (shark.angle - last.angle) * f };
    shark.trail.unshift(last); shark.trail.pop();
  }
  var mouth = spineAt(MOUTH);
  foods = foods.filter(function (f) {
    if (Math.hypot(f.x - mouth.x, f.y - mouth.y) >= 30) return true;
    spawnRipple(f.x, f.y, 0.9);
    return false;
  });
}
/* draws the shark's flat outline along its spine */
function sharkPen(ctx) {
  function at(x, y) {
    var p = spineAt(x * SCALE), r = y * SCALE;
    return [(p.x - Math.sin(p.angle) * r - shark.x) / SCALE, (p.y + Math.cos(p.angle) * r - shark.y) / SCALE, p.angle];
  }
  return {
    moveTo: function (x, y) { var p = at(x, y); ctx.moveTo(p[0], p[1]); },
    lineTo: function (x, y) { var p = at(x, y); ctx.lineTo(p[0], p[1]); },
    quadraticCurveTo: function (ax, ay, x, y) { var a = at(ax, ay), p = at(x, y); ctx.quadraticCurveTo(a[0], a[1], p[0], p[1]); },
    bezierCurveTo: function (ax, ay, bx, by, x, y) { var a = at(ax, ay), b = at(bx, by), p = at(x, y); ctx.bezierCurveTo(a[0], a[1], b[0], b[1], p[0], p[1]); },
    arc: function (x, y, r, from, to) { var p = at(x, y); ctx.arc(p[0], p[1], r, from, to); },
    ellipse: function (x, y, rx, ry, turn, from, to) { var p = at(x, y); ctx.ellipse(p[0], p[1], rx, ry, turn + p[2], from, to); }
  };
}
function drawSharkRealistic(ctx, wobble) {
  var pen = sharkPen(ctx);
  var N = 16;
  var PROF = [2.4, 3.9, 4.4, 4.4, 4.2, 3.9, 3.5, 3.1, 2.7, 2.3, 1.95, 1.65, 1.35, 1.05, 0.8, 0.55, 0.3];
  var TAU = 6.28318530718;
  function sway(t) { return Math.sin(wobble - t * 5.0) * (0.35 + 3.0 * t * t); }
  function px(t) { return t <= 0.35 ? 15 - 38 * t : 1.7 - (t - 0.35) * 64; }
  function wAt(t) {
    var f = t * N, i0 = Math.floor(f);
    if (i0 >= N) i0 = N - 1;
    var fr = f - i0;
    return PROF[i0] * (1 - fr) + PROF[i0 + 1] * fr;
  }
  function rnd(k) { var s = Math.sin(k * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }

  var sx = [], sy = [], i, t, s;
  for (i = 0; i <= N; i++) { t = i / N; sx.push(px(t)); sy.push(sway(t)); }
  var noseY = sy[0];

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // caudal fin: long blade trailing past the tail tip + small ventral lobe
  var dxT = sx[N] - sx[N - 1], dyT = sy[N] - sy[N - 1];
  var lenT = Math.sqrt(dxT * dxT + dyT * dyT) || 1;
  var exT = sx[N] + (dxT / lenT) * 6.2;
  var eyT = sy[N] + (dyT / lenT) * 6.2 + Math.sin(wobble - 5.9) * 0.9;
  ctx.beginPath();
  pen.moveTo(sx[N - 2], sy[N - 2] - 0.9);
  pen.quadraticCurveTo(sx[N] - 1.0, sy[N] - 1.7, exT, eyT);
  pen.quadraticCurveTo(sx[N], sy[N] + 1.3, sx[N - 2], sy[N - 2] + 0.9);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 0.55;
  ctx.stroke();
  var vx = px(0.88), vy = sway(0.88);
  ctx.beginPath();
  pen.moveTo(vx + 1.0, vy);
  pen.quadraticCurveTo(vx - 0.9, vy + 2.4, vx - 2.3, vy + 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // paired fins, drawn under the body: big forward pectoral paddles + smaller pelvics
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 0.65;
  var byP = sway(0.12), byV = sway(0.30);
  for (s = -1; s <= 1; s += 2) {
    var flap = Math.sin(wobble + s * 1.57) * 0.7;
    ctx.beginPath();
    pen.moveTo(11.8, byP + s * 2.6);
    pen.bezierCurveTo(11.6 + flap, byP + s * 7.6, 8.2 + flap, byP + s * 9.2, 6.2, byP + s * 7.2);
    pen.bezierCurveTo(5.3, byP + s * 5.6, 6.1, byP + s * 3.5, 7.6, byP + s * 3.1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    var flap2 = Math.sin(wobble - s * 1.57) * 0.5;
    ctx.beginPath();
    pen.moveTo(4.7, byV + s * 2.2);
    pen.bezierCurveTo(4.5 + flap2, byV + s * 5.0, 2.4 + flap2, byV + s * 6.0, 1.3, byV + s * 4.6);
    pen.quadraticCurveTo(1.1, byV + s * 3.0, 2.4, byV + s * 2.1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // body silhouette: wide flat head, blunt rounded snout, long whip tail
  ctx.beginPath();
  pen.moveTo(sx[1], sy[1] - PROF[1]);
  for (i = 2; i <= N; i++) pen.lineTo(sx[i], sy[i] - PROF[i]);
  pen.lineTo(sx[N], sy[N]);
  for (i = N - 1; i >= 1; i--) pen.lineTo(sx[i], sy[i] + PROF[i]);
  pen.quadraticCurveTo(16.6, noseY + 2.6, 16.9, noseY);
  pen.quadraticCurveTo(16.6, noseY - 2.6, sx[1], sy[1] - PROF[1]);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 0.8;
  ctx.stroke();

  // faint spine centerline
  ctx.beginPath();
  pen.moveTo(sx[0], sy[0]);
  for (i = 1; i <= N; i++) pen.lineTo(sx[i], sy[i]);
  ctx.strokeStyle = 'rgba(255,255,255,0.2)';
  ctx.lineWidth = 0.4;
  ctx.stroke();

  // two small dorsal fins, set well back toward the tail, leaning with the sway
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 0.5;
  var d1x = px(0.44), d1y = sway(0.44);
  var lean1 = (sway(0.52) - sway(0.36)) * 0.55;
  ctx.beginPath();
  pen.moveTo(d1x + 1.5, d1y);
  pen.quadraticCurveTo(d1x - 0.5, d1y - 1.15, d1x - 2.3, d1y + lean1);
  pen.quadraticCurveTo(d1x - 0.5, d1y + 1.15, d1x + 1.5, d1y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  var d2x = px(0.58), d2y = sway(0.58);
  var lean2 = (sway(0.66) - sway(0.50)) * 0.55;
  ctx.beginPath();
  pen.moveTo(d2x + 1.2, d2y);
  pen.quadraticCurveTo(d2x - 0.4, d2y - 0.95, d2x - 1.9, d2y + lean2);
  pen.quadraticCurveTo(d2x - 0.4, d2y + 0.95, d2x + 1.2, d2y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // gill slits
  ctx.beginPath();
  for (s = -1; s <= 1; s += 2) {
    for (i = 0; i < 4; i++) {
      var gx = 11.5 - i * 0.75;
      var gy = sway((15 - gx) / 38);
      pen.moveTo(gx, gy + s * 1.9);
      pen.lineTo(gx - 0.5, gy + s * 3.1);
    }
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 0.35;
  ctx.stroke();

  // leopard spot scatter (seeded, skips the ocelli zone)
  var ox = px(0.185), oBase = sway(0.185), ow = wAt(0.185);
  var oyA = oBase - ow * 0.54, oyB = oBase + ow * 0.54;
  ctx.beginPath();
  for (i = 0; i < 26; i++) {
    var st = 0.05 + 0.88 * rnd(i * 3 + 1);
    var su = rnd(i * 3 + 2) * 2 - 1;
    var spx = px(st), hw = wAt(st);
    var spy = sway(st) + su * hw * 0.7;
    var dA = (spx - ox) * (spx - ox) + (spy - oyA) * (spy - oyA);
    var dB = (spx - ox) * (spx - ox) + (spy - oyB) * (spy - oyB);
    if (dA < 7.5 || dB < 7.5) continue;
    var r = (0.3 + 0.38 * rnd(i * 3 + 3)) * (0.55 + 0.45 * (1 - st));
    pen.moveTo(spx + r, spy);
    pen.arc(spx, spy, r, 0, TAU);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fill();

  // the epaulette ocelli: big dark discs with a bright ring + faint outer halo
  for (s = -1; s <= 1; s += 2) {
    var oy = oBase + s * ow * 0.54;
    ctx.beginPath();
    pen.arc(ox, oy, 1.85, 0, TAU);
    ctx.fillStyle = 'rgba(0,0,0,0.85)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 0.55;
    ctx.stroke();
    ctx.beginPath();
    pen.arc(ox, oy, 2.5, 0, TAU);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 0.35;
    ctx.stroke();
  }

  // eyes + pupils + nasal barbels
  var eyY = sway(0.055);
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath(); pen.ellipse(12.9, eyY - 1.7, 0.55, 0.28, -0.3, 0, TAU); ctx.fill();
  ctx.beginPath(); pen.ellipse(12.9, eyY + 1.7, 0.55, 0.28, 0.3, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.85)';
  ctx.beginPath(); pen.ellipse(13.0, eyY - 1.7, 0.26, 0.14, -0.3, 0, TAU); ctx.fill();
  ctx.beginPath(); pen.ellipse(13.0, eyY + 1.7, 0.26, 0.14, 0.3, 0, TAU); ctx.fill();
  ctx.beginPath();
  pen.moveTo(15.2, noseY - 1.0);
  pen.quadraticCurveTo(16.3, noseY - 1.5, 16.9, noseY - 2.1);
  pen.moveTo(15.2, noseY + 1.0);
  pen.quadraticCurveTo(16.3, noseY + 1.5, 16.9, noseY + 2.1);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 0.35;
  ctx.stroke();
}
function drawShark() {
  ctxC.save();
  ctxC.translate(shark.x, shark.y);
  ctxC.scale(SCALE, SCALE);
  drawSharkRealistic(ctxC, shark.wob);
  ctxC.restore();
}
var RIPPLE_CUTOFF2 = 62500;
function rippleAmplitude(r, d) {
  return Math.sin(d * 0.045 - r.t * 0.32) * Math.exp(-d * 0.012) * Math.exp(-r.t * 0.025) * r.s * 0.25;
}
function drawContours() {
  if (!ripples.length) return;
  var cutoff = Math.sqrt(RIPPLE_CUTOFF2), steps = 48;
  ctxC.lineCap = 'round';
  for (var li = 0; li < LEVELS.length; li++) {
    var level = LEVELS[li], any = false;
    ctxC.beginPath();
    for (var ri = 0; ri < ripples.length; ri++) {
      var r = ripples[ri];
      var prevD = 0, prevH = rippleAmplitude(r, 0);
      for (var i = 1; i <= steps; i++) {
        var d = cutoff * i / steps, h = rippleAmplitude(r, d);
        if ((prevH - level) * (h - level) < 0) {
          var lo = prevD, hi = d, lh = prevH;
          for (var b = 0; b < 6; b++) {
            var mid = (lo + hi) / 2, mh = rippleAmplitude(r, mid);
            if ((lh - level) * (mh - level) <= 0) hi = mid;
            else { lo = mid; lh = mh; }
          }
          var radius = (lo + hi) / 2;
          if (radius > 1) { ctxC.moveTo(r.x + radius, r.y); ctxC.arc(r.x, r.y, radius, 0, Math.PI * 2); any = true; }
        }
        prevD = d; prevH = h;
      }
    }
    if (any) {
      ctxC.strokeStyle = 'rgba(255,255,255,' + (0.22 + li * 0.028) + ')';
      ctxC.lineWidth = 1.2;
      ctxC.stroke();
    }
  }
}
/* stars of about the same brightness are drawn in one stroke */
var STAR_SHADES = 10;
function drawCrosshairs() {
  var shades = [];
  for (var i = 0; i < STAR_SHADES; i++) shades.push(new Path2D());
  crossPts.forEach(function (p) {
    var edx = (p.x - HERO_ZONE.cx) / HERO_ZONE.rx, edy = (p.y - HERO_ZONE.cy) / HERO_ZONE.ry;
    if (edx * edx + edy * edy < 1) return;
    var path = shades[Math.round((0.5 + 0.5 * Math.sin(tC * 0.045 + p.ph)) * (STAR_SHADES - 1))];
    path.moveTo(p.x - p.r, p.y); path.lineTo(p.x + p.r, p.y);
    path.moveTo(p.x, p.y - p.r); path.lineTo(p.x, p.y + p.r);
  });
  ctxC.lineWidth = 1;
  shades.forEach(function (path, i) {
    ctxC.strokeStyle = 'rgba(255,255,255,' + (0.41 + 0.54 * i / (STAR_SHADES - 1)) + ')';
    ctxC.stroke(path);
  });
}
/* k is the time since the last frame, in 1/30 s, so every screen shows the same speed */
function drawTideFrame(k) {
  tC += k;
  ctxC.fillStyle = '#000'; ctxC.fillRect(0, 0, viewW, viewH);
  drawContours();
  drawCrosshairs();
  stepFoods(k); drawFoods();
  stepShark(k); drawShark();
  stepEggFish(k); drawEggFish();
  for (var i = ripples.length - 1; i >= 0; i--) { ripples[i].t += k; if (ripples[i].t > 90) ripples.splice(i, 1); }
}

/* the blur in the glass is the dearest thing on the page; a machine under 50 pictures a second three times in a row goes without it, so one slow start does not count */
var framesTimed = 0, msTimed = 0, slowRuns = 0;
/* without a graphics card Chrome also blurs a tall scrolled card wrongly: part stays sharp, the rest shows mirrored stars */
if (!document.createElement('canvas').getContext('webgl', { failIfMajorPerformanceCaveat: true })) document.body.classList.add('plainGlass');
function watchSpeed(ms) {
  framesTimed++; msTimed += Math.min(ms, 100);
  if (framesTimed < 50) return;
  slowRuns = msTimed / framesTimed > 20 ? slowRuns + 1 : 0;
  if (slowRuns === 3) document.body.classList.add('plainGlass');
  framesTimed = 0; msTimed = 0;
}
var lastFrame = 0;
function loop(now) {
  if (paused) return;
  requestAnimationFrame(loop);
  var ms = now - lastFrame;
  /* about 60 pictures a second on a fast screen, 72 on a 144 Hz one */
  if (ms < 13) return;
  lastFrame = now;
  if (document.readyState === 'complete') watchSpeed(ms);
  drawTideFrame(Math.min(ms, 50) * 30 / 1000);
}
/* Lumi moves with the shark; her loop loads last, over a still of its first frame.
   Out of sight she goes back to the still: a browser decodes every frame it missed when a loop comes back into view, and the page freezes. */
var lumiSource = document.querySelector('.lumi source'), lumiInView = false;
function showLumi() {
  var file = paused || !lumiInView || document.hidden ? '/lumi-still.avif' : '/lumi-loop.avif?v=2';
  if (lumiSource.getAttribute('srcset') !== file) lumiSource.srcset = file;
}
window.addEventListener('load', function () {
  new IntersectionObserver(function (seen) { lumiInView = seen[seen.length - 1].isIntersecting; showLumi(); }).observe(document.querySelector('.lumi'));
});
document.addEventListener('visibilitychange', showLumi);
function showPauseState() { pauseBtn.textContent = paused ? 'Play motion' : 'Pause motion'; }

window.addEventListener('resize', function () {
  /* a phone's address bar sliding away is not a new window size */
  if (window.innerWidth === viewW && Math.abs(window.innerHeight - viewH) < 120) return;
  sizeSea();
  if (paused) drawTideFrame(1);
});
window.addEventListener('scroll', updateHeroZone, { passive: true });
window.addEventListener('click', function (e) {
  if (e.target.closest('a, button, dialog, [popover], .panel, .player')) return;
  spawnFood(e.clientX, e.clientY); spawnRipple(e.clientX, e.clientY, 1.4);
  if (paused) drawTideFrame(1);
});
document.getElementById('eggFish').addEventListener('click', function () { spawnEggFish(); if (paused) drawTideFrame(1); });
pauseBtn.addEventListener('click', function () { paused = !paused; showPauseState(); showLumi(); requestAnimationFrame(loop); });
pauseBtn.hidden = false;
showPauseState();
sizeSea();
drawTideFrame(1);
requestAnimationFrame(loop);
})();
