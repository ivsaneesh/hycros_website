/* Three short games on /try/ (see games.css). Each [data-game] section is hidden until this runs, then opens ready to
   play (no start button): the clock waits for the visitor's first move. It plays inside .g-play and ends in .g-end: the result on the left and, on the right, a miniature of the
   HYCROS screen that fixes the problem (drawn by scenes.js) with the trial button.
   - leave:  a busy team chat; tick everyone who is off on Friday before the clock runs out
   - rush:   approval requests pop up faster and faster; approve them before ten are waiting
   - recall: watch Priya's Tuesday play once, then fill in her timesheet from memory
   Names and figures are made up. Nothing leaves the page. */
/* global document, window */
(function () {
  "use strict";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function btn(cls, text) {
    var b = el("button", cls, text);
    b.type = "button";
    return b;
  }
  // The clock bar shared by the timed games: big seconds, a shrinking meter, and an info line on the right.
  function clockBar(play) {
    var top = el("div", "g-top");
    var time = el("b", "g-time");
    time.setAttribute("aria-hidden", "true");
    var meter = el("div", "g-meter");
    meter.setAttribute("aria-hidden", "true");
    var fill = el("i");
    meter.appendChild(fill);
    var info = el("span", "g-info");
    top.appendChild(time);
    top.appendChild(meter);
    top.appendChild(info);
    play.appendChild(top);
    return { time: time, fill: fill, info: info };
  }
  // Show a full clock that has not started yet.
  function readyClock(bar, seconds) {
    bar.time.textContent = seconds.toFixed(1);
    bar.fill.style.transform = "scaleX(1)";
  }
  function runClock(sec, bar, seconds, onEnd) {
    var t0 = performance.now();
    var id = setInterval(function () {
      var left = seconds - (performance.now() - t0) / 1000;
      if (left <= 0) {
        bar.time.textContent = "0.0";
        bar.fill.style.transform = "scaleX(0)";
        stop();
        onEnd(seconds);
        return;
      }
      bar.time.textContent = left.toFixed(1);
      bar.fill.style.transform = "scaleX(" + (left / seconds).toFixed(3) + ")";
      sec.classList.toggle("hurry", left < seconds / 3);
    }, 100);
    function stop() {
      clearInterval(id);
      sec.classList.remove("hurry");
      return (performance.now() - t0) / 1000;
    }
    return stop;
  }
  // Fill in and show the end screen.
  function end(sec, won, kick, head, sub, items) {
    var g = sec.querySelector(".game");
    g.querySelector(".g-play").hidden = true;
    var e = g.querySelector(".g-end");
    e.classList.toggle("won", !!won);
    e.querySelector(".g-kick").textContent = kick;
    e.querySelector(".g-head").textContent = head;
    e.querySelector(".g-sub").textContent = sub;
    var ul = e.querySelector(".g-list");
    ul.textContent = "";
    (items || []).forEach(function (it) {
      var li = el("li", it[0] ? "ok" : "no");
      li.appendChild(el("b", null, it[0] ? "✓" : "✗"));
      li.appendChild(document.createTextNode(" " + it[1]));
      ul.appendChild(li);
    });
    e.hidden = false;
  }
  // Wire a section: Start shows the play area and calls start(play); Play again goes back to the start.
  function setup(name, start) {
    var sec = document.querySelector('[data-game="' + name + '"]');
    if (!sec) return;
    sec.hidden = false;
    var g = sec.querySelector(".game");
    var first = g.querySelector(".g-start");
    var play = g.querySelector(".g-play");
    var fin = g.querySelector(".g-end");
    function go() {
      first.hidden = true;
      fin.hidden = true;
      play.textContent = "";
      play.hidden = false;
      start(sec, play);
    }
    g.querySelector(".g-go").addEventListener("click", go);
    g.querySelector(".g-again").addEventListener("click", go);
    go();
  }

  // ---------------------------------------------------------------- Who is off on Friday?
  var PEOPLE = ["Priya", "Ravi", "Sam", "Meera", "Kiran", "Anita", "Jon"];
  var HUE = { Priya: 210, Ravi: 160, Sam: 330, Meera: 28, Kiran: 184, Anita: 271, Jon: 8 };
  var CHAT = [
    ["Priya", "9:02", "Good morning all ☀️"],
    ["Ravi", "9:05", "Reminder: client demo is Friday. Who is around?"],
    ["Sam", "9:07", "I'm off Friday, applied last week"],
    ["Meera", "9:12", "I'll be working from home on Friday"],
    ["Anita", "9:14", "🎉🎉🎉"],
    ["Kiran", "9:15", "Taking Friday off for my cousin's wedding"],
    ["Jon", "9:20", "anyone seen the organisation deck?"],
    ["Priya", "9:21", "@Jon ask Ravi"],
    ["Ravi", "9:30", "Thu and Fri leave for me, HR said ok"],
    ["Anita", "9:41", "📷 Photo"],
    ["Meera", "9:58", "+1 for lunch"],
    ["Kiran", "10:02", "Update: the wedding moved to Saturday, so I'm in on Friday 🙂"],
    ["Jon", "10:30", "Out Friday afternoon, dentist 🦷"],
    ["Sam", "10:31", "👍"],
    ["Anita", "11:00", "Is Friday a holiday? 🤔"],
    ["Priya", "11:02", "No 😅"],
  ];
  // Who is out, and why each person is or is not
  var TRUTH = {
    Priya: [false, "Priya is in (she answered the holiday question)."],
    Ravi: [true, "Ravi is off: Thursday and Friday leave."],
    Sam: [true, "Sam is off: applied last week."],
    Meera: [false, "Meera is working, from home."],
    Kiran: [false, "Kiran is in: the wedding moved to Saturday."],
    Anita: [false, "Anita is in. Friday is not a holiday."],
    Jon: [true, "Jon is off in the afternoon: dentist."],
  };
  setup("leave", function (sec, play) {
    var bar = clockBar(play);
    var picked = {};
    bar.info.textContent = "0 ticked";
    var box = el("div", "lv");
    var chat = el("div", "lv-chat");
    chat.setAttribute("tabindex", "0");
    chat.setAttribute("aria-label", "Team chat");
    chat.appendChild(el("div", "lv-title", "Team Alpha 🚀  ·  7 members"));
    CHAT.forEach(function (m) {
      var row = el("div", "lv-msg");
      var a = el("span", "lv-av", m[0][0]);
      a.style.setProperty("--a", HUE[m[0]]);
      row.appendChild(a);
      var b = el("div", "lv-bubble");
      var h = el("b", null, m[0] + " ");
      h.appendChild(el("small", null, m[1]));
      b.appendChild(h);
      b.appendChild(el("span", null, m[2]));
      row.appendChild(b);
      chat.appendChild(row);
    });
    var side = el("div", "lv-side");
    side.appendChild(el("b", "lv-q", "Who is not in on Friday?"));
    var chips = el("div", "lv-people");
    PEOPLE.forEach(function (p) {
      var c = btn("lv-chip", p);
      c.setAttribute("aria-pressed", "false");
      c.addEventListener("click", function () {
        picked[p] = !picked[p];
        c.setAttribute("aria-pressed", String(!!picked[p]));
        bar.info.textContent = Object.keys(picked).filter(function (k) { return picked[k]; }).length + " ticked";
      });
      chips.appendChild(c);
    });
    side.appendChild(chips);
    var done = btn("btn primary", "Done");
    side.appendChild(done);
    box.appendChild(chat);
    box.appendChild(side);
    play.appendChild(box);

    readyClock(bar, 25);
    bar.info.textContent = "Scroll the chat to start";
    var stop = null;
    function begin() {
      if (stop) return;
      stop = runClock(sec, bar, 25, function () { score(25, true); });
      bar.info.textContent = "0 ticked";
    }
    chat.addEventListener("scroll", begin);
    chat.addEventListener("pointerdown", begin);
    chips.addEventListener("click", begin, true);
    done.addEventListener("click", function () {
      begin();
      score(stop(), false);
    });
    function score(used, timedOut) {
      var right = 0;
      var wrong = 0;
      var items = PEOPLE.map(function (p) {
        var ok = !!picked[p] === TRUTH[p][0];
        if (ok) right++;
        else wrong++;
        return [ok, TRUTH[p][1]];
      });
      var won = wrong === 0 && !timedOut;
      end(
        sec,
        won,
        won ? "All correct" : timedOut ? "Time is up" : wrong + " wrong",
        won ? "Spot on, in " + used.toFixed(1) + " seconds." : right + " of 7 right.",
        won
          ? "Now imagine doing that every week, for every team, from chat, email and a spreadsheet."
          : "Three people are out on Friday, one only after lunch. It was all in the chat, if you read every message.",
        items
      );
    }
  });

  // ---------------------------------------------------------------- Approval rush
  var REQS = [
    ["Leave · 2 days", "Meera", "calendar-check"],
    ["Timesheet edit · 2 h → 3 h", "Ravi", "clock"],
    ["Due date change · Fri → Mon", "Sam", "calendar"],
    ["Estimate · 4 h → 6 h", "Kiran", "hourglass"],
    ["Project join request", "Anita", "person"],
    ["Work from home · Thursday", "Jon", "house"],
    ["Task sign-off · Pricing page", "Priya", "check"],
    ["Leave · half day", "Sam", "calendar-check"],
    ["Timesheet edit · 1 h → 2 h", "Meera", "clock"],
  ];
  var GLYPH = { "calendar-check": "📅", clock: "⏱", calendar: "🗓", hourglass: "⏳", person: "🙋", house: "🏠", check: "✅" };
  setup("rush", function (sec, play) {
    var bar = clockBar(play);
    var area = el("div", "rq-area");
    area.setAttribute("aria-label", "Your inbox");
    play.appendChild(area);
    var waiting = 0;
    var cleared = 0;
    var made = 0;
    var over = false;
    var LIMIT = 10;
    function info() {
      bar.info.textContent = cleared + " approved · " + waiting + " waiting";
      area.classList.toggle("full", waiting >= 7);
    }
    info();
    function spawn() {
      if (over) return;
      var r = REQS[made % REQS.length];
      made++;
      var card = el("div", "rq");
      card.style.left = 4 + Math.random() * 62 + "%";
      card.style.top = 4 + Math.random() * 70 + "%";
      card.style.setProperty("--r", (Math.random() * 8 - 4).toFixed(1) + "deg");
      var head = el("b", null, GLYPH[r[2]] + " " + r[0]);
      card.appendChild(head);
      card.appendChild(el("span", null, "from " + r[1]));
      var a = btn("rq-ok", "Approve");
      a.setAttribute("aria-label", "Approve " + r[0] + " from " + r[1]);
      a.addEventListener("click", function () {
        if (over) return;
        cleared++;
        waiting--;
        card.classList.add("gone");
        setTimeout(function () { card.remove(); }, 250);
        info();
      });
      card.appendChild(a);
      area.appendChild(card);
      waiting++;
      info();
      if (waiting >= LIMIT) finish(true);
    }
    var t0 = 0;
    var timer;
    var stop = function () {};
    function loop() {
      if (over) return;
      spawn();
      // from one every 1.2 s down to one every 0.45 s
      var p = Math.min(1, (performance.now() - t0) / 20000);
      timer = setTimeout(loop, 1200 - 750 * p);
    }
    // Three requests are already waiting; approving the first one starts the rush.
    spawn();
    spawn();
    spawn();
    readyClock(bar, 20);
    bar.info.textContent = "Approve one to start";
    area.addEventListener(
      "click",
      function (e) {
        if (t0 || !e.target.closest(".rq-ok")) return;
        t0 = performance.now();
        stop = runClock(sec, bar, 20, function () { finish(false); });
        timer = setTimeout(loop, 900);
      },
      true
    );
    function finish(overflow) {
      if (over) return;
      over = true;
      clearTimeout(timer);
      stop();
      var won = !overflow && waiting <= 2;
      end(
        sec,
        won,
        overflow ? "Inbox overflowing" : won ? "Inbox zero" : "Time is up",
        cleared + " approved, " + waiting + " still waiting.",
        overflow
          ? "Ten requests were waiting at once. Somewhere a person is still asking whether their leave is approved."
          : won
            ? "Fast work. Most managers get these by email, chat and in the corridor, with no list of what is still open."
            : "Each one waiting is someone who cannot plan their week until you answer.",
        []
      );
    }
  });

  // ---------------------------------------------------------------- Fill in last Tuesday
  // Priya's day: [task, start hour, end hour]. Tasks repeat, which is what makes it hard to remember.
  var DAY = [
    ["Organisation deck", 9, 10.5],
    ["Chat & email", 10.5, 11.25],
    ["Client call", 11.25, 12],
    ["Lunch", 12, 13],
    ["Organisation deck", 13, 14],
    ["Bug fixes", 14, 15.5],
    ["Chat & email", 15.5, 16.25],
    ["Weekly update", 16.25, 16.75],
    ["Organisation deck", 16.75, 17.5],
  ];
  var TASKS = ["Organisation deck", "Bug fixes", "Chat & email", "Client call", "Weekly update"];
  var TONE = { "Organisation deck": 238, "Bug fixes": 8, "Chat & email": 28, "Client call": 160, "Weekly update": 271, Lunch: 0 };
  function actual(task) {
    return DAY.reduce(function (n, d) { return n + (d[0] === task ? d[2] - d[1] : 0); }, 0);
  }
  function hrs(n) {
    return (Math.round(n * 4) / 4).toFixed(2).replace(/\.?0+$/, "") + " h";
  }
  setup("recall", function (sec, play) {
    // 1) watch the day
    var watch = el("div", "rc-watch");
    watch.appendChild(el("b", "rc-label", "Priya's Tuesday"));
    var clock = el("b", "rc-clock", "9:00");
    watch.appendChild(clock);
    var strip = el("div", "rc-strip");
    DAY.forEach(function (d) {
      var blk = el("span", "rc-blk" + (d[0] === "Lunch" ? " lunch" : ""), d[0]);
      blk.style.left = ((d[1] - 9) / 8.5) * 100 + "%";
      blk.style.width = ((d[2] - d[1]) / 8.5) * 100 + "%";
      blk.style.setProperty("--t", TONE[d[0]]);
      strip.appendChild(blk);
    });
    var cover = el("i", "rc-cover");
    strip.appendChild(cover);
    watch.appendChild(strip);
    var axis = el("div", "rc-axis");
    ["9:00", "11:00", "13:00", "15:00", "17:30"].forEach(function (t) { axis.appendChild(el("span", null, t)); });
    watch.appendChild(axis);
    play.appendChild(watch);

    var LEN = reduce ? 12000 : 8000;
    var t0 = 0;
    var id = 0;
    clock.textContent = "9:00";
    // Play once the strip is well on screen (straight away for Play again, which is already in view).
    var io =
      "IntersectionObserver" in window
        ? new IntersectionObserver(
            function (en) {
              if (en[0].isIntersecting) {
                io.disconnect();
                playDay();
              }
            },
            { threshold: 0.6 }
          )
        : null;
    if (io) io.observe(strip);
    else playDay();
    function playDay() {
      t0 = performance.now();
      id = setInterval(tickDay, 50);
    }
    function tickDay() {
      var p = Math.min(1, (performance.now() - t0) / LEN);
      cover.style.left = p * 100 + "%";
      var h = 9 + p * 8.5;
      clock.textContent = Math.floor(h) + ":" + String(Math.floor((h % 1) * 60)).padStart(2, "0");
      if (p >= 1) {
        clearInterval(id);
        setTimeout(form, 500);
      }
    }

    // 2) fill in the timesheet from memory
    function form() {
      play.textContent = "";
      var f = el("div", "rc-form");
      f.appendChild(el("b", "rc-label", "Priya's timesheet, Tuesday"));
      f.appendChild(el("p", "muted small", "How long did each take? Half-hour steps."));
      var guess = {};
      var total = el("b", "rc-total");
      TASKS.forEach(function (t) {
        guess[t] = 1;
        var row = el("div", "rc-row");
        var name = el("span", "rc-name", t);
        name.style.setProperty("--t", TONE[t]);
        row.appendChild(name);
        var minus = btn("rc-step", "−");
        var val = el("b", "rc-val", hrs(1));
        var plus = btn("rc-step", "+");
        minus.setAttribute("aria-label", "Less time on " + t);
        plus.setAttribute("aria-label", "More time on " + t);
        function set(n) {
          guess[t] = Math.max(0, Math.min(6, n));
          val.textContent = hrs(guess[t]);
          sum();
        }
        minus.addEventListener("click", function () { set(guess[t] - 0.5); });
        plus.addEventListener("click", function () { set(guess[t] + 0.5); });
        row.appendChild(minus);
        row.appendChild(val);
        row.appendChild(plus);
        f.appendChild(row);
      });
      function sum() {
        var n = TASKS.reduce(function (s, t) { return s + guess[t]; }, 0);
        total.textContent = "Total " + hrs(n);
      }
      sum();
      var foot = el("div", "rc-foot");
      foot.appendChild(total);
      var check = btn("btn primary", "Check against the timer");
      foot.appendChild(check);
      f.appendChild(foot);
      play.appendChild(f);
      check.addEventListener("click", function () {
        var off = 0;
        var real = 0;
        var items = TASKS.map(function (t) {
          var a = actual(t);
          real += a;
          off += Math.abs(guess[t] - a);
          var close = Math.abs(guess[t] - a) <= 0.25;
          return [close, t + ": you put " + hrs(guess[t]) + ", the timer says " + hrs(a) + "."];
        });
        var score = Math.max(0, Math.round(100 - (off / real) * 100));
        var won = score >= 85;
        end(
          sec,
          won,
          won ? "Sharp memory" : "Off by " + hrs(off),
          score + "% accurate.",
          won
            ? "Impressive. Now do it for 20 people, every day of the month."
            : "The organisation deck was split across three blocks, and chat and email ate an hour and a half. That is what people forget.",
          items
        );
      });
    }
  });
})();
