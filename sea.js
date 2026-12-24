(function () {
var canvasC = document.getElementById('sea'), ctxC = canvasC.getContext('2d');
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
  if (!shark) shark = { x: viewW * 0.5, y: viewH * 0.8, angle: Math.random() * Math.PI * 2, wander: 0, wob: 0, speed: 1.7, target: null };
  updateHeroZone();
}
function angleDiff(a, b) { return ((a - b + Math.PI * 3) % (Math.PI * 2)) - Math.PI; }
function spawnRipple(x, y, strength) { ripples.push({ x: x, y: y, t: 0, s: strength || 1 }); if (ripples.length > 8) ripples.shift(); }
function spawnFood(x, y) { foods.push({ x: x, y: y, floatY: y, drift: (Math.random() - 0.5) * 0.5, seed: Math.random() * 10, age: 0, sinking: true }); if (foods.length > 6) foods.shift(); }
function stepFoods() {
  for (var i = foods.length - 1; i >= 0; i--) {
    var f = foods[i]; f.age++;
    if (f.sinking) {
      var sinkT = Math.min(f.age, 30) / 30;
      f.y += 1.6 * Math.sin(Math.PI * sinkT);
      if (f.age % 14 === 0) spawnRipple(f.x, f.y, 0.16);
      if (f.age >= 30) { f.sinking = false; f.floatY = f.y; }
    } else {
      f.y = f.floatY + Math.sin(f.age * 0.05 + f.seed) * 2.2;
    }
    f.x += Math.sin(f.age * 0.05 + f.seed) * f.drift;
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
  eggFish.push({ x: -40, y: viewH * (0.15 + Math.random() * 0.6), v: 1.6 + Math.random() * 0.8, glyph: Math.random() > 0.5 ? '><((\'>' : '<\'))><' });
}
function stepEggFish() {
  for (var i = eggFish.length - 1; i >= 0; i--) {
    var f = eggFish[i];
    f.x += f.v; f.y += Math.sin((tC + i * 10) * 0.03) * 0.4;
    if (tC % 6 === 0) spawnRipple(f.x, f.y, 0.5);
    if (f.x > viewW + 60) eggFish.splice(i, 1);
  }
}
function drawEggFish() {
  ctxC.font = (gridC * 1.4) + 'px ui-monospace, monospace'; ctxC.textBaseline = 'top';
  ctxC.fillStyle = 'rgba(255,255,255,0.9)';
  eggFish.forEach(function (f) { ctxC.fillText(f.glyph, f.x, f.y); });
}
var HERO_ZONE = null;
/* the part of the window the shark steers around: the bare text of the header */
function updateHeroZone() {
  var r = document.querySelector('.lumi').getBoundingClientRect(), pad = 10;
  HERO_ZONE = { cx: (r.left + r.right) / 2, cy: (r.top + r.bottom) / 2, rx: r.width / 2 + pad, ry: r.height / 2 + pad };
}
function heroAvoid() {
  var wdx = shark.x - HERO_ZONE.cx, wdy = shark.y - HERO_ZONE.cy;
  var ndist = Math.sqrt((wdx / HERO_ZONE.rx) * (wdx / HERO_ZONE.rx) + (wdy / HERO_ZONE.ry) * (wdy / HERO_ZONE.ry)) || 0.001;
  var margin = 0.65;
  if (!HERO_ZONE._avoid) HERO_ZONE._avoid = {};
  var state = HERO_ZONE._avoid;
  if (ndist >= 1 + margin) { state.sign = undefined; return null; }
  var outward = Math.atan2(wdy, wdx);
  if (state.sign === undefined) state.sign = angleDiff(outward, shark.angle) >= 0 ? -1 : 1;
  var tangent = outward + state.sign * Math.PI / 2;
  var depth = Math.max(0, (1 + margin - ndist) / margin);
  var inside = Math.max(0, (1.08 - ndist) / 1.08);
  var delta = angleDiff(tangent, shark.angle) * (1 - inside) + angleDiff(outward, shark.angle) * inside;
  return { delta: delta, weight: Math.min(1, Math.max(depth, inside)) };
}
function borderAvoid() {
  var margin = 140;
  var dLeft = shark.x, dRight = viewW - shark.x, dTop = shark.y, dBottom = viewH - shark.y;
  var nx = 0, ny = 0, minD = margin;
  if (dLeft < margin) { nx += (margin - dLeft); minD = Math.min(minD, dLeft); }
  if (dRight < margin) { nx -= (margin - dRight); minD = Math.min(minD, dRight); }
  if (dTop < margin) { ny += (margin - dTop); minD = Math.min(minD, dTop); }
  if (dBottom < margin) { ny -= (margin - dBottom); minD = Math.min(minD, dBottom); }
  if (nx === 0 && ny === 0) return null;
  var inward = Math.atan2(ny, nx);
  var depth = Math.max(0, (margin - minD) / margin);
  return { delta: angleDiff(inward, shark.angle), weight: Math.min(1, depth * depth + depth * 0.6) };
}
function stepFish() {
  shark.wob += 0.14;
  var turnRate = 0.045, desiredAngle = shark.angle, targetSpeed = 1.7;
  var sumDelta = 0, sumWeight = 0, maxWeight = 0;
  var borderHit = borderAvoid();
  if (borderHit) { sumDelta += borderHit.delta * borderHit.weight; sumWeight += borderHit.weight; maxWeight = Math.max(maxWeight, borderHit.weight); }
  var avoidWeight = Math.min(1, maxWeight);
  var avoidDelta = sumWeight > 0 ? sumDelta / sumWeight : 0;
  var heroHit = heroAvoid();
  var mouthX = shark.x + Math.cos(shark.angle) * 45, mouthY = shark.y + Math.sin(shark.angle) * 45;
  if (foods.length) {
    if (!shark.target || foods.indexOf(shark.target) === -1) {
      var nearest = foods[0], best = Infinity;
      for (var k = 0; k < foods.length; k++) {
        var f = foods[k], fd = (f.x - shark.x) * (f.x - shark.x) + (f.y - shark.y) * (f.y - shark.y);
        if (fd < best) { best = fd; nearest = f; }
      }
      shark.target = nearest;
    }
    var target = shark.target;
    var td = (target.x - shark.x) * (target.x - shark.x) + (target.y - shark.y) * (target.y - shark.y);
    var chaseDelta = angleDiff(Math.atan2(target.y - shark.y, target.x - shark.x), shark.angle);
    /* blend chase toward avoid continuously so passing near an obstacle
       curves the path instead of snapping between two exclusive modes,
       which is what produced the juke/oscillation near a margin edge */
    desiredAngle = shark.angle + avoidDelta * avoidWeight + chaseDelta * (1 - avoidWeight);
    turnRate = Math.min(0.28, 0.05 + avoidWeight * 0.16 + (td < 3600 ? 0.11 : 0.02));
    targetSpeed = 3.2;
    var dmx = target.x - mouthX, dmy = target.y - mouthY;
    if (dmx * dmx + dmy * dmy < 900) { foods.splice(foods.indexOf(target), 1); spawnRipple(target.x, target.y, 0.9); shark.target = null; }
  } else if (avoidWeight > 0) {
    if (heroHit) { sumDelta += heroHit.delta * heroHit.weight; sumWeight += heroHit.weight; maxWeight = Math.max(maxWeight, heroHit.weight); }
    desiredAngle = shark.angle + sumDelta / sumWeight;
    turnRate = 0.05 + maxWeight * 0.16;
  } else if (heroHit) {
    desiredAngle = shark.angle + heroHit.delta;
    turnRate = 0.05 + heroHit.weight * 0.16;
  } else {
    shark.wander += (Math.random() - 0.5) * 0.006;
    shark.wander = Math.max(-0.03, Math.min(0.03, shark.wander));
    desiredAngle = shark.angle + shark.wander * 12;
    turnRate = 0.02;
  }
  var turn = angleDiff(desiredAngle, shark.angle);
  shark.angle += Math.max(-turnRate, Math.min(turnRate, turn));
  shark.speed += (targetSpeed - shark.speed) * 0.06;
  shark.x += Math.cos(shark.angle) * shark.speed;
  shark.y += Math.sin(shark.angle) * shark.speed;
  shark.x = Math.min(Math.max(shark.x, 55), viewW - 55);
  shark.y = Math.min(Math.max(shark.y, 55), viewH - 55);
  if (tC % 10 === 0) spawnRipple(shark.x - Math.cos(shark.angle) * 30, shark.y - Math.sin(shark.angle) * 30, 0.28);
}
function drawSharkRealistic(ctx, wobble) {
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
  ctx.moveTo(sx[N - 2], sy[N - 2] - 0.9);
  ctx.quadraticCurveTo(sx[N] - 1.0, sy[N] - 1.7, exT, eyT);
  ctx.quadraticCurveTo(sx[N], sy[N] + 1.3, sx[N - 2], sy[N - 2] + 0.9);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 0.55;
  ctx.stroke();
  var vx = px(0.88), vy = sway(0.88);
  ctx.beginPath();
  ctx.moveTo(vx + 1.0, vy);
  ctx.quadraticCurveTo(vx - 0.9, vy + 2.4, vx - 2.3, vy + 0.7);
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
    ctx.moveTo(11.8, byP + s * 2.6);
    ctx.bezierCurveTo(11.6 + flap, byP + s * 7.6, 8.2 + flap, byP + s * 9.2, 6.2, byP + s * 7.2);
    ctx.bezierCurveTo(5.3, byP + s * 5.6, 6.1, byP + s * 3.5, 7.6, byP + s * 3.1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    var flap2 = Math.sin(wobble - s * 1.57) * 0.5;
    ctx.beginPath();
    ctx.moveTo(4.7, byV + s * 2.2);
    ctx.bezierCurveTo(4.5 + flap2, byV + s * 5.0, 2.4 + flap2, byV + s * 6.0, 1.3, byV + s * 4.6);
    ctx.quadraticCurveTo(1.1, byV + s * 3.0, 2.4, byV + s * 2.1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // body silhouette: wide flat head, blunt rounded snout, long whip tail
  ctx.beginPath();
  ctx.moveTo(sx[1], sy[1] - PROF[1]);
  for (i = 2; i <= N; i++) ctx.lineTo(sx[i], sy[i] - PROF[i]);
  ctx.lineTo(sx[N], sy[N]);
  for (i = N - 1; i >= 1; i--) ctx.lineTo(sx[i], sy[i] + PROF[i]);
  ctx.quadraticCurveTo(16.6, noseY + 2.6, 16.9, noseY);
  ctx.quadraticCurveTo(16.6, noseY - 2.6, sx[1], sy[1] - PROF[1]);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 0.8;
  ctx.stroke();

  // faint spine centerline
  ctx.beginPath();
  ctx.moveTo(sx[0], sy[0]);
  for (i = 1; i <= N; i++) ctx.lineTo(sx[i], sy[i]);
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
  ctx.moveTo(d1x + 1.5, d1y);
  ctx.quadraticCurveTo(d1x - 0.5, d1y - 1.15, d1x - 2.3, d1y + lean1);
  ctx.quadraticCurveTo(d1x - 0.5, d1y + 1.15, d1x + 1.5, d1y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  var d2x = px(0.58), d2y = sway(0.58);
  var lean2 = (sway(0.66) - sway(0.50)) * 0.55;
  ctx.beginPath();
  ctx.moveTo(d2x + 1.2, d2y);
  ctx.quadraticCurveTo(d2x - 0.4, d2y - 0.95, d2x - 1.9, d2y + lean2);
  ctx.quadraticCurveTo(d2x - 0.4, d2y + 0.95, d2x + 1.2, d2y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // gill slits
  ctx.beginPath();
  for (s = -1; s <= 1; s += 2) {
    for (i = 0; i < 4; i++) {
      var gx = 11.5 - i * 0.75;
      var gy = sway((15 - gx) / 38);
      ctx.moveTo(gx, gy + s * 1.9);
      ctx.lineTo(gx - 0.5, gy + s * 3.1);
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
    ctx.moveTo(spx + r, spy);
    ctx.arc(spx, spy, r, 0, TAU);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fill();

  // the epaulette ocelli: big dark discs with a bright ring + faint outer halo
  for (s = -1; s <= 1; s += 2) {
    var oy = oBase + s * ow * 0.54;
    ctx.beginPath();
    ctx.arc(ox, oy, 1.85, 0, TAU);
    ctx.fillStyle = 'rgba(0,0,0,0.85)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 0.55;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ox, oy, 2.5, 0, TAU);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 0.35;
    ctx.stroke();
  }

  // eyes + pupils + nasal barbels
  var eyY = sway(0.055);
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath(); ctx.ellipse(12.9, eyY - 1.7, 0.55, 0.28, -0.3, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(12.9, eyY + 1.7, 0.55, 0.28, 0.3, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.85)';
  ctx.beginPath(); ctx.ellipse(13.0, eyY - 1.7, 0.26, 0.14, -0.3, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(13.0, eyY + 1.7, 0.26, 0.14, 0.3, 0, TAU); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(15.2, noseY - 1.0);
  ctx.quadraticCurveTo(16.3, noseY - 1.5, 16.9, noseY - 2.1);
  ctx.moveTo(15.2, noseY + 1.0);
  ctx.quadraticCurveTo(16.3, noseY + 1.5, 16.9, noseY + 2.1);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 0.35;
  ctx.stroke();
}
function drawShark() {
  ctxC.save();
  ctxC.translate(shark.x, shark.y);
  ctxC.rotate(shark.angle);
  ctxC.scale(3, 3);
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
function drawCrosshairs() {
  ctxC.lineWidth = 1;
  crossPts.forEach(function (p) {
    if (HERO_ZONE) {
      var edx = (p.x - HERO_ZONE.cx) / HERO_ZONE.rx, edy = (p.y - HERO_ZONE.cy) / HERO_ZONE.ry;
      if (edx * edx + edy * edy < 1) return;
    }
    var tw = 0.55 + 0.45 * Math.sin(tC * 0.045 + p.ph);
    ctxC.strokeStyle = 'rgba(255,255,255,' + (0.35 + 0.6 * tw) + ')';
    ctxC.beginPath();
    ctxC.moveTo(p.x - p.r, p.y); ctxC.lineTo(p.x + p.r, p.y);
    ctxC.moveTo(p.x, p.y - p.r); ctxC.lineTo(p.x, p.y + p.r);
    ctxC.stroke();
  });
}
function drawTideFrame() {
  tC++;
  ctxC.fillStyle = '#000'; ctxC.fillRect(0, 0, viewW, viewH);
  drawContours();
  drawCrosshairs();
  stepFoods(); drawFoods();
  stepFish(); drawShark();
  stepEggFish(); drawEggFish();
  for (var k = ripples.length - 1; k >= 0; k--) { ripples[k].t++; if (ripples[k].t > 90) ripples.splice(k, 1); }
}

var evenFrame = false;
function loop() {
  if (paused) return;
  evenFrame = !evenFrame;
  if (evenFrame) drawTideFrame();
  requestAnimationFrame(loop);
}
/* Lumi moves with the shark; her loop loads last, over a still of its first frame */
var lumiSource = document.querySelector('.lumi source');
function showLumi() { lumiSource.srcset = paused ? '/lumi-still.avif' : '/lumi-loop.avif'; }
window.addEventListener('load', showLumi);
function showPauseState() { pauseBtn.textContent = paused ? 'Let the shark swim' : 'Pause the shark'; }

window.addEventListener('resize', function () {
  /* a phone's address bar sliding away is not a new window size */
  if (window.innerWidth === viewW && Math.abs(window.innerHeight - viewH) < 120) return;
  sizeSea();
  if (paused) drawTideFrame();
});
window.addEventListener('scroll', updateHeroZone, { passive: true });
window.addEventListener('click', function (e) {
  if (e.target.closest('a, button, dialog, [popover], .panel, .player')) return;
  spawnFood(e.clientX, e.clientY); spawnRipple(e.clientX, e.clientY, 1.4);
  if (paused) drawTideFrame();
});
document.getElementById('eggFish').addEventListener('click', function () { spawnEggFish(); if (paused) drawTideFrame(); });
pauseBtn.addEventListener('click', function () { paused = !paused; showPauseState(); showLumi(); loop(); });
pauseBtn.hidden = false;
showPauseState();
sizeSea();
drawTideFrame();
loop();
})();
