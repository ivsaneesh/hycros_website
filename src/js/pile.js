/* Cost calculator's pile of chasing messages (see pile.css). People times weekly hours sets how many messages pile up
   at the bottom of the panel, up to what fits; "Sort it out" sweeps them into one tidy HYCROS card. Changing a figure
   brings the pile back. Off when the calculator is not shown (no JavaScript). */
/* global document, window */
(function () {
  "use strict";
  var calc = document.querySelector("[data-pile]");
  if (!calc) return;
  var out = calc.querySelector(".calc-out");
  var pile = calc.querySelector(".pile");
  var card = calc.querySelector(".pile-card");
  var sortBtn = calc.querySelector(".pile-sort");
  var label = calc.querySelector(".pile-label");
  var count = calc.querySelector(".pile-count");
  var people = document.getElementById("c-people");
  var hours = document.getElementById("c-hours");

  var TEXT = [
    ["any update?", ""], ["status?", "d"], ["pls send timesheet 🙏", ""], ["who owns this?", "d"], ["deadline??", "y"],
    ["47 unread", "r"], ["is this done?", ""], ["quick call?", "d"], ["eta?", ""], ["following up…", "d"],
    ["which version?", ""], ["@channel", "r"], ["bump 👆", "d"], ["ask Priya!!", "y"], ["did they reply?", ""],
    ["can we sync?", "d"], ["who's off Fri?", "y"], ["+1", ""], ["any news?", "d"], ["checking in :)", ""]
  ];
  var LABEL = label.textContent;
  var bubbles = [];
  var sorted = false;
  var W = 0, H = 0;

  function num(input) {
    var v = parseFloat(input.value);
    return isFinite(v) && v > 0 ? v : 0;
  }
  // roughly one chasing message a week for every person-hour lost
  function messagesPerWeek() { return Math.round(num(people) * num(hours) * 1.5); }

  function slots() {
    // rows of bubbles from the bottom of the pile area; how many fit is the cap
    var perRow = Math.max(3, Math.floor(W / 95));
    var rows = Math.max(3, Math.floor(H / 26));
    return { perRow: perRow, max: perRow * rows };
  }
  function place(b, i, s) {
    var row = Math.floor(i / s.perRow);
    var col = i % s.perRow;
    var cw = W / s.perRow;
    b.x = Math.max(0, Math.min(W - b.w, col * cw + (cw - b.w) / 2 + (Math.random() - 0.5) * cw * 0.6));
    b.y = -(row * 24 + Math.random() * 6) - 6;
    b.r = (Math.random() - 0.5) * 18;
  }
  function paint(b) {
    b.el.style.transform = "translate(" + b.x.toFixed(1) + "px," + b.y.toFixed(1) + "px) rotate(" + b.r.toFixed(1) + "deg)";
  }

  function build() {
    W = pile.clientWidth;
    H = pile.clientHeight;
    var s = slots();
    var want = messagesPerWeek();
    var n = Math.min(want, s.max);
    count.hidden = want === 0;
    count.textContent = want.toLocaleString() + " status messages a week" + (want > n ? ". Only some of them fit here" : "");
    // add the missing ones, falling in from above, one after another
    for (var i = bubbles.length; i < n; i++) {
      var t = TEXT[i % TEXT.length];
      var el = document.createElement("span");
      el.className = "pb" + (t[1] ? " " + t[1] : "");
      el.textContent = t[0];
      pile.appendChild(el);
      var b = { el: el, w: el.offsetWidth };
      place(b, i, s);
      el.style.transition = "none";
      el.style.transform = "translate(" + b.x + "px," + -(H + 60) + "px) rotate(" + b.r + "deg)";
      el.getBoundingClientRect(); // start the fall from above
      el.style.transition = "";
      el.style.transitionDelay = Math.min(1200, (i - bubbles.length) * 35) + "ms";
      paint(b);
      bubbles.push(b);
    }
    // remove the extra ones from the top of the pile
    while (bubbles.length > n) {
      var gone = bubbles.pop();
      gone.el.remove();
    }
    sortBtn.hidden = n === 0;
  }

  function unsort() {
    if (!sorted) return;
    sorted = false;
    calc.classList.remove("sorted");
    card.hidden = true;
    label.textContent = LABEL;
    pile.textContent = "";
    bubbles = [];
  }

  function sortOut() {
    if (sorted || !bubbles.length) return;
    sorted = true;
    sortBtn.hidden = true;
    card.hidden = false;
    var cr = card.getBoundingClientRect();
    var pr = pile.getBoundingClientRect();
    var tx = cr.left - pr.left + cr.width / 2;
    var ty = cr.top - pr.bottom + cr.height / 2;
    bubbles.forEach(function (b, i) {
      b.el.classList.add("sweep");
      b.el.style.transitionDelay = Math.min(600, i * 12) + "ms";
      b.el.style.transform = "translate(" + (tx - b.w / 2) + "px," + ty + "px) rotate(0deg) scale(0.2)";
      b.el.style.opacity = "0";
    });
    setTimeout(function () {
      calc.classList.add("sorted");
      label.textContent = "Time won back each month";
      count.textContent = "0 status messages a week";
    }, Math.min(600, bubbles.length * 12) + 450);
    if (window.plausible) window.plausible("Calculator sorted");
  }

  function refresh() {
    unsort();
    build();
  }

  // the calculator is shown by site.js; wait until it is laid out
  function start() {
    if (calc.hidden || !out.clientWidth) return false;
    calc.classList.add("pile-live");
    build();
    return true;
  }
  var tries = 0;
  (function wait() {
    if (start() || ++tries > 40) return;
    setTimeout(wait, 100);
  })();

  [people, hours].forEach(function (input) { input.addEventListener("input", refresh); });
  sortBtn.addEventListener("click", sortOut);
  var rt;
  window.addEventListener("resize", function () {
    clearTimeout(rt);
    rt = setTimeout(function () {
      if (!calc.classList.contains("pile-live")) return;
      pile.textContent = "";
      bubbles = [];
      if (!sorted) build();
    }, 200);
  });
})();
