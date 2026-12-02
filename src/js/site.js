/* global document */
(function () {
  "use strict";
  document.documentElement.classList.add("js");

  /* analytics events: count clicks on the free-trial buttons and the contact links (no-op if the analytics script is off) */
  window.plausible =
    window.plausible ||
    function () {
      (window.plausible.q = window.plausible.q || []).push(arguments);
    };
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a");
    if (!a) return;
    var href = a.getAttribute("href") || "";
    if (a.hasAttribute("data-trial")) window.plausible("Trial click");
    else if (a.hasAttribute("data-demo")) window.plausible("Demo click");
    else if (/^\/contact\/?/.test(href)) window.plausible("Contact click");
  });

  /* mobile menu */
  var burger = document.querySelector(".burger");
  var menu = document.getElementById("menu");
  if (burger && menu) {
    var close = function () {
      menu.classList.remove("open");
      burger.setAttribute("aria-expanded", "false");
    };
    burger.addEventListener("click", function () {
      var open = menu.classList.toggle("open");
      burger.setAttribute("aria-expanded", open ? "true" : "false");
    });
    menu.addEventListener("click", function (e) {
      if (e.target.closest("a")) close();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && menu.classList.contains("open")) {
        close();
        burger.focus();
      }
    });
  }

  /* screenshots: when a file is missing, show a clearly marked placeholder instead of a broken image */
  function pending(img) {
    var fig = img.closest("figure.shot");
    if (!fig || fig.querySelector(".pendingbox")) return;
    var box = document.createElement("div");
    box.className = "pendingbox";
    box.innerHTML = "<div><b></b>Product screenshot goes here</div>";
    box.querySelector("b").textContent = img.getAttribute("data-name") || "Screenshot";
    img.replaceWith(box);
  }
  document.querySelectorAll("figure.shot img").forEach(function (img) {
    if (img.complete && img.naturalWidth === 0) pending(img);
    img.addEventListener("error", function () {
      pending(img);
    });
  });

  /* product tour tabs (all panels stay visible without JavaScript) */
  var tabs = document.getElementById("tabs");
  if (tabs) {
    var panels = Array.prototype.slice.call(document.querySelectorAll("[data-panel]"));
    var buttons = [];
    var pick = function (i) {
      panels.forEach(function (p, j) {
        p.hidden = j !== i;
      });
      buttons.forEach(function (b, j) {
        b.setAttribute("aria-selected", j === i ? "true" : "false");
        b.tabIndex = j === i ? 0 : -1;
      });
    };
    panels.forEach(function (p, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.id = "tab-" + i;
      b.setAttribute("role", "tab");
      b.setAttribute("aria-controls", "panel-" + i);
      b.textContent = p.getAttribute("data-panel");
      p.id = "panel-" + i;
      p.setAttribute("role", "tabpanel");
      p.setAttribute("aria-labelledby", b.id);
      p.tabIndex = 0;
      b.addEventListener("click", function () {
        pick(i);
      });
      b.addEventListener("keydown", function (e) {
        var keys = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: panels.length - 1 };
        if (!(e.key in keys)) return;
        e.preventDefault();
        var n = (keys[e.key] + panels.length) % panels.length;
        pick(n);
        buttons[n].focus();
      });
      tabs.appendChild(b);
      buttons.push(b);
    });
    pick(0);
  }

  /* cost calculator: the visitor's own figures, worked out in the page (hidden without JavaScript) */
  var calc = document.getElementById("calc");
  var update = function () {};
  if (calc) {
    var field = function (id) {
      return document.getElementById(id);
    };
    var people = field("c-people");
    var hours = field("c-hours");
    var rate = field("c-rate");
    var cost = field("c-cost");
    var time = field("c-time");
    var num = function (input) {
      var v = parseFloat(input.value);
      return isFinite(v) && v > 0 ? v : 0;
    };
    update = function () {
      var cur = currency();
      var monthlyHours = (num(people) * num(hours) * 52) / 12;
      var whole = function (n) {
        return Math.round(n).toLocaleString(cur.locale);
      };
      try {
        cost.textContent = new Intl.NumberFormat(cur.locale, {
          style: "currency",
          currency: cur.code,
          maximumFractionDigits: 0,
        }).format(monthlyHours * num(rate));
      } catch (e) {
        cost.textContent = cur.symbol + whole(monthlyHours * num(rate));
      }
      time.textContent =
        whole(monthlyHours) + " working hours a month, about " + whole(monthlyHours / 8) + " working days";
    };
    [people, hours, rate].forEach(function (input) {
      input.addEventListener("input", update);
    });
    calc.hidden = false;
  }

  /* currency and billing period: prices are in the page once per currency and period; show the visitor's one */
  var pickers = document.querySelectorAll(".curpick[data-default]");
  var period = "monthly";
  var STORE = "hycros-currency";
  var options = {};
  var fallback = "";
  if (pickers.length) {
    fallback = pickers[0].getAttribute("data-default");
    Array.prototype.forEach.call(pickers[0].querySelectorAll("[data-pick]"), function (b) {
      var code = b.getAttribute("data-pick");
      options[code] = {
        code: code,
        symbol: b.getAttribute("data-symbol"),
        locale: b.getAttribute("data-locale"),
        rate: b.getAttribute("data-rate"),
      };
    });
  }
  var chosen = "";
  // A visitor's earlier choice wins; otherwise their time zone decides, and everyone else gets the default.
  var guess = function () {
    try {
      var saved = localStorage.getItem(STORE);
      if (saved && options[saved]) return saved;
    } catch (e) {}
    try {
      var zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
      if (/^Asia\/(Kolkata|Calcutta)$/.test(zone) && options.INR) return "INR";
      if (/^Europe\/(London|Belfast|Jersey|Guernsey|Isle_of_Man)$/.test(zone) && options.GBP) return "GBP";
    } catch (e) {}
    return fallback;
  };
  function currency() {
    return options[chosen] || options[fallback] || { code: "USD", symbol: "$", locale: "en-US", rate: "" };
  }
  // The sign-up links carry the visitor's currency and period, and a plan button its plan (data-plan), so the app
  // offers the same choice when the trial ends. The address the build put in stays the base.
  var linkTrials = function (code) {
    Array.prototype.forEach.call(document.querySelectorAll("a[data-trial]"), function (a) {
      var base = a.getAttribute("data-base") || a.getAttribute("href") || "";
      a.setAttribute("data-base", base);
      try {
        var url = new URL(base, window.location.href);
        var plan = a.getAttribute("data-plan");
        if (plan) url.searchParams.set("plan", plan);
        url.searchParams.set("currency", code);
        url.searchParams.set("interval", period === "yearly" ? "year" : "month");
        a.setAttribute("href", url.toString());
      } catch (e) {}
    });
  };
  var apply = function (code) {
    var before = currency();
    chosen = code;
    var cur = currency();
    Array.prototype.forEach.call(document.querySelectorAll("[data-price-cur], [data-period]"), function (el) {
      var c = el.getAttribute("data-price-cur");
      var p = el.getAttribute("data-period");
      el.hidden = (c !== null && c !== cur.code) || (p !== null && p !== period);
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-period-pick]"), function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-period-pick") === period));
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-cur-symbol]"), function (el) {
      el.textContent = cur.symbol;
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-pick]"), function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-pick") === cur.code));
    });
    linkTrials(cur.code);
    // Swap the example hourly rate too, unless the visitor typed their own.
    if (rate && rate.value === before.rate) rate.value = cur.rate;
    update();
  };
  if (pickers.length) {
    Array.prototype.forEach.call(pickers, function (picker) {
      picker.hidden = false;
      picker.addEventListener("click", function (e) {
        var b = e.target.closest("[data-pick]");
        if (!b) return;
        var code = b.getAttribute("data-pick");
        try {
          localStorage.setItem(STORE, code);
        } catch (err) {}
        apply(code);
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-period-pick]"), function (b) {
      b.parentNode.hidden = false;
      b.addEventListener("click", function () {
        period = b.getAttribute("data-period-pick");
        apply(chosen);
      });
    });
    chosen = fallback;
    apply(guess());
  } else {
    update();
  }

  /* Night shift motion: blocks fade and rise in as they reach the screen, and the big numbers count up.
     Only with IntersectionObserver and without reduce motion, so nothing is ever left hidden. */
  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!calm && "IntersectionObserver" in window) {
    var sel = ".band .eyebrow, .band .h2, .band > .wrap > .lede, .card, .plan, .compare .col, .statrow > div, .tour .scene, .split2 > *, .secpanel, .final, .client, .day, .step, details, .pagehead + .band .wrap > *";
    var items = Array.prototype.filter.call(document.querySelectorAll(sel), function (el) {
      return !el.closest(".hero, .chaos, .reveal");
    });
    var countUp = function (el) {
      var m = /^(d+)(.*)$/.exec(el.textContent.trim());
      if (!m) return;
      var to = +m[1], rest = m[2], t0 = 0;
      var step = function (now) {
        t0 = t0 || now;
        var k = Math.min(1, (now - t0) / 1100);
        el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))) + rest;
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          e.target.classList.add("in");
          var dt = e.target.querySelector && e.target.querySelector("dt");
          if (dt && e.target.parentNode.classList.contains("statrow")) countUp(dt);
          io.unobserve(e.target);
        });
      },
      { rootMargin: "0px 0px -8% 0px" }
    );
    // anything already on screen at load stays put; only what is further down animates in. All positions are read
    // before any class is added, so the page is laid out once.
    var vh = window.innerHeight;
    var below = items.filter(function (el) { return el.getBoundingClientRect().top >= vh; });
    below.forEach(function (el) {
      // cards in one row arrive one after another
      var sibs = Array.prototype.filter.call(el.parentNode.children, function (c) { return items.indexOf(c) >= 0; });
      el.style.setProperty("--rd", Math.min(4, sibs.indexOf(el)) * 90 + "ms");
      el.classList.add("reveal");
      io.observe(el);
    });
  }
})();

/* Contact form: sends to /api/contact (contact-mail.mjs, which emails support) and shows the answer in place.
   Without JavaScript the form posts normally and the server redirects back with ?sent=1 or ?error=1. */
(function () {
  var form = document.querySelector("form[data-contact]");
  if (!form) return;
  var status = form.querySelector(".form-status");
  var button = form.querySelector("button[type=submit]");
  var stamp = form.querySelector("input[name=t]");
  if (stamp) stamp.value = String(Date.now());
  function show(ok, text) {
    status.hidden = false;
    status.className = "form-status " + (ok ? "ok" : "bad");
    status.textContent = text;
  }
  var q = new URLSearchParams(location.search);
  if (q.has("sent")) show(true, "Thanks, your message has reached us. Our team will contact you within 24 to 48 hours.");
  else if (q.has("error")) show(false, "Sorry, the message could not be sent. Please try again or email us.");
  form.addEventListener("submit", function (e) {
    if (!window.fetch) return;
    e.preventDefault();
    var data = {};
    new FormData(form).forEach(function (v, k) {
      data[k] = v;
    });
    button.disabled = true;
    button.textContent = "Sending…";
    status.hidden = true;
    fetch(form.getAttribute("action"), {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(data),
    })
      .then(function (r) {
        return r.json().catch(function () {
          return { ok: false, message: "Sorry, the message could not be sent. Please try again or email us." };
        });
      })
      .then(function (a) {
        show(a.ok, a.message);
        if (a.ok) {
          form.reset();
          if (window.plausible) window.plausible("Contact sent");
        }
      })
      .catch(function () {
        show(false, "Sorry, the message could not be sent. Please check your connection and try again.");
      })
      .then(function () {
        button.disabled = false;
        button.textContent = "Send message";
        if (stamp) stamp.value = String(Date.now() - 5000);
      });
  });
})();
