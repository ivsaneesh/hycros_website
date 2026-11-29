/* The "No more" strip (see strip.css). When at least half of it is on screen, the retired items are struck through one
   after another, then the closing line is highlighted. Plays once. With reduce motion, or without
   IntersectionObserver, the strip keeps its plain struck-through look. */
/* global document, window */
(function () {
  "use strict";
  var strip = document.querySelector(".strip");
  if (!strip || !("IntersectionObserver" in window)) return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var items = strip.querySelectorAll("s");
  if (!items.length) return;

  strip.classList.add("live");
  Array.prototype.forEach.call(items, function (s) {
    s.style.setProperty("--tilt", (Math.random() * 3 - 1.5).toFixed(1) + "deg");
  });

  var io = new window.IntersectionObserver(
    function (es) {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      Array.prototype.forEach.call(items, function (s, i) {
        setTimeout(function () { s.classList.add("on"); }, 350 + i * 480);
      });
      setTimeout(function () { strip.classList.add("done"); }, 350 + items.length * 480 + 150);
    },
    { threshold: 0.6 }
  );
  io.observe(strip);
})();
