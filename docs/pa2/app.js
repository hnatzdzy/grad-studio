// Progressive enhancement only: every page shows all its content and works without this file.
// On index.html it (1) reveals the "Cả lớp, một khung hình" copy and (2) lets the yearbook polaroids fall, collide,
// turn around the Z axis and pile up, and be dragged. The physics is a small hand-written rigid-body simulation
// (box-box collision with impulses, after the well-known "Box2D-lite" method); no library, no dependency.
(function () {
  var pile = document.querySelector('.polaroids');
  if (!pile) return;
  var section = pile.closest('section');
  var copy = section.querySelector('.yearbook-copy');
  var root = document.documentElement;
  root.classList.add('js');

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(pointer: fine)').matches;
  var photos = Array.prototype.slice.call(pile.querySelectorAll('img'));
  var replay = section.querySelector('.replay');
  var hint = section.querySelector('.drag-hint');

  // Reduced motion: no animation, no physics. Everything stays visible in the static grid.
  if (reduced || !('IntersectionObserver' in window)) {
    copy.classList.add('revealed');
    return;
  }

  var GRAVITY = 0.31;      // px per frame squared (about Matter's gravity.y = 1.1)
  var AIR = 0.012;         // frictionAir
  var BOUNCE = 0.35;       // restitution
  var FRICTION = 0.6;
  var STIFFNESS = 0.2;     // mouse spring
  var STAGGER = 90;        // px above the stage between two cards at the start
  var SUBSTEPS = 2, ITERATIONS = 8, MAX_FRAMES = 720;
  var PENETRATION = 0.5, BIAS = 0.2, MAX_BIAS = 4;

  var seed = 7;
  function random() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }

  var stage = { w: 0, h: 0, cw: 0, ch: 0 };
  var bodies = [], walls = [], all = [];
  var visible = false, running = false, frame = 0, calm = 0, age = 0, topLayer = 1, dragged = null;
  var drag = { x: 0, y: 0, lx: 0, ly: 0 };   // pointer position in the stage and the grab point in the card's own frame

  function makeBody(x, y, w, h, fixed, el) {
    var mass = fixed ? 0 : 1;
    return {
      el: el || null, x: x, y: y, a: 0, c: 1, s: 0, vx: 0, vy: 0, w: 0, hw: w / 2, hh: h / 2,
      iM: fixed ? 0 : 1, iI: fixed ? 0 : 12 / (w * w + h * h) * (mass || 1)
    };
  }

  function measure() {
    var box = pile.getBoundingClientRect();
    stage.w = box.width;
    stage.h = box.height;
    stage.cw = Math.max(80, Math.min(120, stage.w * 0.18));
    stage.ch = stage.cw * 182 / 150;
    pile.style.setProperty('--cw', stage.cw + 'px');
  }

  function build() {
    seed = 7;
    measure();
    var tall = stage.h + 4000;
    walls = [
      makeBody(stage.w / 2, stage.h + 100, stage.w * 4, 200, true),          // floor
      makeBody(-100, (stage.h - 4000) / 2, 200, tall, true),                  // left wall (also holds the cards above the stage)
      makeBody(stage.w + 100, (stage.h - 4000) / 2, 200, tall, true)          // right wall
    ];
    bodies = photos.map(function (el, i) {
      var b = makeBody(0, 0, stage.cw, stage.ch, false, el);
      var spread = (i * 0.618 + random() * 0.25) % 1;
      b.x = stage.cw / 2 + spread * (stage.w - stage.cw);
      b.y = -stage.ch - i * STAGGER;
      b.a = (random() - 0.5) * 1;      // about +-0.5 rad
      b.c = Math.cos(b.a); b.s = Math.sin(b.a);
      b.vx = (random() - 0.5) * 1.2;
      el.style.zIndex = i + 1;
      return b;
    });
    all = bodies.concat(walls);
    topLayer = photos.length + 1;
    calm = 0; age = 0; dragged = null;
    render();
  }

  function render() {
    for (var i = 0; i < bodies.length; i++) {
      var b = bodies[i];
      b.el.style.transform = 'translate3d(' + (b.x - stage.cw / 2).toFixed(1) + 'px,' + (b.y - stage.ch / 2).toFixed(1) + 'px,0) rotate(' + b.a.toFixed(3) + 'rad)';
    }
  }

  // ---- box against box: separating axis test, then clip the incident edge to get up to two contact points ----
  function clip(p0, p1, nx, ny, offset) {
    var out = [], d0 = nx * p0[0] + ny * p0[1] - offset, d1 = nx * p1[0] + ny * p1[1] - offset;
    if (d0 <= 0) out.push(p0);
    if (d1 <= 0) out.push(p1);
    if (d0 * d1 < 0) {
      var t = d0 / (d0 - d1);
      out.push([p0[0] + t * (p1[0] - p0[0]), p0[1] + t * (p1[1] - p0[1])]);
    }
    return out;
  }

  function incident(hx, hy, px, py, c, s, nx, ny) {
    var lx = -(c * nx + s * ny), ly = -(-s * nx + c * ny), v0, v1;   // normal in the incident box's frame, flipped
    if (Math.abs(lx) > Math.abs(ly)) {
      if (lx > 0) { v0 = [hx, -hy]; v1 = [hx, hy]; } else { v0 = [-hx, hy]; v1 = [-hx, -hy]; }
    } else {
      if (ly > 0) { v0 = [hx, hy]; v1 = [-hx, hy]; } else { v0 = [-hx, -hy]; v1 = [hx, -hy]; }
    }
    return [[px + c * v0[0] - s * v0[1], py + s * v0[0] + c * v0[1]], [px + c * v1[0] - s * v1[1], py + s * v1[0] + c * v1[1]]];
  }

  function collide(A, B, out) {
    var dpx = B.x - A.x, dpy = B.y - A.y;
    var A1x = A.c, A1y = A.s, A2x = -A.s, A2y = A.c, B1x = B.c, B1y = B.s, B2x = -B.s, B2y = B.c;
    var dAx = dpx * A1x + dpy * A1y, dAy = dpx * A2x + dpy * A2y;
    var dBx = dpx * B1x + dpy * B1y, dBy = dpx * B2x + dpy * B2y;
    var a11 = Math.abs(A1x * B1x + A1y * B1y), a12 = Math.abs(A1x * B2x + A1y * B2y);
    var a21 = Math.abs(A2x * B1x + A2y * B1y), a22 = Math.abs(A2x * B2x + A2y * B2y);
    var faceAx = Math.abs(dAx) - A.hw - (a11 * B.hw + a12 * B.hh);
    var faceAy = Math.abs(dAy) - A.hh - (a21 * B.hw + a22 * B.hh);
    if (faceAx > 0 || faceAy > 0) return;
    var faceBx = Math.abs(dBx) - (a11 * A.hw + a21 * A.hh) - B.hw;
    var faceBy = Math.abs(dBy) - (a12 * A.hw + a22 * A.hh) - B.hh;
    if (faceBx > 0 || faceBy > 0) return;

    var axis = 0, sep = faceAx, nx = dAx > 0 ? A1x : -A1x, ny = dAx > 0 ? A1y : -A1y;
    if (faceAy > 0.95 * sep + 0.01 * A.hh) { axis = 1; sep = faceAy; nx = dAy > 0 ? A2x : -A2x; ny = dAy > 0 ? A2y : -A2y; }
    if (faceBx > 0.95 * sep + 0.01 * B.hw) { axis = 2; sep = faceBx; nx = dBx > 0 ? B1x : -B1x; ny = dBx > 0 ? B1y : -B1y; }
    if (faceBy > 0.95 * sep + 0.01 * B.hh) { axis = 3; sep = faceBy; nx = dBy > 0 ? B2x : -B2x; ny = dBy > 0 ? B2y : -B2y; }

    var fx, fy, front, sx, sy, negSide, posSide, side, edge;
    if (axis === 0) {
      fx = nx; fy = ny; front = A.x * fx + A.y * fy + A.hw; sx = A2x; sy = A2y;
      side = A.x * sx + A.y * sy; negSide = -side + A.hh; posSide = side + A.hh;
      edge = incident(B.hw, B.hh, B.x, B.y, B.c, B.s, fx, fy);
    } else if (axis === 1) {
      fx = nx; fy = ny; front = A.x * fx + A.y * fy + A.hh; sx = A1x; sy = A1y;
      side = A.x * sx + A.y * sy; negSide = -side + A.hw; posSide = side + A.hw;
      edge = incident(B.hw, B.hh, B.x, B.y, B.c, B.s, fx, fy);
    } else if (axis === 2) {
      fx = -nx; fy = -ny; front = B.x * fx + B.y * fy + B.hw; sx = B2x; sy = B2y;
      side = B.x * sx + B.y * sy; negSide = -side + B.hh; posSide = side + B.hh;
      edge = incident(A.hw, A.hh, A.x, A.y, A.c, A.s, fx, fy);
    } else {
      fx = -nx; fy = -ny; front = B.x * fx + B.y * fy + B.hh; sx = B1x; sy = B1y;
      side = B.x * sx + B.y * sy; negSide = -side + B.hw; posSide = side + B.hw;
      edge = incident(A.hw, A.hh, A.x, A.y, A.c, A.s, fx, fy);
    }
    var c1 = clip(edge[0], edge[1], -sx, -sy, negSide);
    if (c1.length < 2) return;
    var c2 = clip(c1[0], c1[1], sx, sy, posSide);
    if (c2.length < 2) return;
    for (var i = 0; i < 2; i++) {
      var separation = fx * c2[i][0] + fy * c2[i][1] - front;
      if (separation <= 0) {
        out.push({ A: A, B: B, nx: nx, ny: ny, sep: separation, px: c2[i][0] - separation * fx, py: c2[i][1] - separation * fy });
      }
    }
  }

  // ---- impulses ----
  function prepare(k, invDt) {
    var A = k.A, B = k.B, nx = k.nx, ny = k.ny;
    k.r1x = k.px - A.x; k.r1y = k.py - A.y; k.r2x = k.px - B.x; k.r2y = k.py - B.y;
    var rn1 = k.r1x * nx + k.r1y * ny, rn2 = k.r2x * nx + k.r2y * ny;
    k.mN = 1 / (A.iM + B.iM + A.iI * (k.r1x * k.r1x + k.r1y * k.r1y - rn1 * rn1) + B.iI * (k.r2x * k.r2x + k.r2y * k.r2y - rn2 * rn2));
    var tx = ny, ty = -nx, rt1 = k.r1x * tx + k.r1y * ty, rt2 = k.r2x * tx + k.r2y * ty;
    k.mT = 1 / (A.iM + B.iM + A.iI * (k.r1x * k.r1x + k.r1y * k.r1y - rt1 * rt1) + B.iI * (k.r2x * k.r2x + k.r2y * k.r2y - rt2 * rt2));
    var dvx = B.vx - B.w * k.r2y - A.vx + A.w * k.r1y, dvy = B.vy + B.w * k.r2x - A.vy - A.w * k.r1x;
    var vn = dvx * nx + dvy * ny;
    k.bias = Math.min(MAX_BIAS, -BIAS * invDt * Math.min(0, k.sep + PENETRATION));
    if (vn < -1.5) k.bias = Math.max(k.bias, -BOUNCE * vn);
    k.Pn = 0; k.Pt = 0;
  }

  function apply(k) {
    var A = k.A, B = k.B, nx = k.nx, ny = k.ny, tx = ny, ty = -nx;
    var dvx = B.vx - B.w * k.r2y - A.vx + A.w * k.r1y, dvy = B.vy + B.w * k.r2x - A.vy - A.w * k.r1x;
    var dPn = k.mN * (-(dvx * nx + dvy * ny) + k.bias), newPn = Math.max(k.Pn + dPn, 0);
    dPn = newPn - k.Pn; k.Pn = newPn;
    var Px = dPn * nx, Py = dPn * ny;
    A.vx -= A.iM * Px; A.vy -= A.iM * Py; A.w -= A.iI * (k.r1x * Py - k.r1y * Px);
    B.vx += B.iM * Px; B.vy += B.iM * Py; B.w += B.iI * (k.r2x * Py - k.r2y * Px);

    dvx = B.vx - B.w * k.r2y - A.vx + A.w * k.r1y; dvy = B.vy + B.w * k.r2x - A.vy - A.w * k.r1x;
    var dPt = k.mT * -(dvx * tx + dvy * ty), maxPt = FRICTION * k.Pn, newPt = Math.max(-maxPt, Math.min(maxPt, k.Pt + dPt));
    dPt = newPt - k.Pt; k.Pt = newPt;
    Px = dPt * tx; Py = dPt * ty;
    A.vx -= A.iM * Px; A.vy -= A.iM * Py; A.w -= A.iI * (k.r1x * Py - k.r1y * Px);
    B.vx += B.iM * Px; B.vy += B.iM * Py; B.w += B.iI * (k.r2x * Py - k.r2y * Px);
  }

  // The mouse holds the dragged card by the point that was grabbed, pulling it with a soft spring (stiffness 0.2),
  // so the card swings and turns around that point.
  function pull(b) {
    var rx = b.c * drag.lx - b.s * drag.ly, ry = b.s * drag.lx + b.c * drag.ly;
    var wantX = (drag.x - (b.x + rx)) * STIFFNESS, wantY = (drag.y - (b.y + ry)) * STIFFNESS;
    var j = (wantX - (b.vx - b.w * ry)) / (b.iM + b.iI * ry * ry);
    b.vx += b.iM * j; b.w += b.iI * (-ry) * j;
    j = (wantY - (b.vy + b.w * rx)) / (b.iM + b.iI * rx * rx);
    b.vy += b.iM * j; b.w += b.iI * rx * j;
  }

  function substep(dt) {
    var i, j, b, list = [];
    for (i = 0; i < bodies.length; i++) {
      b = bodies[i];
      b.vy += GRAVITY * dt;
      b.vx *= Math.pow(1 - AIR, dt); b.vy *= Math.pow(1 - AIR, dt); b.w *= Math.pow(1 - AIR * 3, dt);
    }
    for (i = 0; i < all.length; i++) {
      for (j = i + 1; j < all.length; j++) {
        if (!all[i].iM && !all[j].iM) continue;
        collide(all[i], all[j], list);
      }
    }
    for (i = 0; i < list.length; i++) prepare(list[i], 1 / dt);
    for (var it = 0; it < ITERATIONS; it++) {
      for (i = 0; i < list.length; i++) apply(list[i]);
      if (dragged) pull(dragged);
    }
    for (i = 0; i < bodies.length; i++) {
      b = bodies[i];
      b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt;
      b.c = Math.cos(b.a); b.s = Math.sin(b.a);
    }
  }

  function step() {
    for (var n = 0; n < SUBSTEPS; n++) substep(1 / SUBSTEPS);
    var moving = false;
    for (var i = 0; i < bodies.length; i++) {
      var b = bodies[i];
      if (Math.abs(b.vx) + Math.abs(b.vy) > 0.2 || Math.abs(b.w) > 0.004 || b.y < 0) moving = true;
    }
    calm = moving || dragged ? 0 : calm + 1;
    age++;
  }

  function loop() {
    if (!visible) { running = false; return; }
    step();
    render();
    if ((calm > 45 || age > MAX_FRAMES) && !dragged) { running = false; return; }
    frame = requestAnimationFrame(loop);
  }

  function start() {
    if (running || !visible) return;
    running = true;
    frame = requestAnimationFrame(loop);
  }

  function drop() {
    cancelAnimationFrame(frame);
    running = false;
    pile.classList.add('physics');
    build();
    start();
  }

  var dropped = false;
  new IntersectionObserver(function (entries) {
    visible = entries[0].isIntersecting;
    if (visible && !dropped) {
      dropped = true;
      copy.classList.add('revealed');
      drop();
    } else if (visible) {
      age = 0;
      start();
    }
  }, { threshold: 0.3 }).observe(section);

  if (replay) {
    replay.hidden = false;
    replay.addEventListener('click', function () { drop(); });
  }

  var timer;
  window.addEventListener('resize', function () {
    clearTimeout(timer);
    timer = setTimeout(function () { if (dropped) drop(); }, 300);
  });

  if (!finePointer) return;
  if (hint) hint.hidden = false;
  pile.classList.add('draggable');

  function place(event) {
    var box = pile.getBoundingClientRect();
    // keep the pointer's target inside the stage so a card is never pulled through a wall
    drag.x = Math.max(stage.cw / 2, Math.min(stage.w - stage.cw / 2, event.clientX - box.left));
    drag.y = Math.max(stage.ch / 2, Math.min(stage.h - stage.ch / 2, event.clientY - box.top));
  }

  photos.forEach(function (photo, index) {
    photo.addEventListener('dragstart', function (event) { event.preventDefault(); });
    photo.addEventListener('pointerdown', function (event) {
      if (event.button !== 0 || !pile.classList.contains('physics')) return;
      var b = bodies[index];
      photo.setPointerCapture(event.pointerId);
      photo.classList.add('dragging');
      photo.style.zIndex = ++topLayer;
      place(event);
      var dx = drag.x - b.x, dy = drag.y - b.y;
      drag.lx = b.c * dx + b.s * dy; drag.ly = -b.s * dx + b.c * dy;   // grab point in the card's own frame
      dragged = b;
      age = 0;
      start();
    });
    photo.addEventListener('pointermove', function (event) {
      if (dragged === bodies[index]) place(event);
    });
    function release() {
      if (dragged !== bodies[index]) return;
      photo.classList.remove('dragging');
      dragged = null;
      calm = 0; age = 0;
      start();
    }
    photo.addEventListener('pointerup', release);
    photo.addEventListener('pointercancel', release);
  });
})();
