/* Before/after slider (see ba.css). The visitor drags the line, or uses the arrow keys on the handle, to wipe the
   messy desktop away from the real HYCROS board. When it first comes into view it sweeps once as a hint, and plays
   no sweep with reduce motion. Without JavaScript only the real board shows. */
/* global document, window */
(function () {
  "use strict";
  var fig = document.querySelector("[data-ba]");
  if (!fig) return;
  var view = fig.querySelector(".ba-view");
  var bar = fig.querySelector(".ba-bar");
  var knob = fig.querySelector(".ba-knob");
  var cap = fig.querySelector(".ba-cap");
  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var pos = 55;
  var touched = false;

  function clamp(v) { return v < 0 ? 0 : v > 100 ? 100 : v; }
  function set(v) {
    pos = clamp(v);
    view.style.setProperty("--pos", pos.toFixed(1));
    knob.setAttribute("aria-valuenow", String(Math.round(pos)));
  }
  function fromPointer(e) {
    var r = view.getBoundingClientRect();
    set(((e.clientX - r.left) / r.width) * 100);
  }

  bar.hidden = false;
  cap.hidden = false;
  set(pos);

  var dragging = false;
  view.addEventListener("pointerdown", function (e) {
    touched = true;
    dragging = true;
    try { view.setPointerCapture(e.pointerId); } catch (err) {}
    fromPointer(e);
  });
  view.addEventListener("pointermove", function (e) {
    if (dragging) fromPointer(e);
  });
  function end() { dragging = false; }
  view.addEventListener("pointerup", end);
  view.addEventListener("pointercancel", end);

  knob.addEventListener("keydown", function (e) {
    var step = e.shiftKey ? 10 : 3;
    if (e.key === "ArrowLeft" || e.key === "ArrowDown") set(pos - step);
    else if (e.key === "ArrowRight" || e.key === "ArrowUp") set(pos + step);
    else if (e.key === "Home") set(0);
    else if (e.key === "End") set(100);
    else return;
    touched = true;
    e.preventDefault();
  });

  // one sweep from clutter to clean the first time it is seen, as a hint that it moves
  if (!calm && "IntersectionObserver" in window) {
    var io = new window.IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      var t0 = 0;
      var from = 92, to = 8;
      (function step(now) {
        if (touched) return;
        t0 = t0 || now;
        var k = Math.min(1, (now - t0) / 2600);
        var e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        // clutter fills the view, then the line sweeps left to wipe it away, and settles in the middle
        set(k < 0.8 ? from + (to - from) * e : to + (50 - to) * ((k - 0.8) / 0.2));
        if (k < 1) window.requestAnimationFrame(step);
      })(performance.now());
    }, { threshold: 0.5 });
    io.observe(view);
  }
})();
