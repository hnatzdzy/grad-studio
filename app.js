// Progressive enhancement only: every page shows all its content and works without this file.
// On index.html it (1) reveals the "Cả lớp, một khung hình" copy and (2) lets the yearbook polaroids fall,
// bounce, pile up and be dragged. The physics is a small hand-written simulation (no library, no dependency).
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

  var GRAVITY = 0.6;       // px per frame squared
  var AIR = 0.012;         // frictionAir
  var BOUNCE = 0.35;       // restitution
  var GROUND = 0.9;        // horizontal speed kept per frame while touching a wall or the floor
  var STAGGER = 90;        // px above the stage between two cards at the start

  var seed = 7;
  function random() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }

  var stage = { w: 0, h: 0, cw: 0, ch: 0, r: 0 };
  var bodies = [];
  var visible = false, running = false, frame = 0, calm = 0, topLayer = 1, dragged = null;
  var grab = { x: 0, y: 0 };   // where the pointer wants the dragged card's centre

  function measure() {
    var box = pile.getBoundingClientRect();
    stage.w = box.width;
    stage.h = box.height;
    stage.cw = Math.max(88, Math.min(140, stage.w * 0.2));
    stage.ch = stage.cw * 1.21;
    stage.r = stage.cw * 0.5;
    pile.style.setProperty('--cw', stage.cw + 'px');
  }

  function build() {
    seed = 7;
    measure();
    bodies = photos.map(function (el, i) {
      el.style.zIndex = i + 1;
      return {
        el: el,
        x: stage.r + random() * (stage.w - 2 * stage.r),
        y: -stage.ch - i * STAGGER,
        vx: (random() - 0.5) * 2,
        vy: 0,
        a: (random() - 0.5) * 0.9,
        va: (random() - 0.5) * 0.08,
        rest: (random() - 0.5) * 0.35
      };
    });
    topLayer = photos.length + 1;
    calm = 0;
    render();
  }

  function render() {
    for (var i = 0; i < bodies.length; i++) {
      var b = bodies[i];
      b.el.style.transform = 'translate3d(' + (b.x - stage.cw / 2).toFixed(1) + 'px,' + (b.y - stage.ch / 2).toFixed(1) + 'px,0) rotate(' + b.a.toFixed(3) + 'rad)';
    }
  }

  function walls(b) {
    var r = stage.r, touching = false;
    if (b.y + r > stage.h) { b.y = stage.h - r; if (b.vy > 0) b.vy = -b.vy * BOUNCE; touching = true; }
    if (b.x - r < 0) { b.x = r; if (b.vx < 0) b.vx = -b.vx * BOUNCE; touching = true; }
    if (b.x + r > stage.w) { b.x = stage.w - r; if (b.vx > 0) b.vx = -b.vx * BOUNCE; touching = true; }
    if (touching) { b.vx *= GROUND; b.va *= 0.9; }
  }

  function collide(p, q) {
    var dx = q.x - p.x, dy = q.y - p.y, min = 2 * stage.r * 0.94;
    var dist = Math.sqrt(dx * dx + dy * dy);
    if (dist >= min || dist === 0) return;
    var nx = dx / dist, ny = dy / dist, push = (min - dist) / 2;
    var pFixed = p === dragged, qFixed = q === dragged;
    if (!pFixed) { p.x -= nx * (qFixed ? 2 * push : push); p.y -= ny * (qFixed ? 2 * push : push); }
    if (!qFixed) { q.x += nx * (pFixed ? 2 * push : push); q.y += ny * (pFixed ? 2 * push : push); }
    var rvx = q.vx - p.vx, rvy = q.vy - p.vy, vn = rvx * nx + rvy * ny;
    if (vn < 0) {
      var j = -(1 + BOUNCE) * vn / 2;
      if (!pFixed) { p.vx -= j * nx; p.vy -= j * ny; }
      if (!qFixed) { q.vx += j * nx; q.vy += j * ny; }
      var tx = -ny, ty = nx, vt = rvx * tx + rvy * ty;      // sliding between the two cards
      if (!pFixed) { p.vx += vt * 0.08 * tx; p.vy += vt * 0.08 * ty; p.va -= vt * 0.004; }
      if (!qFixed) { q.vx -= vt * 0.08 * tx; q.vy -= vt * 0.08 * ty; q.va += vt * 0.004; }
    }
  }

  function step() {
    var moving = false, i, j, b;
    for (i = 0; i < bodies.length; i++) {
      b = bodies[i];
      if (b === dragged) {   // the dragged card follows the pointer with a spring (stiffness 0.2)
        b.vx = (grab.x - b.x) * 0.2; b.vy = (grab.y - b.y) * 0.2;
        b.x = Math.max(stage.r, Math.min(stage.w - stage.r, b.x + b.vx));
        b.y = Math.max(stage.r, Math.min(stage.h - stage.r, b.y + b.vy));
        continue;
      }
      b.vy += GRAVITY;
      b.vx *= 1 - AIR; b.vy *= 1 - AIR;
      b.x += b.vx; b.y += b.vy;
      b.a += b.va; b.va *= 0.985;
    }
    for (var pass = 0; pass < 3; pass++) {
      for (i = 0; i < bodies.length; i++) {
        for (j = i + 1; j < bodies.length; j++) collide(bodies[i], bodies[j]);
      }
      for (i = 0; i < bodies.length; i++) if (bodies[i] !== dragged) walls(bodies[i]);
    }
    for (i = 0; i < bodies.length; i++) {
      b = bodies[i];
      var speed = Math.abs(b.vx) + Math.abs(b.vy);
      if (b !== dragged && speed < 1.2 && b.y > 0) b.a += (b.rest - b.a) * 0.06;   // cards settle to a gentle tilt
      if (speed > 0.25 || Math.abs(b.va) > 0.002 || b.y < 0) moving = true;
    }
    calm = moving || dragged ? 0 : calm + 1;
  }

  function loop() {
    if (!visible) { running = false; return; }
    step();
    render();
    if (calm > 60 && !dragged) { running = false; return; }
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
    dragged = null;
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

  photos.forEach(function (photo, index) {
    var offX = 0, offY = 0;
    photo.addEventListener('dragstart', function (event) { event.preventDefault(); });
    photo.addEventListener('pointerdown', function (event) {
      if (event.button !== 0 || !pile.classList.contains('physics')) return;
      var b = bodies[index], box = pile.getBoundingClientRect();
      photo.setPointerCapture(event.pointerId);
      photo.classList.add('dragging');
      photo.style.zIndex = ++topLayer;
      dragged = b;
      offX = event.clientX - box.left - b.x; offY = event.clientY - box.top - b.y;
      grab.x = b.x; grab.y = b.y;
      b.vx = 0; b.vy = 0;
      start();
    });
    photo.addEventListener('pointermove', function (event) {
      if (dragged !== bodies[index]) return;
      var box = pile.getBoundingClientRect();
      grab.x = event.clientX - box.left - offX;
      grab.y = event.clientY - box.top - offY;
    });
    function release() {
      var b = bodies[index];
      if (dragged !== b) return;
      photo.classList.remove('dragging');
      dragged = null;
      b.vx = Math.max(-30, Math.min(30, b.vx));
      b.vy = Math.max(-30, Math.min(30, b.vy));
      calm = 0;
      start();
    }
    photo.addEventListener('pointerup', release);
    photo.addEventListener('pointercancel', release);
  });
})();
