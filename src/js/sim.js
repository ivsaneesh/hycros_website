/* Monday morning game (see sim.css). The visitor has 30 seconds to find where the organisation deck stands, hunting through a
   fake chat, inbox, spreadsheets and shared drive. The trail is buried on purpose: the chat points to the tracker, the
   tracker points to the drive, and the answer is a comment on one deck file. The game is open from the start and the
   clock starts on the first thing opened. Win or lose, it ends on the HYCROS card.
   The whole section is hidden until this script runs, so nothing shows without JavaScript. */
/* global document, window */
(function () {
  "use strict";
  var sec = document.querySelector("[data-sim]");
  if (!sec) return;

  var LIMIT = 30; // seconds
  var APPS = [
    { id: "chat", name: "Chat", items: [
      ["Anita: on it!", "Anita: on it! (On what, exactly? She did not say.)"],
      ["Jon: which deck?", "Jon: the old one or v3? I only have v1."],
      ["Sara: Priya has it?", "Sara: I thought Priya had it. Ask her."],
      ["Priya: not me", "Priya: Not me. Ravi took it over last week, I think. Check the tracker?"],
      ["Leo: standup?", "Leo: let's discuss in standup. (Standup is Thursday.)"]
    ] },
    { id: "mail", name: "Inbox", items: [
      ["RE: RE: FW: status??", "Forwarded six times. Nobody added an answer."],
      ["Out of office: Ravi", "Ravi is out of office until 2pm."],
      ["Timesheet reminder", "Your timesheet is overdue. Not what you are looking for."],
      ["Invoice #2041", "A Northwind invoice. Unrelated."]
    ] },
    { id: "sheets", name: "Sheets", items: [
      ["tracker_FINAL_v7.xlsx", "Organisation pitch deck | Owner: Ravi | Status: see latest in Drive. Row 12 is red and nobody knows why."],
      ["Hours_March (DO NOT EDIT)", "A grid of timesheet hours. Nothing about the deck."],
      ["leads_old.csv", "Last updated in August."]
    ] },
    { id: "drive", name: "Drive", items: [
      ["deck_v1.pptx", "An old draft, opened three weeks ago."],
      ["deck_final.pptx", "Not final. It was edited again yesterday."],
      ["deck_FINAL_v3.pptx", "Comment from Ravi: slides 1 to 14 done, waiting on the pricing page. Ready Thursday.", true],
      ["deck_final_final.pptx", "A copy of v1 with a new name."]
    ] }
  ];

  var play = sec.querySelector(".sim-play");
  var start = sec.querySelector(".sim-start");
  var end = sec.querySelector(".sim-end");
  var timeEl = sec.querySelector(".sim-time");
  var meter = sec.querySelector(".sim-meter i");
  var clicksEl = sec.querySelector(".sim-clicks");
  var tabsEl = sec.querySelector(".sim-tabs");
  var listEl = sec.querySelector(".sim-list");
  var viewEl = sec.querySelector(".sim-view");
  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var t0 = 0, timer = 0, opened = 0, current = 0, running = false;
  var seen = {};

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function drawTabs() {
    tabsEl.textContent = "";
    APPS.forEach(function (a, i) {
      var b = el("button", "sim-tab" + (i === current ? " on" : ""), a.name);
      b.type = "button";
      b.addEventListener("click", function () {
        if (!running) return;
        startClock();
        current = i;
        drawTabs();
        drawList();
      });
      tabsEl.appendChild(b);
    });
  }
  function drawList() {
    listEl.textContent = "";
    APPS[current].items.forEach(function (it, i) {
      var key = current + ":" + i;
      var b = el("button", "sim-item" + (seen[key] ? " seen" : ""), it[0]);
      b.type = "button";
      b.addEventListener("click", function () { open(current, i); });
      listEl.appendChild(b);
    });
  }
  function open(a, i) {
    if (!running) return;
    startClock();
    var it = APPS[a].items[i];
    var key = a + ":" + i;
    if (!seen[key]) { seen[key] = true; opened++; }
    clicksEl.textContent = opened + " opened";
    viewEl.textContent = "";
    var h = el("b", "sim-vh", it[0]);
    var p = el("p", "sim-vp", it[1]);
    viewEl.appendChild(h);
    viewEl.appendChild(p);
    viewEl.classList.toggle("hit", !!it[2]);
    drawList();
    if (it[2]) finish(true);
  }

  function tick() {
    var left = LIMIT - (performance.now() - t0) / 1000;
    if (left <= 0) {
      timeEl.textContent = "0.0";
      meter.style.transform = "scaleX(0)";
      finish(false);
      return;
    }
    timeEl.textContent = left.toFixed(1);
    meter.style.transform = "scaleX(" + (left / LIMIT).toFixed(3) + ")";
    sec.classList.toggle("hurry", left < 10);
  }

  function finish(won) {
    if (!running) return;
    running = false;
    clearInterval(timer);
    var used = (performance.now() - t0) / 1000;
    sec.classList.remove("hurry");
    play.hidden = true;
    end.hidden = false;
    end.classList.toggle("won", won);
    end.querySelector(".sim-kick").textContent = won ? "You found it" : "Time's up";
    end.querySelector(".sim-head").textContent = won
      ? "Found it in " + used.toFixed(1) + " seconds."
      : "30 seconds gone, and you still do not know.";
    end.querySelector(".sim-sub").textContent = won
      ? "You opened " + opened + " thing" + (opened === 1 ? "" : "s") + " to get there. Now imagine doing that for every project, every Monday."
      : "You opened " + opened + " thing" + (opened === 1 ? "" : "s") + ". That is what \"just checking in\" costs a team, every day.";
    if (window.plausible) window.plausible(won ? "Sim won" : "Sim lost");
    end.scrollIntoView({ block: "nearest", behavior: calm ? "auto" : "smooth" });
  }

  // The game is open from the start; the clock waits for the first tab or item the visitor opens.
  function startClock() {
    if (t0) return;
    t0 = performance.now();
    tick();
    clearInterval(timer);
    timer = setInterval(tick, 100);
    if (window.plausible) window.plausible("Sim started");
  }

  function go() {
    seen = {};
    opened = 0;
    current = 0;
    running = true;
    clicksEl.textContent = "0 opened";
    viewEl.textContent = "";
    viewEl.classList.remove("hit");
    viewEl.appendChild(el("p", "sim-hint", "Open something to read it. The clock starts when you do."));
    start.hidden = true;
    end.hidden = true;
    play.hidden = false;
    drawTabs();
    drawList();
    t0 = 0;
    clearInterval(timer);
    timeEl.textContent = LIMIT.toFixed(1);
    meter.style.transform = "scaleX(1)";
  }

  sec.hidden = false;
  go();
  sec.querySelector(".sim-go").addEventListener("click", go);
  sec.querySelector(".sim-again").addEventListener("click", go);
})();
