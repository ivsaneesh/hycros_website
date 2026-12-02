/* Home page hero: "chaos to order" (see chaos.css).
   Status-chasing messages swarm around the blurred product screen on the right. They sit at different depths and drift
   with the mouse; the mouse also pushes them away and a click sends one more "any update?". After a moment, or as soon
   as the visitor scrolls on, the messages are pulled into the screen along curved paths, the counter drops to zero, the
   real screen comes into focus, the HYCROS logo frame (an open bracket with two amber dots) draws itself around it,
   and the screen tells its story in three real product states: an employee's task list with only the Start button
   lit and one click (chip 1), the timer running so the timesheet fills itself (chip 2), then management's Team assigned
   tasks, every report live and ready (chip 3).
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
  var barEm = frame.querySelector(".bar em");
  var host = barEm ? barEm.textContent.split(" / ")[0] : "";
  var stepTimers = [];
  var ringSvg = side.querySelector(".chaos-ring");
  var ringPath = ringSvg.firstElementChild;

  // [text, kind, sender initials, avatar hue]: chat and dark bubbles carry a sender, like a real team chat
  var MESSAGES = [
    ["any update on the organisation deck??", "chat", "SM", 160], ["pls send your timesheets 🙏🙏", "dark", "HS", 180],
    ["ask Priya re: invoice!!", "sticky"], ["RE: RE: FW: website status??", "mail"], ["resourcing_FINAL_v7.xlsx", "sheet"],
    ["did Bluefin ever reply?", "chat", "JT", 300], ["is this done or not??", "dark", "VB", 260],
    ["can someone check this pls", "chat", "AK", 200], ["@channel who is testing?", "badge"], ["who's off Friday???", "sticky"],
    ["Following up on my last email…", "mail"], ["Hours_March (DO NOT EDIT).xlsx", "sheet"], ["quick call?", "chat", "LD", 120],
    ["47 unread", "badge"], ["status?", "dark", "KP", 230], ["who owns this?", "chat", "PN", 20], ["eta?", "dark", "AR", 90],
    ["Reminder: timesheets overdue", "mail"], ["deadline??", "sticky"], ["just checking in :)", "chat", "MR", 340],
    ["+1", "dark", "EO", 40], ["sorry, which version?", "chat", "RK", 30], ["leads_FINAL_final.xlsx", "sheet"],
    ["bump 👆", "dark", "SM", 160]
  ];
  var PINGS = ["any update?", "status?", "eta?", "ping 👋", "is this done?", "quick q", "following up", "bump"];
  var WAIT = 500; // ms of chaos before it sorts itself out
  var SORT = 650; // ms the sorting takes
  var DEPTHS = [0.72, 1, 1, 1.18]; // far, middle, middle, near

  var frags = [];
  var W = 0, H = 0, fx = 0, fy = 0, fw = 0, fh = 0;
  var mouse = { x: -9999, y: -9999 };
  var par = { x: 0, y: 0 }; // smoothed mouse position across the screen, -0.5 to 0.5, for the parallax
  var pings = 1284;
  var startAt = 0, sortAt = 0, done = false, live = false, visible = true, last = 0;
  var ringLen = 0;

  function rand(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function easeIn(t) { return t * t * t; }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  function make(text, kind, who, hue) {
    var el = document.createElement("div");
    el.className = "frag k-" + kind;
    if (who) {
      el.classList.add("has-av");
      var av = document.createElement("span");
      av.className = "fav";
      av.textContent = who;
      av.style.setProperty("--h", hue);
      var tx = document.createElement("span");
      tx.textContent = text;
      el.appendChild(av);
      el.appendChild(tx);
    } else {
      el.textContent = text;
    }
    var z = DEPTHS[Math.floor(Math.random() * DEPTHS.length)];
    if (z < 0.8) el.classList.add("far");
    el.style.zIndex = String(Math.round(z * 10));
    field.appendChild(el);
    return {
      el: el, w: 0, h: 0, z: z, far: z < 0.8, swirl: Math.random() < 0.5 ? -1 : 1,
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

  // The logo frame: the open bracket from the HYCROS mark, drawn in pixels around the screen. It is sized to the ring
  // element (the screen plus a margin), and drawn by revealing the line as the sort progresses.
  function buildRing(w, h) {
    if (!w || !h) return;
    var c = Math.min(34, w * 0.12);
    ringSvg.setAttribute("viewBox", "0 0 " + w + " " + h);
    ringPath.setAttribute("d", "M" + w + " 2H" + c + "L2 " + c + "V" + (h - c) + "L" + c + " " + (h - 2) + "H" + w);
    ringLen = ringPath.getTotalLength();
    ringPath.style.strokeDasharray = String(ringLen);
    ringPath.style.strokeDashoffset = String(done ? 0 : ringLen * (1 - (parseFloat(sec.style.getPropertyValue("--p")) || 0)));
  }

  function measure() {
    W = side.clientWidth;
    H = side.clientHeight;
    fx = frame.offsetLeft;
    fy = frame.offsetTop;
    fw = frame.offsetWidth;
    fh = frame.offsetHeight;
    // all the reads first, then the writes, so the browser lays the page out once
    var rw = ringSvg.clientWidth, rh = ringSvg.clientHeight;
    frags.forEach(function (f) {
      f.w = f.el.offsetWidth;
      f.h = f.el.offsetHeight;
    });
    buildRing(rw, rh);
    frags.forEach(function (f) {
      if (!f.temp) place(f);
    });
  }

  function build() {
    var n = W < 560 ? 14 : MESSAGES.length;
    MESSAGES.slice(0, n).forEach(function (m) { frags.push(make(m[0], m[1], m[2], m[3])); });
  }

  // the screen's three steps (data-step: 0 and a = My Tasks, b = timer running, c = Team assigned tasks)
  function setStep(step) {
    side.setAttribute("data-step", step);
    if (barEm) barEm.textContent = host + " / " + (step === "c" ? "member-tasks" : "my-tasks");
  }
  function later(fn, ms) { stepTimers.push(setTimeout(fn, ms)); }
  function resetSteps() {
    stepTimers.forEach(clearTimeout);
    stepTimers = [];
    side.classList.remove("s1", "s2", "s3", "cur-show", "cur-go", "cur-press");
    setStep("0");
  }
  function playSteps() {
    resetSteps();
    setStep("a");
    later(function () { side.classList.add("s1", "cur-show"); }, 150);
    later(function () { side.classList.add("cur-go"); }, 280);
    later(function () { side.classList.add("cur-press"); }, 900);
    later(function () {
      side.classList.remove("cur-press", "cur-show");
      setStep("b");
      side.classList.add("s2");
    }, 1100);
    later(function () {
      setStep("c");
      side.classList.add("s3");
    }, 2300);
  }
  function showAllSteps() {
    resetSteps();
    side.classList.add("s1", "s2", "s3");
    setStep("c");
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
      showAllSteps();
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
    // the logo frame draws itself as the screen comes into focus, and the amber dots land at its ends
    if (ringLen) ringPath.style.strokeDashoffset = (ringLen * (1 - p)).toFixed(1);
    sec.style.setProperty("--dotS", clamp((p - 0.9) / 0.1, 0, 1).toFixed(2));

    if (!sortAt && Math.random() < dt / 380) pings += 1 + Math.floor(Math.random() * 3);
    var shown = Math.round(pings * (1 - ease(clamp(s / 0.7, 0, 1))));
    meter.textContent = shown.toLocaleString("en");
    var zero = shown === 0;
    if (tag.classList.contains("zero") !== zero) {
      tag.classList.toggle("zero", zero);
      meterLbl.textContent = zero ? "status pings needed" : "status pings this week";
    }

    // parallax: near messages drift further than far ones as the mouse crosses the screen
    var pxT = mouse.x > -9000 && W ? mouse.x / W - 0.5 : 0;
    var pyT = mouse.y > -9000 && H ? mouse.y / H - 0.5 : 0;
    par.x += (pxT - par.x) * 0.07;
    par.y += (pyT - par.y) * 0.07;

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
      var x = ax + f.ox - par.x * 30 * f.z, y = ay + f.oy - par.y * 22 * f.z;
      var rot = f.rot + Math.sin(t * 0.7 + f.ph) * 4 + f.vx * 0.6;
      var sc = f.z, op = f.far ? 0.8 : 1;

      if (f.temp) {
        var age = (now - f.born) / 2400;
        if (age >= 1 || sortAt) { f.el.remove(); frags.splice(i--, 1); continue; }
        op = 1 - age * age;
        sc = 0.6 + Math.min(1, age * 6) * 0.4;
      } else if (sortAt) {
        // each message is pulled into the screen at its own moment, along a curve so they swirl in
        var lin = clamp((s - f.delay * 0.4) / 0.45, 0, 1);
        var k = easeIn(lin);
        var ddx = f.tx - x, ddy = f.ty - y;
        var len = Math.sqrt(ddx * ddx + ddy * ddy) || 1;
        var arc = Math.sin(lin * Math.PI) * len * 0.22 * f.swirl;
        x += ddx * k - (ddy / len) * arc;
        y += ddy * k + (ddx / len) * arc;
        rot *= 1 - k;
        sc = f.z * (1 - k * 0.85);
        op *= 1 - clamp((k - 0.6) / 0.4, 0, 1);
      }
      f.el.style.opacity = op.toFixed(3);
      f.el.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0) rotate(" + rot.toFixed(2) + "deg) scale(" + sc.toFixed(3) + ")";
    }

    if (s >= 1 && !done) {
      done = true;
      sec.classList.add("done");
      if (ringLen) ringPath.style.strokeDashoffset = "0";
      sec.style.setProperty("--dotS", "1");
      playSteps();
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
    f.w = f.el.offsetWidth;
    f.h = f.el.offsetHeight;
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
  resetSteps();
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
    resetSteps();
    sec.style.setProperty("--dotS", "0");
    sec.style.setProperty("--p", "0");
    if (ringLen) ringPath.style.strokeDashoffset = String(ringLen);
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
