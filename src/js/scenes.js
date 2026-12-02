/* Small animated illustrations of the HYCROS app, one per product area (styled in scenes.css). Each is a miniature of
   the real screen: the same labels, status colours, steppers, avatars and buttons as the app (packages/ui in the
   product repo), on the module's colour panel. Put <div class="scene" data-scene="board" style="--h:238"></div> in a
   page and this draws it; features.js calls window.hycrosScene for the panels it creates.
   Scenes: board (projects, in the default flow), task, approve, chart, timer, calendar, updates, checklist, pipeline, today, wellbeing, setup.
   Decorative (aria-hidden): the words beside a scene carry the meaning. Names and figures are examples. */
(function () {
  // ---- small builders ----
  // Avatar colours follow the app: one of a few deep hues, white initials.
  var AV = { P: 210, R: 160, S: 330, M: 28, A: 271, K: 184 };
  function av(i) {
    return '<span class="ui-av" style="--a:' + (AV[i] || 238) + '">' + i + "</span>";
  }
  // Tones as in the app's status pills: pri, ok, warn, bad, info, mute
  function pill(text, tone, cls) {
    return '<span class="ui-pill t-' + tone + (cls ? " " + cls : "") + '">' + text + "</span>";
  }
  function win(title, body, extra, style) {
    return (
      '<div class="ui-win"' + (style ? ' style="' + style + '"' : "") + ">" +
      '<div class="ui-head"><b>' + title + "</b>" + (extra || "") + "</div>" + body + "</div>"
    );
  }
  function row(inner, cls) {
    return '<div class="ui-row' + (cls ? " " + cls : "") + '">' + inner + "</div>";
  }

  // The Standard lifecycle and the button that takes each step (as in the app).
  var FLOW = ["Not Started", "In Progress", "Assign to review", "Review passed", "Completed"];
  var ACTS = [["▶ Start", "ok"], ["Assign to reviewer", "pri"], ["Review Passed", "ok"], ["Complete", "ok"], ["✓ Completed", "done"]];

  var SCENES = {
    // Projects, in the default flow (the Standard lifecycle, not a board): one task steps through
    // Not Started → In Progress → Assign to review → Review passed → Completed, each step taken with the app's own
    // button (Start, Assign to reviewer, Review Passed, Complete). flow() below moves it along.
    board: win(
      "Website relaunch",
      '<div class="ui-flowcard"><div class="ui-flowtop"><b>Homepage copy</b>' + pill("High", "bad") + "</div>" +
        '<span class="ui-meta">#128 · Priya · 4 h · Due Fri</span>' +
        '<div class="ui-flow">' +
        FLOW.map(function (s, i) {
          return (i ? "<i>›</i>" : "") + '<span class="ui-pill t-mute ui-fs">' + s + "</span>";
        }).join("") +
        "</div>" +
        '<div class="ui-btns"><span class="ui-btn ok ui-act">▶ Start</span><span class="ui-k">Standard lifecycle</span></div></div>' +
        row(av("R") + '<div class="ui-cell"><b>Pricing page</b><span class="ui-meta">Ravi · 3 h</span></div>' + pill("In Review", "info")) +
        row(av("S") + '<div class="ui-cell"><b>Contact form</b><span class="ui-meta">Sam · 5 h</span></div>' + pill("Completed", "ok")),
      '<span class="ui-sub">Default flow</span>'
    ),

    // My Tasks "Working now" card: stepper, elapsed timer, progress ring, Pause
    task: win(
      "Working now",
      '<p class="ui-title">Organisation pitch deck</p>' +
        '<div class="ui-step">' + pill("In progress", "pri") + "<i>›</i>" + pill("In review", "mute") + "<i>›</i>" + pill("Done", "mute") + "</div>" +
        '<div class="ui-split"><div><span class="ui-k">Elapsed</span><b class="ui-mono ui-tick">00:42:18</b></div>' +
        '<span class="ui-ring" style="--ring:62"><b>62%</b></span></div>' +
        '<div class="ui-btns"><span class="ui-btn warn">❚❚ Pause</span><span class="ui-btn ghost">Open task</span></div>',
      pill("High", "bad")
    ),

    // Approvals: Pending / Decided, a row gets approved
    approve: win(
      "Task &amp; timesheet approvals",
      '<div class="ui-seg"><b>Pending <span>3</span></b><span>Decided</span></div>' +
        row(av("R") + '<div class="ui-cell"><b>Timesheet edit</b><span class="ui-meta">Ravi · 2 h → 3 h · client call</span></div>' +
          '<div class="ui-swap"><span class="ui-btn ok sm">Approve</span>' + pill("Approved", "ok", "ui-in") + "</div>") +
        row(av("S") + '<div class="ui-cell"><b>Due date change</b><span class="ui-meta">Sam · Fri → Mon</span></div><span class="ui-btn ok sm">Approve</span>') +
        row(av("M") + '<div class="ui-cell"><b>Leave · 2 days</b><span class="ui-meta">Meera · Earned Leave</span></div><span class="ui-btn ok sm">Approve</span>')
    ),

    // Resource allocation: bars with the app's bands
    chart: win(
      "Resource allocation",
      [
        ["P", "Priya", 112, "Over-allocated", "bad"],
        ["R", "Ravi", 88, "Tight", "warn"],
        ["S", "Sam", 64, "Balanced", "ok"],
        ["K", "Kiran", 35, "Spare capacity", "info"],
      ]
        .map(function (r, i) {
          return row(av(r[0]) + '<div class="ui-cell"><b>' + r[1] + '</b><span class="ui-alloc t-' + r[4] + '" style="--v:' + Math.min(r[2], 100) + ";--d:" + i * 0.15 + 's"><i></i></span></div>' +
            '<span class="ui-num">' + r[2] + "%</span>" + pill(r[3], r[4]));
        })
        .join(""),
      '<span class="ui-sub">December</span>'
    ),

    // My Timesheets: rows fill from timers
    timer: win(
      "My Timesheets",
      '<div class="ui-th"><span>Project</span><span>Task</span><span>Hours</span></div>' +
        row('<span>Organisation</span><span>Pitch deck</span><b class="ui-mono">2.50</b>', "ui-grid3") +
        row('<span>Bluefin</span><span>Bug fixes</span><b class="ui-mono">1.00</b>', "ui-grid3") +
        row('<span>Internal</span><span>Weekly update</span><b class="ui-mono ui-tick">0.42</b>', "ui-grid3 ui-live") +
        '<div class="ui-btns"><span class="ui-btn ok">▶ Start</span><span class="ui-k">Today <b>3.92 h</b></span></div>',
      pill("Running", "ok", "ui-blink")
    ),

    // Team calendar: leave, WFH, holiday, leave request
    calendar: win(
      "Team calendar",
      '<div class="ui-cal"><span></span><b>Mon</b><b>Tue</b><b>Wed</b><b>Thu</b><b>Fri</b>' +
        av("P") + '<i class="ev lv" style="grid-column:2/4">Leave</i><i class="ev hol" style="grid-column:6/7;grid-row:2/5">Holiday</i>' +
        av("R") + '<i class="ev wfh" style="grid-column:4/5">WFH</i>' +
        av("S") + '<i class="ev req" style="grid-column:5/6">Leave request</i>' +
        "</div>",
      '<span class="ui-sub">‹ This week ›</span>'
    ),

    // Team weekly updates: Submitted / Missing, one comes in
    updates: win(
      "Team weekly updates",
      '<div class="ui-seg"><b>All <span>4</span></b><span>Submitted</span><span>Missing</span></div>' +
        row(av("R") + '<div class="ui-cell"><b>Ravi</b><span class="ui-meta">“Shipped the login page”</span></div>' + pill("Submitted", "ok")) +
        row(av("S") + '<div class="ui-cell"><b>Sam</b><span class="ui-meta">“Blocked: waiting on design”</span></div>' + pill("Submitted", "ok")) +
        row(av("M") + '<div class="ui-cell"><b>Meera</b><span class="ui-meta">What is blocking you?</span></div>' +
          '<div class="ui-swap">' + pill("Missing", "bad") + pill("Submitted", "ok", "ui-in") + "</div>"),
      '<span class="ui-sub">Week of 30 Nov</span>'
    ),

    // Assignments: a checklist with approver review
    checklist: win(
      "Store opening",
      ["Clean the floor", "Stock the shelves", "Test the till", "Photo of the window"]
        .map(function (t, i) {
          return '<p class="ui-check" style="--d:' + i * 0.6 + 's"><i></i>' + t + "</p>";
        })
        .join("") +
        '<div class="ui-split"><span class="ui-k">Approver <b>Meera</b></span>' + pill("Awaiting approval", "warn") + "</div>",
      '<span class="ui-sub">Assignments</span>'
    ),

    // Lead Management: statuses as plain text, a deal turns Won
    pipeline: win(
      "Leads",
      '<div class="ui-th ui-grid3"><span>Client</span><span>Status</span><span>Response</span></div>' +
        row("<b>Your organisation</b><span>Proposal Sent</span><span class=\"ui-meta\">2 h</span>", "ui-grid3") +
        row('<b>Bluefin</b><span class="ui-swap"><span>Negotiation</span>' + pill("Won", "ok", "ui-in") + '</span><span class="ui-meta">1 h</span>', "ui-grid3") +
        row("<b>Nova Retail</b><span>Lead Received</span><span class=\"ui-meta\">—</span>", "ui-grid3"),
      '<span class="ui-btn pri sm">+ New lead</span>'
    ),

    // Home, My day: greeting, Do this next, Start
    today:
      '<p class="ui-hello">Good morning, Priya!</p>' +
      win(
        "Do this next",
        '<p class="ui-title">Finish the organisation proposal</p>' +
          '<div class="ui-step">' + pill("Not started", "bad") + pill("High priority", "warn") + "</div>" +
          '<div class="ui-btns"><span class="ui-btn ok ui-ping">▶ Start</span><span class="ui-btn ghost">Open task</span></div>',
        "",
        "top:22%;transform:none"
      ) +
      '<div class="ui-stats"><span><b>2</b>Due today</span><span><b>1</b>Overdue</span><span><b>3h 20m</b>Hours today</span></div>',

    // Wellbeing: a break is due, water today, team games
    wellbeing:
      win(
        "Break due",
        '<p class="ui-title">Time for a stretch</p><p class="ui-meta">You have been working for 90 minutes.</p>' +
          '<div class="ui-btns"><span class="ui-btn pri">☕ Start break</span><span class="ui-btn ghost">Later</span></div>',
        pill("Stretch", "info"),
        "top:10%;transform:none"
      ) +
      '<div class="ui-chips"><span class="ui-chip ui-pop1">💧 Water today <b>4 / 8</b></span><span class="ui-chip ui-pop2">🧩 Daily puzzles</span></div>',

    // Modules: switch features on or off
    setup: win(
      "Modules",
      '<p class="ui-meta">Turn features on or off for everyone.</p>' +
        row('<span class="ui-cell"><b>Tasks &amp; Projects</b></span>' + pill("Always on", "mute")) +
        ["Timesheets &amp; Timers", "Leave &amp; Attendance", "Lead Management", "Cherry on Top"]
          .map(function (t, i) {
            return row('<span class="ui-cell"><b>' + t + '</b></span><i class="ui-switch" style="--d:' + i * 0.5 + 's"></i>');
          })
          .join("")
    ),
  };

  function draw(el) {
    if (!el || el.getAttribute("data-drawn")) return;
    var name = el.getAttribute("data-scene") || "";
    el.setAttribute("data-drawn", "1");
    el.classList.add("sc", "sc-" + (name || "none"));
    el.setAttribute("aria-hidden", "true");
    el.innerHTML =
      '<span class="sc-blob a"></span><span class="sc-blob b"></span><div class="sc-in">' + (SCENES[name] || "") + "</div>";
    if (name === "board") flow(el);
  }
  // Projects scene: every 1.8 s the task takes its next step. Earlier steps turn green with a tick, the current one
  // is the app's blue pill, and the button shows the action that takes the next step. It holds on Completed, then
  // starts again. With reduced motion it rests on "Assign to review".
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function flow(el) {
    var pills = el.querySelectorAll(".ui-fs");
    var act = el.querySelector(".ui-act");
    if (!pills.length || !act) return;
    var step = reduce ? 2 : 0;
    function show() {
      var s = Math.min(step, FLOW.length - 1);
      [].forEach.call(pills, function (p, i) {
        p.className = "ui-pill ui-fs " + (i < s ? "t-ok is-done" : i === s ? (s === FLOW.length - 1 ? "t-ok is-now" : "t-pri is-now") : "t-mute");
      });
      act.textContent = ACTS[s][0];
      act.className = "ui-btn ui-act " + ACTS[s][1] + (reduce ? "" : " ui-press");
    }
    show();
    if (reduce) return;
    setInterval(function () {
      step = (step + 1) % (FLOW.length + 1); // one extra beat resting on Completed
      if (step === FLOW.length) return;
      show();
    }, 1800);
  }
  window.hycrosScene = draw;
  [].forEach.call(document.querySelectorAll(".scene[data-scene]"), draw);
})();
