/* Home page hero: "chaos to order" (see chaos.css).
   Status-chasing messages swarm around the blurred product screen on the right. The mouse pushes them away and a click
   sends one more "any update?". After a few seconds, or as soon as the visitor scrolls on, the messages are pulled
   into the screen, the counter drops to zero and the real screen comes into focus and plays its story.
   "Replay the chaos" starts it again. Off when reduce motion is on. */
/* global document, window */
(function () {
  "use strict";
  var sec = document.querySelector("[data-chaos]");
  if (!sec || !window.requestAnimationFrame) return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var side = sec.querySelector(".chaos-side");
  var field = sec.querySelector(".chaos-field");
  var frame = side.querySelector(".frame");
  var tag = sec.querySelector(".chaos-tag");
  var meter = tag.querySelector("b");
  var meterLbl = tag.querySelector(".lbl");
  var again = sec.querySelector(".chaos-replay");
  var fig = side.querySelector("figure.shot");

  var MESSAGES = [
    ["any update on the Acme deck??", "chat"], ["pls send your timesheets 🙏🙏", "dark"], ["ask Priya re: invoice!!", "sticky"],
    ["RE: RE: FW: website status??", "mail"], ["resourcing_FINAL_v7.xlsx", "sheet"], ["did Bluefin ever reply?", "chat"],
    ["is this done or not??", "dark"], ["can someone check this pls", "chat"], ["@channel who is testing?", "badge"],
    ["who's off Friday???", "sticky"], ["Following up on my last email…", "mail"], ["Hours_March (DO NOT EDIT).xlsx", "sheet"],
    ["quick call?", "chat"], ["47 unread", "badge"], ["status?", "dark"], ["who owns this?", "chat"], ["eta?", "dark"],
    ["Reminder: timesheets overdue", "mail"], ["deadline??", "sticky"], ["just checking in :)", "chat"], ["+1", "dark"],
    ["sorry, which version?", "chat"], ["leads_FINAL_final.xlsx", "sheet"], ["bump 👆", "dark"]
  ];
  var PINGS = ["any update?", "status?", "eta?", "ping 👋", "is this done?", "quick q", "following up", "bump"];
  var WAIT = 900; // ms of chaos before it sorts itself out
  var SORT = 1000; // ms the sorting takes

  var frags = [];
  var W = 0, H = 0, fx = 0, fy = 0, fw = 0, fh = 0;
  var mouse = { x: -9999, y: -9999 };
  var pings = 1284;
  var startAt = 0, sortAt = 0, done = false, live = false, visible = true, last = 0;

  function rand(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function easeIn(t) { return t * t * t; }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  function make(text, kind) {
    var el = document.createElement("div");
    el.className = "frag k-" + kind;
    el.textContent = text;
    field.appendChild(el);
    return {
      el: el, w: el.offsetWidth, h: el.offsetHeight,
      bx: 0, by: 0, ox: 0, oy: 0, vx: 0, vy: 0, tx: 0, ty: 0,
      sp: rand(0.2, 0.5), ph: rand(0, 6.28), amp: rand(10, 30), rot: rand(-14, 14), delay: Math.random()
    };
  }

  function place(f) {
    // anywhere around and over the screen, a little outside it too
    f.bx = rand(-0.12, 1.02) * W - f.w * 0.3;
    f.by = rand(-0.1, 1.05) * H - f.h * 0.5;
    // where it disappears into: a point inside the screen
    f.tx = fx + rand(0.2, 0.8) * fw - f.w / 2;
    f.ty = fy + rand(0.25, 0.8) * fh - f.h / 2;
  }

  function measure() {
    W = side.clientWidth;
    H = side.clientHeight;
    fx = frame.offsetLeft;
    fy = frame.offsetTop;
    fw = frame.offsetWidth;
    fh = frame.offsetHeight;
    frags.forEach(function (f) {
      f.w = f.el.offsetWidth;
      f.h = f.el.offsetHeight;
      if (!f.temp) place(f);
    });
  }

  function build() {
    var n = W < 560 ? 14 : MESSAGES.length;
    MESSAGES.slice(0, n).forEach(function (m) { frags.push(make(m[0], m[1])); });
  }

  function sort() {
    if (sortAt || done) return;
    sortAt = performance.now();
    if (!live) {
      // the hero is off screen (for example the page opened already scrolled down): nothing is animating, so go
      // straight to the finished state instead of waiting for the visitor to scroll back up
      sec.style.setProperty("--p", "1");
      sec.style.setProperty("--glow", "0");
      sec.style.setProperty("--tag", "0");
      sec.classList.add("done");
      field.textContent = "";
      frags = [];
      done = true;
    }
  }

  function frame_(now) {
    if (!live) return;
    var dt = Math.min(50, now - (last || now));
    last = now;
    if (!startAt) startAt = now;
    if (!sortAt && now - startAt > WAIT) sortAt = now;
    var s = sortAt ? clamp((now - sortAt) / SORT, 0, 1) : 0; // 0 chaos .. 1 sorted
    var t = now / 1000;

    var p = ease(clamp((s - 0.35) / 0.65, 0, 1));
    sec.style.setProperty("--p", p.toFixed(3));
    sec.style.setProperty("--glow", (Math.sin(p * Math.PI) * 1).toFixed(3));
    sec.style.setProperty("--tag", (1 - clamp((s - 0.75) / 0.25, 0, 1)).toFixed(3));

    if (!sortAt && Math.random() < dt / 380) pings += 1 + Math.floor(Math.random() * 3);
    var shown = Math.round(pings * (1 - ease(clamp(s / 0.7, 0, 1))));
    meter.textContent = shown.toLocaleString("en");
    var zero = shown === 0;
    if (tag.classList.contains("zero") !== zero) {
      tag.classList.toggle("zero", zero);
      meterLbl.textContent = zero ? "status pings needed" : "status pings this week";
    }

    for (var i = 0; i < frags.length; i++) {
      var f = frags[i];
      var ax = f.bx + Math.sin(t * f.sp + f.ph) * f.amp;
      var ay = f.by + Math.cos(t * f.sp * 0.8 + f.ph) * f.amp * 0.7;
      var dx = ax + f.ox + f.w / 2 - mouse.x, dy = ay + f.oy + f.h / 2 - mouse.y;
      var d = Math.sqrt(dx * dx + dy * dy) || 1;
      if (d < 150 && !sortAt) {
        var push = (1 - d / 150) * 2.4;
        f.vx += (dx / d) * push;
        f.vy += (dy / d) * push;
      }
      f.vx = (f.vx - f.ox * 0.018) * 0.9;
      f.vy = (f.vy - f.oy * 0.018) * 0.9;
      f.ox += f.vx;
      f.oy += f.vy;
      var x = ax + f.ox, y = ay + f.oy;
      var rot = f.rot + Math.sin(t * 0.7 + f.ph) * 4 + f.vx * 0.6;
      var sc = 1, op = 1;

      if (f.temp) {
        var age = (now - f.born) / 2400;
        if (age >= 1 || sortAt) { f.el.remove(); frags.splice(i--, 1); continue; }
        op = 1 - age * age;
        sc = 0.6 + Math.min(1, age * 6) * 0.4;
      } else if (sortAt) {
        // each message is pulled into the screen at its own moment
        var k = easeIn(clamp((s - f.delay * 0.4) / 0.45, 0, 1));
        x += (f.tx - x) * k;
        y += (f.ty - y) * k;
        rot *= 1 - k;
        sc = 1 - k * 0.85;
        op = 1 - clamp((k - 0.6) / 0.4, 0, 1);
      }
      f.el.style.opacity = op.toFixed(3);
      f.el.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0) rotate(" + rot.toFixed(2) + "deg) scale(" + sc.toFixed(3) + ")";
    }

    if (s >= 1 && !done) {
      done = true;
      sec.classList.add("done");
      // the screen's own story starts from the top now that it can be seen
      if (fig && fig.screenPlayer) fig.screenPlayer.restart();
    }
    if (done) { live = false; return; } // nothing left to move
    window.requestAnimationFrame(frame_);
  }

  function run() {
    if (live || !visible || done) return;
    live = true;
    last = 0;
    window.requestAnimationFrame(frame_);
  }

  function ping(x, y) {
    var f = make(PINGS[Math.floor(Math.random() * PINGS.length)], Math.random() < 0.5 ? "chat" : "dark");
    f.temp = true;
    f.born = performance.now();
    f.bx = x - f.w / 2;
    f.by = y - f.h / 2;
    f.amp = 0;
    var ang = rand(0, 6.28);
    f.vx = Math.cos(ang) * 8;
    f.vy = Math.sin(ang) * 8 - 3;
    frags.push(f);
    pings += 1;
  }

  sec.classList.add("is-live");
  sec.style.setProperty("--p", "0");
  W = side.clientWidth;
  build();
  measure();

  side.addEventListener("pointermove", function (e) {
    var r = side.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
  });
  side.addEventListener("pointerleave", function () { mouse.x = mouse.y = -9999; });
  side.addEventListener("click", function (e) {
    if (sortAt || done || e.target.closest("a, button")) return;
    var r = side.getBoundingClientRect();
    for (var k = 0; k < 3; k++) ping(e.clientX - r.left, e.clientY - r.top);
    startAt = performance.now(); // someone playing with it gets more time before it sorts itself out
  });
  again.addEventListener("click", function () {
    done = false;
    sortAt = 0;
    startAt = 0;
    pings = 1284;
    sec.classList.remove("done");
    if (!frags.length) {
      build();
      measure();
    }
    frags.forEach(function (f) { f.ox = f.oy = f.vx = f.vy = 0; f.delay = Math.random(); place(f); });
    run();
  });
  // once the visitor scrolls on, finish the sorting so the hero is in order when they come back
  window.addEventListener("scroll", function () {
    if (!sortAt && side.getBoundingClientRect().bottom < 60) sort();
  }, { passive: true });
  var rt;
  window.addEventListener("resize", function () {
    clearTimeout(rt);
    rt = setTimeout(measure, 150);
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);

  if ("IntersectionObserver" in window) {
    new window.IntersectionObserver(function (es) {
      visible = es[0].isIntersecting;
      // the wait starts when the messages can actually be seen (on phones they are below the copy)
      if (visible && !sortAt) startAt = 0;
      if (visible) run();
      else live = false;
    }, { threshold: 0.35 }).observe(side);
  } else {
    run();
  }
})();
