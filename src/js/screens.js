/* Animated product screens.
   A <figure class="shot" data-screen="NAME"> gets a live, scripted copy of that product screen, drawn on a 1440x900
   canvas and scaled to fit. The screenshot <img> stays in the figure: screen readers read its alt text, and it is what
   visitors see without JavaScript or with "reduce motion" turned on. The demo data matches the screenshots
   (a demo company, never customer data). A screen only plays while it is on screen; each frame has a pause button. */
(function () {
  "use strict";
  if (!window.matchMedia || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!("IntersectionObserver" in window) || !("ResizeObserver" in window)) return;

  var W = 1440;

  /* ---------- small drawing helpers ---------- */
  var IC = {
    home: "M3 7.5 8 3.5l5 4V13H3z",
    grid: "M3 3h4v10H3zM9 3h4v4H9zM9 9h4v4H9z",
    team: "M5.5 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM11 7a1.7 1.7 0 1 0 0-3.4A1.7 1.7 0 0 0 11 7zM2 13c0-2 1.6-3.5 3.5-3.5S9 11 9 13M9.5 10c2.2-.6 4.5.8 4.5 3",
    bell: "M4 11V7.5a4 4 0 0 1 8 0V11l1 1.5H3zM6.5 14h3",
    cal: "M2.5 4h11v9.5h-11zM2.5 7h11M5 2.5v3M11 2.5v3",
    note: "M3 3h10v6l-4 4H3zM9 13V9h4",
    spark: "M8 2v4M8 10v4M2 8h4M10 8h4",
    folder: "M2 4.5h4l1.5 1.5H14v7H2z",
    clock: "M8 2.5a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11zM8 5v3.5l2 1.5",
    chart: "M2.5 13.5h11M4.5 11V8M8 11V4.5M11.5 11V6.5",
    filter: "M2.5 3h11L9.5 8v4.5l-3 1V8z",
    user: "M8 7.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM3 14c0-2.8 2.2-4.5 5-4.5s5 1.7 5 4.5",
    check: "M2.5 8a5.5 5.5 0 1 0 11 0 5.5 5.5 0 0 0-11 0zM5.5 8.2l1.8 1.8 3.3-3.6",
    list: "M5.5 4h8M5.5 8h8M5.5 12h8M2.5 4h.5M2.5 8h.5M2.5 12h.5",
    search: "M7 2.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zM10.5 10.5 14 14",
    moon: "M12.5 9.5A5 5 0 0 1 6.5 3.5a5 5 0 1 0 6 6z",
    plus: "M8 3v10M3 8h10",
    video: "M2 4.5h8v7H2zM10 7l4-2v6l-4-2",
    cup: "M3 6h8v4a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zM11 7h1.5a1.5 1.5 0 0 1 0 3H11M5 2.5v2M8 2.5v2",
    upload: "M8 11V3M5 6l3-3 3 3M3 11v2.5h10V11",
    h: "M5 3.5v9M11 3.5v9M5 8h6",
  };
  function ico(k) {
    return '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="' + (IC[k] || IC.grid) + '"/></svg>';
  }
  var TOP = [
    ["Home", "home"],
    ["My Tasks", "grid"],
    ["Team dashboard", "team"],
    ["Send reminders", "bell"],
    ["Team calendar", "cal"],
    ["Sticky notes", "note"],
    ["Cherry on top", "spark"],
  ];
  var DOT = {
    Approvals: "#18794e",
    Reports: "#8a5a00",
    "Lead Management": "#18794e",
    "Leave & attendance": "#18794e",
    Admin: "#5c6058",
  };
  var GROUPS = ["Approvals", "Reports", "Projects", "Tasks", "Lead Management", "Leave & attendance", "Admin", "Settings", "Help & other"];

  /* entries: ["i", label, icon, active, gold], ["g", label, open], ["h", heading], ["gap"] */
  function side(entries) {
    var out = entries
      .map(function (e) {
        if (e[0] === "i")
          return '<div class="s-ni' + (e[3] ? " s-on" : "") + (e[4] ? " s-gold" : "") + '"><i>' + ico(e[2]) + "</i>" + e[1] + "</div>";
        if (e[0] === "g") {
          var badge = e[1] === "Approvals" || e[1] === "Help & other" ? "<em>1</em>" : "";
          return (
            '<div class="s-ng' + (e[2] ? " s-open" : "") + '" style="--dot:' + (DOT[e[1]] || "#4357e0") + '">' + e[1] +
            "<span>" + badge + (e[2] ? "&#8964;" : "&#8250;") + "</span></div>"
          );
        }
        if (e[0] === "h") return '<div class="s-nh">' + e[1] + "</div>";
        return '<div class="s-gap"></div>';
      })
      .join("");
    return (
      '<div class="s-sb"><div class="s-logo"><i>' + ico("h") + "</i>HYCROS<u></u></div>" +
      '<div class="s-nav">' + out + "</div>" +
      '<div class="s-user"><span class="s-av s-lg">A</span><div><b>Asha Menon</b><small>asha@acme-demo.test</small></div><span>&#8942;</span></div></div>'
    );
  }
  function topItems(active) {
    return TOP.map(function (t) {
      return ["i", t[0], t[1], t[0] === active];
    });
  }
  function groups(open, subs, cut) {
    var list = [];
    GROUPS.slice(0, cut || GROUPS.length).forEach(function (g) {
      list.push(["g", g, g === open]);
      if (g === open) subs.forEach(function (s) { list.push(["i", s[0], s[1], s[2]]); });
    });
    return list;
  }
  function topbar(title, sub, help, live) {
    return (
      '<div class="s-tb"><div><div class="s-t">' + title + (help ? "<span>?</span>" : "") + '</div><div class="s-sub">' + sub + "</div></div>" +
      '<div class="s-tbr">' + (live ? '<span class="s-live">Working on #19 · <b>00:00</b></span>' : "") +
      '<span class="s-bt s-acc">' + ico("video") + "Meeting</span>" +
      '<span class="s-bt">' + ico("cup") + "Start break</span>" +
      '<span class="s-icons">' + ico("search") + ico("moon") + 'Aa<span class="s-bell">' + ico("bell") + "<em>1</em></span></span>" +
      '<span class="s-bt s-goldb">Check out</span></div></div>'
    );
  }
  function d(i, step, base) {
    return "--d:" + ((base || 0) + i * (step || 0.08)).toFixed(2) + "s";
  }

  /* people, with the colours the product gives them */
  var P = {
    Asha: ["Asha Menon", "#fde4ee", "#f3b4cc", "#d63384"],
    Dev: ["Dev Patel", "#fde6e8", "#f4b7bf", "#e0435a"],
    Isha: ["Isha Rao", "#ddf3ea", "#a8dfc6", "#1f9d6b"],
    Kabir: ["Kabir Shah", "#fdebd9", "#f5c79a", "#e07b16"],
    Meera: ["Meera Nair", "#e4e8fd", "#b9c2f6", "#4357e0"],
    Nikhil: ["Nikhil Joshi", "#dff1f8", "#a9d8ec", "#1a8fbf"],
    Rahul: ["Rahul Verma", "#fde7da", "#f6bf9f", "#e8631a"],
    Tara: ["Tara Iyer", "#ece4fd", "#cbb7f6", "#7c3aed"],
    Holiday: ["Holiday", "#eef0f3", "#d4d7dd", "#7a7f88"],
  };
  function pv(k) {
    var p = P[k];
    return "--pl:" + p[1] + ";--pb:" + p[2] + ";--pd:" + p[3];
  }
  function pill(k, text, cls, delay) {
    return '<span class="s-pill ' + (cls || "") + '" style="' + pv(k) + (delay ? ";" + delay : "") + '">' + (text || P[k][0]) + "</span>";
  }
  function legend(keys) {
    return '<div class="s-legend">' + keys.map(function (k) { return pill(k); }).join("") + "</div>";
  }

  /* ---------- task rows (dashboard and All Tasks) ---------- */
  var TONE = { "Not Started": "s-red", "In Progress": "s-blue", "In Review": "s-blue" };
  function stages(list) {
    return (
      '<div class="s-stg">' +
      list.map(function (s, i) { return '<span class="s-ch ' + (i === 0 ? TONE[s] || "" : "") + '">' + s + "</span>"; }).join("&#8250;") +
      "</div>"
    );
  }
  function prio(p) {
    return '<span class="s-prio ' + (p === "Medium" ? "s-m" : p === "Low" ? "s-l" : "") + '">' + p + "</span>";
  }
  function dateBox(t) {
    return '<div class="s-date"><small>NOV</small><b>' + t.day + "</b><span>" + t.rel + "</span></div>";
  }
  function progress(n) {
    return '<div class="s-pg"><b>' + n + '%</b>done<i><u style="width:' + n + '%"></u></i></div>';
  }

  /* ---------- the screens ---------- */
  var SCREENS = {};

  /* My Tasks: press Resume, the timer runs and the task moves to In progress */
  SCREENS.dashboard = {
    html: function () {
      var rows = [
        { k: "r1", day: 11, rel: "2d late", late: 1, t: "Call notes: Meridian Foods", id: 19, c: "Meridian Foods", p: "Meridian Foods rollout", pr: "High", st: ["Not Started", "In progress", "In review"], pc: 0 },
        { k: "r2", day: 11, rel: "2d late", late: 1, t: "Training calendar", id: 16, c: "Acme Corp", p: "Q4 onboarding programme", pr: "High", sp: 1, st: ["Not Started", "In progress", "In review"], pc: 0 },
        { k: "r3", day: 17, rel: "in 4d", t: "Rollout plan for the plants", id: 20, c: "Meridian Foods", p: "Meridian Foods rollout", pr: "High", st: ["In Progress", "In review", "Done"], pc: 40 },
        { k: "r4", day: 17, rel: "in 4d", t: "Feedback survey", id: 17, c: "Acme Corp", p: "Q4 onboarding programme", pr: "Medium", sp: 1, st: ["In Progress", "In review", "Done"], pc: 40 },
        { k: "r5", day: 16, rel: "in 3d", t: "Exit checklist", id: 18, c: "Acme Corp", p: "Q4 onboarding programme", pr: "Low", sp: 1, st: ["In Review", "Done"], pc: 80, rv: 1 },
      ];
      var row = function (r, i) {
        return (
          '<div class="s-row s-in' + (r.late ? " s-late" : "") + '" data-k="' + r.k + '" style="' + d(i, 0.09, 0.25) + '">' + dateBox(r) +
          '<div class="s-ttl"><b>' + r.t + '</b><div class="s-meta">#' + r.id + " · " + r.c + " · " + r.p + " · " + prio(r.pr) + (r.sp ? " · &#10227; Sprint 14" : "") + "</div></div>" +
          stages(r.st) + progress(r.pc) +
          '<div class="s-who"><span class="s-av">A</span>Asha Menon</div>' +
          '<span class="s-go">' + (r.rv ? "Resume Review" : "Resume") + '</span><span class="s-more">More</span></div>'
        );
      };
      return (
        side(topItems("My Tasks").concat([["gap"]], groups("", []))) +
        '<div class="s-mn s-dash">' + topbar("Good evening, Asha!", "You've got 5 tasks to conquer today. Let's make it count!", 1, 1) +
        '<div class="s-card s-filters" style="margin-top:6px"><span class="s-in-f" style="width:350px">' + ico("search") + 'Search tasks or projects...</span><span class="s-in-f s-sel" style="width:256px">Project</span><span class="s-bt s-right">' + ico("filter") + "Filters and Settings</span></div>" +
        '<div style="margin:14px 0 0 2px;font-size:11.5px;letter-spacing:.05em;color:#50545a"><b style="font-size:16px;letter-spacing:0;color:#1e201d;margin-right:14px">My Tasks (5)</b>TOTAL <b>5</b> &nbsp; OVERDUE <b style="color:#b42318">2</b> &nbsp; HIGH <b>3</b> &nbsp; REVIEW <b>1</b></div>' +
        '<div class="s-sec" style="margin-top:42px">OVERDUE <span>2</span></div>' + rows.slice(0, 2).map(row).join("") +
        '<div class="s-sec s-up">UPCOMING <span>3</span></div>' + rows.slice(2).map(function (r, i) { return row(r, i + 2); }).join("") +
        '<div class="s-fab">' + ico("plus") + "Add task</div></div>"
      );
    },
    run: async function (c) {
      await c.wait(1300);
      var row = c.$('[data-k="r1"]');
      var go = row.querySelector(".s-go");
      await c.moveTo(go, 1100);
      await c.click(go);
      go.classList.add("s-run");
      c.timer(go, "", 0);
      c.setStage(row, 1, "s-blue");
      await c.wait(500);
      var live = c.$(".s-live");
      live.classList.add("s-show");
      c.timer(live.querySelector("b"), "", 0);
      await c.wait(700);
      c.toast("Timer started. The hours go straight into your timesheet.");
      await c.moveBy(-260, 120, 900);
      await c.wait(900);
      c.setProgress(row, 10);
      await c.wait(2200);
      c.hideToast();
      await c.wait(1600);
    },
  };

  /* All Tasks: work goes for checking before it counts as done, and a reminder goes out for an overdue task */
  SCREENS.tasks = {
    html: function () {
      var rows = [
        { k: "o1", day: 11, rel: "1d late", late: 1, t: "Call notes: Meridian Foods", id: 19, p: "Meridian Foods rollout", a: "A", st: ["Not Started", "In progress", "In review"], pc: 0 },
        { k: "o2", day: 11, rel: "1d late", late: 1, t: "Training calendar", id: 16, p: "Q4 onboarding programme", a: "A", st: ["Not Started", "In progress", "In review"], pc: 0 },
        { k: "u1", day: 14, rel: "in 2d", t: "Pilot feedback summary", id: 30, p: "Meridian Foods rollout", a: "K", st: ["In Review", "Done"], pc: 80 },
        { k: "u2", day: 16, rel: "in 4d", t: "Risk register", id: 35, p: "Meridian Foods rollout", a: "T", st: ["In Review", "Done"], pc: 80 },
        { k: "u3", day: 17, rel: "in 5d", t: "Rollout plan for the plants", id: 20, p: "Meridian Foods rollout", a: "A", st: ["In Progress", "In review", "Done"], pc: 40 },
        { k: "u4", day: 17, rel: "in 5d", t: "Image optimisation pass", id: 10, p: "Website relaunch", a: "D", st: ["In Progress", "In review", "Done"], pc: 40 },
      ];
      var row = function (r, i) {
        return (
          '<div class="s-row s-in' + (r.late ? " s-late" : "") + '" data-k="' + r.k + '" style="' + d(i, 0.08, 0.2) + '">' + dateBox(r) +
          '<div class="s-ttl"><b>' + r.t + '</b><div class="s-meta">#' + r.id + " · " + r.p + " · " + prio("High") + "</div></div>" +
          '<span class="s-av" style="width:26px;height:26px;line-height:26px">' + r.a + "</span>" + stages(r.st) + progress(r.pc) +
          '<span class="s-view">View</span><span class="s-more">More</span></div>'
        );
      };
      return (
        side(topItems("").concat([["gap"]], groups("Tasks", [["All Tasks", "check", 1], ["Assignments", "list"], ["Unassigned tasks", "folder"], ["Completed tasks", "check"]], 4))) +
        '<div class="s-mn s-tasks">' + topbar("All Tasks", "Browse and filter active tasks on projects in your department.", 1) +
        '<div style="display:flex;justify-content:flex-end;gap:10px;margin-top:2px"><span class="s-bt">Other lists &#9662;</span><span class="s-bt">Report</span><span class="s-bt s-acc">' + ico("upload") + 'Bulk upload</span><span class="s-bt s-fill">' + ico("plus") + "Add task</span></div>" +
        '<div class="s-card s-filters" style="margin-top:12px"><span class="s-in-f" style="width:350px">' + ico("search") + 'Search task or project</span><span class="s-in-f s-sel" style="width:222px">All projects</span><span class="s-in-f s-sel" style="width:222px;margin-left:30px">All assignees</span><span class="s-bt s-right">' + ico("filter") + "More filters</span></div>" +
        '<div class="s-sec" style="margin-top:44px">OVERDUE <span>2</span></div>' + rows.slice(0, 2).map(row).join("") +
        '<div class="s-sec s-up" style="margin-top:28px">UPCOMING <span>8</span></div>' + rows.slice(2).map(function (r, i) { return row(r, i + 2); }).join("") +
        "</div>"
      );
    },
    run: async function (c) {
      await c.wait(1300);
      var row = c.$('[data-k="u1"]');
      var done = row.querySelectorAll(".s-stg .s-ch")[1];
      await c.moveTo(done, 1100);
      await c.click(done);
      c.setStage(row, 1, "s-amb");
      done.textContent = "Waiting for check";
      c.setProgress(row, 100);
      c.toast("Sent to Asha Menon to check. It counts as done once approved.");
      await c.wait(2400);
      c.hideToast();
      var late = c.$('[data-k="o1"]');
      var more = late.querySelector(".s-more");
      await c.moveTo(more, 1000);
      await c.click(more);
      var menu = c.el('<div class="s-menu" style="right:14px;top:62px"><div>Open task</div><div>Send reminder</div><div>Ask to move the due date</div></div>');
      late.style.zIndex = "10";
      late.appendChild(menu);
      await c.wait(500);
      var item = menu.children[1];
      await c.moveTo(item, 600);
      item.classList.add("s-hot");
      await c.wait(250);
      await c.click(item);
      menu.remove();
      late.style.zIndex = "";
      late.querySelector(".s-ttl b").appendChild(c.el('<span class="s-tag">Reminder sent</span>'));
      c.toast("Reminder sent to Asha Menon.");
      await c.moveBy(-200, 140, 900);
      await c.wait(2200);
      c.hideToast();
      await c.wait(1200);
    },
  };

  /* Board: drag a card from In progress to In review */
  SCREENS.boards = {
    html: function () {
      var cols = [
        ["todo", "To do", 4, [["Accessibility review", "Low", "#9 · Not Started · Dev Patel · 24 h · Due 2026-11-14"], ["Pricing page layout", "Medium", "#2 · Not Started · Meera Nair · 25 h · Due 2026-11-17"], ["Analytics events", "Medium", "#28 · Not Started · Isha Rao · 20 h · Due 2026-11-20"], ["Homepage hero and navigation", "Medium", "#38 · Not Started · Nikhil Joshi · 28 h · Due 2026-11-20"]]],
        ["prog", "In progress", 6, [["Image optimisation pass", "High", "#10 · In Progress · Dev Patel · 24 h · Due 2026-11-17", 1], ["Blog template", "Medium", "#26 · In Progress · Isha Rao · 20 h · Due 2026-11-14"], ["Footer links audit", "Low", "#36 · In Progress · Nikhil Joshi · 28 h · Due 2026-11-14"], ["Contact form and spam checks", "Low", "#3 · In Progress · Meera Nair · 25 h · Due 2026-11-20"]]],
        ["rev", "In review", 4, [["Homepage hero and navigation", "Medium", "#1 · In Review · Meera Nair · 25 h · Due 2026-11-14"], ["Redirect map from the old site", "Low", "#27 · In Review · Isha Rao · 20 h · Due 2026-11-15"], ["Launch checklist", "Medium", "#37 · In Review · Nikhil Joshi · 28 h · Due 2026-11-15"]]],
        ["done", "Done", 12, [["Image optimisation pass", "High", "#48 · Completed · Meera Nair · 12 h · Due 2026-11-02"], ["Redirect map from the old site", "High", "#51 · Completed · Dev Patel · 12 h · Due 2026-11-02"], ["Footer links audit", "High", "#54 · Completed · Isha Rao · 12 h · Due 2026-11-02"], ["Pricing page layout", "High", "#63 · Completed · Nikhil Joshi · 12 h · Due 2026-11-02"], ["Accessibility review", "High", "#47 · Completed · Meera Nair · 12 h · Due 2026-11-06"]]],
      ];
      var tone = { High: "s-red", Medium: "s-amb", Low: "" };
      var n = 0;
      var colHtml = cols
        .map(function (col) {
          var isDone = col[0] === "done";
          return (
            '<div class="s-col" data-col="' + col[0] + '"><div class="s-colh">' + col[1] + "<span>" + col[2] + "</span></div>" +
            (isDone ? '<div style="font-size:12.5px;color:#5c6058;margin:-4px 0 10px">Finished in the last 14 days.</div>' : "") +
            '<div class="s-cards">' +
            col[3]
              .map(function (k) {
                return (
                  '<div class="s-kc s-in"' + (k[3] ? ' data-k="drag"' : "") + ' style="' + d(n++, 0.04, 0.3) + '"><div class="s-kt">' + k[0] + '<span class="s-ch ' + tone[k[1]] + '">' + k[1] + "</span></div><p>" + k[2] + "</p>" +
                  (isDone ? "" : '<div class="s-mv">Move to<span class="s-in-f s-sel">Choose...</span></div>') + "</div>"
                );
              })
              .join("") +
            "</div></div>"
          );
        })
        .join("");
      return (
        side(topItems("").concat([["gap"]], groups("Projects", [["Active projects", "folder", 1], ["Closed projects", "folder"], ["Postponed projects", "clock"], ["Project calendar", "cal"], ["Timesheets", "clock"]], 3))) +
        '<div class="s-mn">' +
        '<div class="s-kpis"><div class="s-kpi"><small>Estimated</small><b>351h</b></div><div class="s-kpi"><small>Actual</small><b>214h</b></div><div class="s-kpi"><small>Earned</small><b>180h</b></div><div class="s-kpi"><small>Due</small><b>28-Dec-2026</b></div></div>' +
        '<div class="s-warn">&#9888;&nbsp; Add estimates to every active task.</div>' +
        '<div class="s-tl"><u></u><i></i></div><div class="s-tll"><span>14-Sep-2026</span><span style="margin-left:240px">Today</span><span>28-Dec-2026</span></div>' +
        '<div class="s-tabs"><span>Tasks<small>26</small></span><span class="s-on">Board</span><span>Priority matrix</span><span>Resources<small>5</small></span><span>Departments<small>1</small></span><span>Members<small>5</small></span><span>Actively working<small>0</small></span><span>Overview</span></div>' +
        '<div class="s-bh"><b>Board</b><span>Drag a card, or use its Move to list.</span><span class="s-bt">WIP limits</span></div>' +
        '<div class="s-cols">' + colHtml + "</div></div>"
      );
    },
    run: async function (c) {
      await c.wait(1700);
      var card = c.$('[data-k="drag"]');
      var target = c.$('[data-col="rev"] .s-cards');
      await c.moveTo(card.querySelector(".s-kt"), 1100);
      c.down();
      card.classList.add("s-lift");
      card.style.transform = "rotate(-2deg) scale(1.03)";
      await c.wait(300);
      var ph = c.el('<div class="s-ph"></div>');
      target.insertBefore(ph, target.firstChild);
      var h = card.offsetHeight + 10;
      c.raf(function () { ph.style.height = h + "px"; });
      await c.wait(380);
      var a = c.box(card);
      var b = c.box(ph);
      var dx = b.x - a.x;
      var dy = b.y - a.y;
      card.style.transition = "transform 1.1s cubic-bezier(.55,.05,.25,1), box-shadow .2s";
      card.style.transform = "translate(" + dx + "px," + dy + "px) rotate(2deg) scale(1.03)";
      await c.moveBy(dx, dy, 1100);
      c.up();
      var gap = c.el('<div class="s-ph s-src"></div>');
      gap.style.height = h + "px";
      gap.style.transition = "none";
      card.parentNode.insertBefore(gap, card);
      card.style.transition = "none";
      card.style.transform = "";
      card.classList.remove("s-lift");
      ph.parentNode.replaceChild(card, ph);
      card.classList.remove("s-in");
      card.classList.add("s-drop");
      card.querySelector("p").textContent = "#10 · In Review · Dev Patel · 24 h · Due 2026-11-17";
      c.raf(function () {
        gap.style.transition = "height .35s ease";
        gap.style.height = "0px";
      });
      c.setCount('[data-col="prog"] .s-colh span', 5);
      c.setCount('[data-col="rev"] .s-colh span', 5);
      c.toast("Moved to In review. The reviewer has been notified.");
      await c.moveBy(40, 180, 900);
      await c.wait(2400);
      c.hideToast();
      await c.wait(1200);
    },
  };

  /* Leads: a new enquiry arrives, the response clock runs in working hours, then it is answered */
  var LEADS = [
    ["Riverside Dental", "Dr. Sana Ali", "Requirement Gathering", "Website", "2026-11-06 11:00", "3h 30m", "2026-11-16", "s-blue"],
    ["Atlas Auto Parts", "Joel Mathew", "Proposal Sent", "Referral", "2026-11-04 10:00", "1h 12m", "2026-11-15", "s-blue"],
    ["Greenfield Farms", "Mohan Pillai", "Initial Contact", "Phone", "2026-11-09 14:00", "2h 30m", "2026-11-19", "s-blue"],
    ["Lumen Studios", "Zoya Khan", "Lead Received", "Website", "2026-11-12 13:00", "—", "2026-11-18", ""],
    ["Solace Pharma", "Ritu Bansal", "Lost", "Event", "2026-10-19 12:00", "5h 30m", "2026-11-17", "s-red"],
    ["Pinecrest Realty", "Anil Das", "Follow-up", "Email", "2026-11-02 11:00", "4h 0m", "2026-11-16", "s-amb"],
    ["Orchid Hotels", "Vikram Sethi", "Won", "Website", "2026-10-14 10:00", "1h 0m", "2026-11-15", "s-grn"],
    ["Harbor & Finch Legal", "Nina Fernandes", "Negotiation", "Referral", "2026-10-23 14:00", "3h 0m", "2026-11-19", "s-amb"],
    ["Brightpath Clinics", "Dr. Leena Rao", "Initial Contact", "Event", "2026-11-06 13:00", "0h 30m", "2026-11-18", "s-blue"],
    ["Kestrel Logistics", "Sam Dsouza", "Lead Received", "Website", "2026-11-11 12:00", "—", "2026-11-17", ""],
  ];
  function leadRow(l, extra, style) {
    return (
      '<div class="s-lh s-lr ' + (extra || "") + '"' + (style ? ' style="' + style + '"' : "") + "><span>" + l[0] + "</span><span>" + l[1] +
      '</span><span><span class="s-ch ' + l[7] + '">' + l[2] + "</span></span><span>" + l[3] + "</span><span>" + l[4] + '</span><span class="s-rt">' + l[5] + "</span><span>" + l[6] + "</span></div>"
    );
  }
  SCREENS.leads = {
    html: function () {
      return (
        side(topItems("").concat([["gap"]], groups("Lead Management", [["Leads", "filter", 1], ["Lead access", "user"]], 6))) +
        '<div class="s-mn">' + topbar("Lead Management", "Enquiries from first contact to Won or Lost. Response time counts working hours only.") +
        '<div style="display:flex;justify-content:flex-end"><span class="s-bt s-fill" data-k="new">New lead</span></div>' +
        '<div style="margin:6px 0 0 12px"><div style="font-weight:500;margin-bottom:6px">Status</div><span class="s-in-f s-sel" style="width:356px;border-radius:9px">All statuses</span></div>' +
        '<div class="s-lh s-lhead" style="margin-left:12px"><span>CLIENT</span><span>CONTACT</span><span>STATUS</span><span>SOURCE</span><span>RECEIVED</span><span>RESPONSE TIME</span><span>NEXT FOLLOW-UP</span></div>' +
        '<div class="s-lbody" style="margin-left:12px">' + LEADS.map(function (l, i) { return leadRow(l, "s-in", d(i, 0.06, 0.2)); }).join("") + "</div></div>"
      );
    },
    run: async function (c) {
      await c.wait(1500);
      var body = c.$(".s-lbody");
      var nr = c.el(leadRow(["Banyan Schools", "Priya Shetty", "Lead Received", "Website", "2026-11-13 09:15", "", "2026-11-14", ""], "s-new"));
      var rt = nr.querySelector(".s-rt");
      rt.innerHTML = '<span class="s-wait">0h 00m</span>';
      body.insertBefore(nr, body.firstChild);
      c.toast("New enquiry from Banyan Schools, through the website.");
      var mins = 0;
      c.every(260, function () {
        if (mins < 18) rt.firstChild.textContent = "0h " + String(++mins).padStart(2, "0") + "m";
      });
      await c.wait(1600);
      c.hideToast();
      var st = nr.querySelector(".s-ch");
      await c.moveTo(st, 1100);
      await c.wait(1500);
      await c.click(st);
      var menu = c.el('<div class="s-menu" style="left:336px;top:44px"><div>Initial Contact</div><div>Requirement Gathering</div><div>Proposal Sent</div><div>Lost</div></div>');
      nr.appendChild(menu);
      await c.wait(450);
      await c.moveTo(menu.children[0], 500);
      menu.children[0].classList.add("s-hot");
      await c.wait(250);
      await c.click(menu.children[0]);
      menu.remove();
      c.stopTimers();
      st.textContent = "Initial Contact";
      st.className = "s-ch s-blue";
      rt.innerHTML = '<span class="s-okt">0h 18m</span>';
      nr.appendChild(c.el('<span class="s-tip" style="left:812px;top:46px">Counted in working hours only</span>'));
      await c.moveBy(380, 40, 900);
      await c.wait(2600);
    },
  };

  /* calendars */
  var WEEKS = [
    [26, 27, 28, 29, 30, 31, 1],
    [2, 3, 4, 5, 6, 7, 8],
    [9, 10, 11, 12, 13, 14, 15],
    [16, 17, 18, 19, 20, 21, 22],
  ];
  function calendar(cells, opts) {
    var n = 0;
    return (
      '<div class="s-wd"><span>MON</span><span>TUE</span><span>WED</span><span>THU</span><span>FRI</span><span>SAT</span><span>SUN</span></div>' +
      WEEKS.map(function (wk, w) {
        return (
          '<div class="s-wk"' + (w === 0 ? ' style="min-height:120px"' : "") + ">" +
          wk
            .map(function (day, i) {
              var items = (w > 0 && cells(day, i, w)) || [];
              return (
                '<div class="s-day' + (day === 13 && w === 2 ? " s-today" : "") + '" data-day="' + (w === 0 && day > 20 ? "o" : "") + day + '"><span class="s-dn">' + day + "</span>" +
                items.map(function (it) { return it.replace("%D%", d(n++, opts.step, opts.base)); }).join("") + "</div>"
              );
            })
            .join("") +
          "</div>"
        );
      }).join("")
    );
  }

  /* Timesheets: hours fill in day by day; a click on a day shows who logged what */
  SCREENS.timesheet = {
    html: function () {
      var who = ["Asha", "Dev", "Isha", "Kabir"];
      var cells = function (day, i, w) {
        if (i > 4 || w > 2) return null;
        return who.map(function (k) { return pill(k, null, "s-pop", "%D%"); }).concat(['<span class="s-mo s-pop" style="%D%">+4 more</span>']);
      };
      return (
        side(topItems("").concat([["gap"]], groups("Projects", [["Active projects", "folder"], ["Closed projects", "folder"], ["Postponed projects", "clock"], ["Project calendar", "cal"], ["Timesheets", "clock", 1]], 3))) +
        '<div class="s-mn">' + topbar("Team Timesheets", "Browse and filter timesheets on projects with a department.", 1) +
        '<div style="display:flex;justify-content:flex-end;gap:10px;margin-top:2px"><span class="s-bt s-acc">Start meeting</span><span class="s-bt s-fill">Add timesheet</span><span class="s-bt">Report</span><span class="s-bt">Meeting minutes</span></div>' +
        '<div class="s-card s-filters" style="margin-top:12px"><span class="s-in-f s-sel" style="width:222px">All projects</span><span class="s-in-f s-sel" style="width:222px;margin-left:30px">All members</span><span class="s-bt s-right">' + ico("filter") + "More filters</span></div>" +
        '<div style="margin:14px 0 0">' + legend(["Asha", "Dev", "Isha", "Kabir", "Meera", "Nikhil", "Rahul", "Tara"]) + "</div>" +
        '<div class="s-calbar"><span class="s-bt" style="margin:0">&#8592; Previous</span><span class="s-bt" style="margin:0">Next &#8594;</span><b>November 2026</b><span>Click a day to filter the timesheet list.</span></div>' +
        calendar(cells, { step: 0.035, base: 0.4 }) + "</div>"
      );
    },
    run: async function (c) {
      await c.wait(2600);
      var day = c.$('[data-day="13"]');
      await c.moveTo(day.querySelector(".s-dn"), 1100);
      await c.click(day.querySelector(".s-dn"));
      day.classList.add("s-sel");
      var hrs = [["Asha", 8.5], ["Dev", 7.75], ["Isha", 8], ["Kabir", 6.5], ["Meera", 9], ["Nikhil", 7.5], ["Rahul", 4.25], ["Tara", 7]];
      var total = hrs.reduce(function (s, h) { return s + h[1]; }, 0);
      var fmt = function (h) { return Math.floor(h) + "h " + String(Math.round((h % 1) * 60)).padStart(2, "0") + "m"; };
      var panel = c.el(
        '<div class="s-panel"><div class="s-ph1">Friday 13 November</div><div class="s-ph2">8 people logged ' + fmt(total) + "</div>" +
        hrs.map(function (h, i) { return '<div class="s-hr" style="' + pv(h[0]) + '"><span>' + P[h[0]][0] + '</span><i><u style="width:' + (h[1] / 9) * 100 + "%;" + d(i, 0.07, 0.15) + '"></u></i><b>' + fmt(h[1]) + "</b></div>"; }).join("") + "</div>"
      );
      c.anchor(panel, day, "right");
      await c.moveBy(-190, 120, 900);
      await c.wait(3600);
    },
  };

  /* Team calendar: who is in, then a leave request is approved */
  SCREENS.people = {
    html: function () {
      var plan = {
        2: [["Asha", "Asha Menon — 4 tasks"], ["Rahul", "Rahul Verma — 2 tasks"], ["Meera", "Meera Nair — 2 tasks"]],
        3: [["Asha", "Asha Menon — 2 tasks"], ["Rahul", "Rahul Verma — 2 tasks"], ["Meera", "Meera Nair — 2 tasks"]],
        4: [["Asha", "Asha Menon — 4 tasks"], ["Rahul", "Rahul Verma — 2 tasks"], ["Meera", "Meera Nair — 2 tasks"]],
        5: [["Meera", "Meera Nair — 4 tasks"], ["Dev", "Dev Patel — 4 tasks"], ["Asha", "Asha Menon — 4 tasks"]],
        6: [["Meera", "Meera Nair — 5 tasks"], ["Dev", "Dev Patel — 4 tasks"], ["Asha", "Asha Menon — 3 tasks"]],
        9: [["Meera", "Meera Nair — 7 tasks"], ["Dev", "Dev Patel — 7 tasks"], ["Asha", "Asha Menon — 6 tasks"]],
        10: [["Tara", "Tara Iyer — Sick leave"], ["Meera", "Meera Nair — 6 tasks"], ["Dev", "Dev Patel — 7 tasks"]],
        11: [["Tara", "Tara Iyer — Sick leave"], ["Meera", "Meera Nair — 8 tasks"], ["Dev", "Dev Patel — 7 tasks"]],
        12: [["Meera", "Meera Nair — 9 tasks"], ["Dev", "Dev Patel — 6 tasks"], ["Asha", "Asha Menon — 4 tasks"]],
        13: [["Meera", "Meera Nair — 9 tasks"], ["Dev", "Dev Patel — 7 tasks"], ["Asha", "Asha Menon — 4 tasks"]],
        16: [["Dev", "Dev Patel — Casual leave"], ["Meera", "Meera Nair — 5 tasks"]],
        17: [["Dev", "Dev Patel — Casual leave"], ["Meera", "Meera Nair — 5 tasks"]],
        18: [["Dev", "Dev Patel — Casual leave"], ["Meera", "Meera Nair — 2 tasks"]],
        19: [["Meera", "Meera Nair — 2 tasks"], ["Dev", "Dev Patel — 1 task"]],
        20: [["Isha", "Isha Rao — Earned leave (pending)", "s-pend", "pend"], ["Meera", "Meera Nair — 2 tasks"]],
        22: [["Holiday", "Holiday: Founders' Day"]],
      };
      // capsule colours follow the legend: leave blue, a leave request amber, tasks in the person's colour
      var cells = function (day, i, w) {
        var list = plan[day];
        if (!list) return null;
        var out = list.map(function (e) {
          var k = e[2] ? "Kabir" : /leave/.test(e[1]) ? "Meera" : e[0];
          return '<span class="s-pill s-two s-pop ' + (e[2] || "") + '"' + (e[3] ? ' data-k="' + e[3] + '"' : "") + ' style="' + pv(k) + ';%D%">' + e[1] + "</span>";
        });
        if (w < 3) out.push('<span class="s-mo s-pop" style="%D%">+5 more</span>');
        return out;
      };
      return (
        side(topItems("Team calendar").concat([["gap"]], groups("", []))) +
        '<div class="s-mn">' + topbar("Team calendar", "8 people · Task view. Click capsules to filter · click a day for full details.", 1) +
        '<div class="s-card" style="padding:18px 22px;margin-top:8px"><div style="display:flex;align-items:center"><span class="s-seg"><span class="s-on">Task wise</span><span>Project wise</span></span>' +
        '<span class="s-legend s-right"><span class="s-pill" style="' + pv("Meera") + '">Leave</span><span class="s-pill" style="' + pv("Kabir") + '">Leave request</span><span class="s-pill" style="' + pv("Nikhil") + '">WFH</span><span class="s-pill" style="' + pv("Holiday") + '">Holiday</span><span class="s-pill" style="' + pv("Isha") + '">Tasks</span></span></div>' +
        '<div style="margin-top:12px">' + legend(["Asha", "Dev", "Isha", "Kabir", "Meera", "Nikhil", "Rahul", "Tara"]) + "</div></div>" +
        '<div class="s-calbar"><span class="s-bt">&#8592; Prev</span><span class="s-bt">Next &#8594;</span><b>November 2026</b><span>Click a day for full details.</span></div>' +
        calendar(cells, { step: 0.03, base: 0.35 }) + "</div>"
      );
    },
    run: async function (c) {
      await c.wait(2400);
      var chip = c.$('[data-k="pend"]');
      await c.moveTo(chip, 1100);
      await c.wait(300);
      await c.click(chip);
      var panel = c.el(
        '<div class="s-panel"><div class="s-ph1">Isha Rao · Earned leave</div><div class="s-ph2">Friday 20 November · 1 day · 11 days left this year</div>' +
        '<div style="font-size:13px;color:#3b3f45">2 tasks due that day can move to Nikhil Joshi, who is in.</div>' +
        '<div class="s-acts"><span class="s-bt s-okb">Approve</span><span class="s-bt">Decline</span></div></div>'
      );
      c.anchor(panel, chip, "above");
      await c.wait(700);
      var ok = panel.querySelector(".s-okb");
      await c.moveTo(ok, 800);
      await c.wait(300);
      await c.click(ok);
      panel.remove();
      chip.classList.remove("s-pend");
      chip.style.cssText = pv("Meera");
      chip.textContent = "Isha Rao — Earned leave";
      chip.classList.add("s-pop");
      c.toast("Leave approved and added to the team calendar.");
      await c.moveBy(-220, -60, 900);
      await c.wait(2600);
      c.hideToast();
      await c.wait(800);
    },
  };

  /* Reports: numbers count up, the bars grow, the overloaded person is flagged with a suggestion */
  SCREENS.reports = {
    html: function () {
      var C = { q4: "#4145d8", web: "#3b82c4", mer: "#0f7b7d" };
      var data = [
        ["Meera Nair", [["q4", 70], ["web", 42]]],
        ["Dev Patel", [["q4", 54], ["web", 40]]],
        ["Asha Menon", [["q4", 50], ["mer", 34]]],
        ["Nikhil Joshi", [["web", 63]]],
        ["Rahul Verma", [["q4", 25], ["mer", 37]]],
        ["Kabir Shah", [["mer", 50]]],
        ["Isha Rao", [["web", 45]]],
        ["Tara Iyer", [["mer", 42]]],
      ];
      var bars = data
        .map(function (r, i) {
          var tot = r[1].reduce(function (s, x) { return s + x[1]; }, 0);
          return (
            '<div class="s-br' + (tot > 100 ? " s-over" : "") + '" data-n="' + r[0] + '" style="' + d(i, 0.12, 0.9) + '"><span style="width:' + (tot / 120) * 100 + '%">' +
            r[1].map(function (x) { return '<i style="--c:' + C[x[0]] + ";flex:" + x[1] + '"></i>'; }).join("") + "</span><em>" + tot + "%</em></div>"
          );
        })
        .join("");
      var nav = [["h", "Delivery"], ["i", "Cycle time", "clock"], ["i", "Delivery predictability", "cal"], ["i", "Estimate vs actual", "chart"], ["i", "Change reasons", "note"], ["i", "Rework & quality", "check"], ["i", "Capacity vs demand", "list"], ["i", "Resource allocation", "team", 1, 1], ["h", "People and teams"], ["i", "Team insights", "spark"], ["i", "Team live status", "chart"], ["i", "Online users", "user"], ["i", "Error log", "note"], ["i", "Team work overview", "team"], ["i", "Member report", "user"]];
      return (
        side(nav) +
        '<div class="s-mn">' + topbar("Resource allocation", "Which employee is allocated how much, and on which project, in Nov 2026.") +
        '<div style="display:flex;justify-content:flex-end;gap:10px;margin-top:2px"><span class="s-bt">Download CSV</span><span class="s-bt">Download PDF</span><span class="s-bt">Download Excel</span></div>' +
        '<div class="s-card s-filters" style="margin-top:12px"><span class="s-in-f s-sel" style="width:256px;border-radius:9px">Nov 2026</span><span class="s-in-f s-sel" style="width:256px;border-radius:9px">Full working hours</span><span class="s-in-f s-sel" style="width:256px;border-radius:9px">All clients</span><span class="s-bt s-right">' + ico("filter") + "More filters</span></div>" +
        '<div class="s-rk"><div class="s-card s-in" style="' + d(0, 0, 0.15) + '"><small>PEOPLE</small><b data-count="8">0</b><span>In your scope with an open project</span></div>' +
        '<div class="s-card s-in s-alert" style="' + d(1, 0.08, 0.15) + '"><small>OVER-ALLOCATED</small><b data-count="1">0</b><span>People above 100%</span></div>' +
        '<div class="s-card s-in" style="' + d(2, 0.08, 0.15) + '"><small>UNESTIMATED TASKS</small><b>0</b><span>Open tasks counted as zero hours</span></div>' +
        '<div class="s-card s-in" style="' + d(3, 0.08, 0.15) + '"><small>AVERAGE ALLOCATION</small><b data-count="69" data-suffix="%">0%</b><span>Of 179 working hours</span></div></div>' +
        '<div class="s-card s-sug"><b>Suggestions</b><p class="s-sugp"></p></div>' +
        '<div class="s-card s-chart"><b>Who is working on what (% of Nov 2026 hours)</b>' +
        '<div class="s-lg2"><span style="--c:' + C.q4 + '">Q4 onboarding programme</span><span style="--c:' + C.web + '">Website relaunch</span><span style="--c:' + C.mer + '">Meridian Foods rollout</span></div>' +
        '<div class="s-plot">' + bars + '<div class="s-lim" style="left:83.33%;--d:2.1s"></div><div class="s-ax"><span>0</span><span>20</span><span>40</span><span>60</span><span>80</span><span>100</span><span>120</span></div></div></div></div>'
      );
    },
    run: async function (c) {
      await c.wait(300);
      c.$$("[data-count]").forEach(function (el) { c.countUp(el, +el.getAttribute("data-count"), 1100, el.getAttribute("data-suffix") || ""); });
      await c.wait(2700);
      var over = c.$(".s-br.s-over");
      over.classList.add("s-flag");
      await c.moveTo(over.querySelector("em"), 1100);
      await c.wait(400);
      c.$(".s-sugp").innerHTML = '<span class="s-type">Meera Nair (112%) could hand some of Q4 onboarding programme to Rahul Verma (62%), who is on the same project.</span>';
      await c.moveTo(c.$(".s-sug b"), 1000);
      await c.wait(4200);
    },
  };

  /* ---------- the player ---------- */
  var STOP = {};

  function Player(fig, def) {
    var self = this;
    this.def = def;
    this.stage = document.createElement("div");
    this.stage.className = "s-stage";
    this.stage.setAttribute("aria-hidden", "true");
    this.app = document.createElement("div");
    this.app.className = "s-app";
    this.stage.appendChild(this.app);
    this.visible = false;
    this.userPaused = false;
    this.gen = 0;
    this.started = false;
    this.hiddenAt = 0;
    this.waiters = [];
    this.timers = [];
    fig.appendChild(this.stage);
    fig.classList.add("s-anim");

    // The observer also fires once when it starts, after layout, so there is no first call that would force a layout.
    new ResizeObserver(function (entries) {
      self.stage.style.setProperty("--s", String(entries[entries.length - 1].contentRect.width / W));
    }).observe(this.stage);
    document.addEventListener("visibilitychange", function () {
      self.update();
    });
    this.addToggle(fig);
    // plays only while on screen; coming back after a while (for example to a tour tab) starts the story again
    new IntersectionObserver(
      function (entries) {
        var v = entries[entries.length - 1].isIntersecting;
        if (v && !self.visible && self.hiddenAt && Date.now() - self.hiddenAt > 4000) self.restart();
        if (!v && self.visible) self.hiddenAt = Date.now();
        self.visible = v;
        self.update();
      },
      { threshold: 0.2 },
    ).observe(this.stage);
  }
  Player.prototype.running = function () {
    return this.visible && !this.userPaused && !document.hidden;
  };
  Player.prototype.update = function () {
    var on = this.running();
    this.app.classList.toggle("s-paused", !on);
    if (on) {
      var w = this.waiters;
      this.waiters = [];
      w.forEach(function (f) { f(); });
      if (!this.started) {
        this.started = true;
        this.loop();
      }
    }
  };
  Player.prototype.restart = function () {
    this.gen++;
    this.stopTimers();
    var w = this.waiters;
    this.waiters = [];
    w.forEach(function (f) { f(); });
    if (this.started) this.loop();
  };
  Player.prototype.addToggle = function (fig) {
    var bar = fig.closest(".frame") && fig.closest(".frame").querySelector(".bar");
    if (!bar) return;
    var self = this;
    var b = document.createElement("button");
    b.type = "button";
    b.className = "s-toggle";
    var paint = function () {
      b.setAttribute("aria-label", self.userPaused ? "Play the animation" : "Pause the animation");
      b.setAttribute("aria-pressed", self.userPaused ? "true" : "false");
      b.innerHTML = self.userPaused
        ? '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 1l7 4-7 4z"/></svg>'
        : '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 1h2v8H2zM6 1h2v8H6z"/></svg>';
    };
    b.addEventListener("click", function () {
      self.userPaused = !self.userPaused;
      paint();
      self.update();
    });
    paint();
    bar.appendChild(b);
  };
  Player.prototype.stopTimers = function () {
    this.timers.forEach(clearInterval);
    this.timers = [];
  };

  /* time that only passes while the screen is playing; throws STOP when the screen restarts */
  Player.prototype.gate = function (gen) {
    var self = this;
    if (gen !== this.gen) return Promise.reject(STOP);
    if (this.running()) return Promise.resolve();
    return new Promise(function (r) { self.waiters.push(r); }).then(function () { return self.gate(gen); });
  };
  Player.prototype.wait = async function (gen, ms) {
    var left = ms;
    while (left > 0) {
      await this.gate(gen);
      var step = Math.min(left, 100);
      await new Promise(function (r) { setTimeout(r, step); });
      left -= step;
    }
    await this.gate(gen);
  };

  Player.prototype.loop = async function () {
    var gen = this.gen;
    var app = this.app;
    try {
      for (;;) {
        this.stopTimers();
        app.innerHTML = this.def.html();
        var c = this.tools(gen);
        app.classList.remove("s-out");
        await this.def.run(c);
        app.classList.add("s-out");
        await this.wait(gen, 500);
      }
    } catch (e) {
      if (e !== STOP) {
        // a broken screen falls back to the screenshot rather than showing half a scene
        this.stage.parentNode.classList.remove("s-anim");
        this.stage.remove();
        if (window.console) console.error(e);
      }
    }
  };

  Player.prototype.tools = function (gen) {
    var self = this;
    var app = this.app;
    var cur = document.createElement("div");
    cur.className = "s-cur";
    cur.innerHTML = '<svg viewBox="0 0 24 24"><path d="M5 3l14 8.5-6.2 1.3 3.6 6.6-2.6 1.4-3.6-6.6L5.5 18.5z"/></svg>';
    app.appendChild(cur);
    var at = { x: 1300, y: 960 };
    var place = function (ms) {
      cur.style.transitionDuration = ms + "ms";
      cur.style.transform = "translate(" + at.x + "px," + at.y + "px)";
    };
    place(0);
    var toastEl = null;
    var scale = function () {
      return app.getBoundingClientRect().width / W || 1;
    };
    var c = {
      $: function (s) { return app.querySelector(s); },
      $$: function (s) { return Array.prototype.slice.call(app.querySelectorAll(s)); },
      el: function (html) {
        var t = document.createElement("div");
        t.innerHTML = html;
        return t.firstChild;
      },
      /* place a popover inside the main column, beside or above an element */
      anchor: function (panel, el, where) {
        var mn = app.querySelector(".s-mn");
        mn.appendChild(panel);
        var b = c.box(el);
        var m = c.box(mn);
        var p = { w: panel.offsetWidth, h: panel.offsetHeight }; // layout size, not the popping-in size
        var x = where === "right" ? b.x + b.w + 10 : b.x + b.w / 2 - p.w / 2;
        var y = where === "right" ? b.y : b.y - p.h - 12;
        x = Math.max(m.x + 8, Math.min(x, m.x + m.w - p.w - 8));
        y = Math.max(8, Math.min(y, 900 - p.h - 8));
        panel.style.left = x - m.x + "px";
        panel.style.top = y - m.y + "px";
      },
      raf: function (f) { requestAnimationFrame(function () { requestAnimationFrame(f); }); },
      wait: function (ms) { return self.wait(gen, ms); },
      box: function (el) {
        var a = app.getBoundingClientRect();
        var r = el.getBoundingClientRect();
        var s = scale();
        return { x: (r.left - a.left) / s, y: (r.top - a.top) / s, w: r.width / s, h: r.height / s };
      },
      moveTo: async function (el, ms) {
        var b = c.box(el);
        cur.classList.add("s-show");
        at = { x: b.x + Math.min(b.w / 2, 40), y: b.y + b.h / 2 };
        place(ms);
        await c.wait(ms);
      },
      moveBy: async function (dx, dy, ms) {
        at = { x: at.x + dx, y: at.y + dy };
        place(ms);
        await c.wait(ms);
      },
      down: function () { cur.classList.add("s-down"); },
      up: function () { cur.classList.remove("s-down"); },
      click: async function (el) {
        c.down();
        var ring = document.createElement("div");
        ring.className = "s-ring";
        ring.style.left = at.x + "px";
        ring.style.top = at.y + "px";
        app.appendChild(ring);
        if (el) el.classList.add("s-press");
        await c.wait(180);
        c.up();
        if (el) el.classList.remove("s-press");
        await c.wait(120);
        ring.remove();
      },
      toast: function (text) {
        if (toastEl) toastEl.remove();
        toastEl = document.createElement("div");
        toastEl.className = "s-toast";
        toastEl.textContent = text;
        (app.querySelector(".s-mn") || app).appendChild(toastEl);
        var t = toastEl;
        c.raf(function () { t.classList.add("s-show"); });
      },
      hideToast: function () {
        if (toastEl) toastEl.classList.remove("s-show");
      },
      every: function (ms, f) {
        self.timers.push(setInterval(function () { if (self.running()) f(); }, ms));
      },
      stopTimers: function () { self.stopTimers(); },
      timer: function (el, prefix, start) {
        var s = start;
        var paint = function () {
          el.textContent = prefix + String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
        };
        paint();
        c.every(1000, function () { s++; paint(); });
      },
      setStage: function (row, i, tone) {
        row.querySelectorAll(".s-stg .s-ch").forEach(function (ch, j) {
          ch.className = "s-ch" + (j === i ? " " + tone : "");
        });
      },
      setProgress: function (row, n) {
        row.querySelector(".s-pg u").style.width = n + "%";
        c.countUp(row.querySelector(".s-pg b"), n, 900, "%", parseInt(row.querySelector(".s-pg b").textContent, 10) || 0);
      },
      setCount: function (sel, n) {
        var el = app.querySelector(sel);
        el.textContent = n;
        el.classList.remove("s-bump");
        c.raf(function () { el.classList.add("s-bump"); });
      },
      countUp: function (el, to, ms, suffix, from) {
        var f = from || 0;
        var t0 = performance.now();
        var tick = function (now) {
          var p = Math.min(1, (now - t0) / ms);
          el.textContent = Math.round(f + (to - f) * (1 - Math.pow(1 - p, 3))) + (suffix || "");
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      },
    };
    return c;
  };

  document.querySelectorAll("figure.shot[data-screen]").forEach(function (fig) {
    var def = SCREENS[fig.getAttribute("data-screen")];
    // kept on the figure so another script (the home page hero) can start the story again
    if (def) fig.screenPlayer = new Player(fig, def);
  });
})();
