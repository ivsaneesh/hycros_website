/* "Any update?" demo (see ask.css). Pressing the button posts a status question to a fake team chat. Replies trickle
   in over a few hours of fake time, none of them an answer, then the HYCROS task card slides in. "Ask again" resets.
   With reduce motion on, the replies appear at once. Without JavaScript only the answer card shows. */
/* global document, window */
(function () {
  "use strict";
  var sec = document.querySelector("[data-ask]");
  if (!sec) return;
  var go = sec.querySelector(".ask-go");
  var again = sec.querySelector(".ask-again");
  var log = sec.querySelector(".ask-log");
  var clock = sec.querySelector(".ask-clock");
  var score = sec.querySelector(".ask-score");
  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var QUESTION = "Hey all, any update on the organisation deck?";
  // [initials, name, hue, reply, fake time]; "seen" is a read receipt, not a message
  var REPLIES = [
    ["seen", "", 0, "Seen by 6", "9:05am"],
    ["AK", "Anita", 200, "on it!", "9:11am"],
    ["JT", "Jon", 300, "which deck? the old one or v3?", "9:38am"],
    ["SM", "Sara", 160, "I thought Priya had it?", "10:02am"],
    ["PN", "Priya", 20, "no, Ravi took it over last week I think", "10:47am"],
    ["LD", "Leo", 120, "can we discuss in standup?", "11:30am"],
    ["MR", "Maya", 340, "it's in the shared drive somewhere", "12:15pm"],
    ["RK", "Ravi", 30, "sorry, back to back meetings. will check after lunch", "1:52pm"]
  ];

  var timers = [];
  var running = false;
  function later(fn, ms) { timers.push(setTimeout(fn, calm ? 0 : ms)); }
  function clear() { timers.forEach(clearTimeout); timers = []; }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function message(r, me) {
    if (r[0] === "seen") {
      var s = el("div", "msg seen", r[3]);
      log.appendChild(s);
      return;
    }
    var m = el("div", "msg" + (me ? " me" : ""));
    if (!me) {
      var av = el("i", "ask-av", r[0]);
      av.style.setProperty("--h", r[2]);
      m.appendChild(av);
    }
    var b = el("div", "bub");
    var who = el("span", "who", me ? "You" : r[1]);
    var t = el("time", null, r[4]);
    who.appendChild(t);
    b.appendChild(who);
    b.appendChild(document.createTextNode(r[3]));
    m.appendChild(b);
    log.appendChild(m);
  }
  function typing(on) {
    var old = log.querySelector(".typing");
    if (old) old.remove();
    if (!on) return;
    var m = el("div", "msg typing");
    var b = el("div", "bub");
    b.innerHTML = "<i></i><i></i><i></i>";
    m.appendChild(b);
    log.appendChild(m);
  }
  function setScore(n) {
    score.textContent = "Replies " + n + " · Answers 0";
    score.classList.toggle("bad", n >= 3);
  }

  function reset() {
    clear();
    running = false;
    sec.classList.remove("answered");
    log.textContent = "";
    log.appendChild(el("p", "ask-empty", "Nobody has asked anything yet."));
    clock.textContent = "Monday, 9:04am";
    setScore(0);
    again.hidden = true;
    go.disabled = false;
  }

  function ask() {
    if (running) return;
    reset();
    running = true;
    go.disabled = true;
    log.textContent = "";
    message([null, "You", 0, QUESTION, "9:04am"], true);
    var t = 500, n = 0;
    REPLIES.forEach(function (r) {
      var isSeen = r[0] === "seen";
      if (!isSeen) {
        later(function () { typing(true); }, t);
        t += 700;
      }
      later(function () {
        typing(false);
        message(r);
        clock.textContent = "Monday, " + r[4];
        if (!isSeen) setScore(++n);
      }, t);
      t += isSeen ? 450 : 350;
    });
    later(function () {
      sec.classList.add("answered");
      again.hidden = false;
      go.disabled = false;
      running = false;
      if (window.plausible) window.plausible("Ask demo played");
    }, t + 700);
  }

  sec.classList.add("is-live");
  go.hidden = false;
  reset();
  go.addEventListener("click", ask);
  again.addEventListener("click", ask);
})();
