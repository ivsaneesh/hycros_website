/* The feature showcase on /features/ (see features.css). Reads the grouped list the build writes
   (.fgroup[data-hue][data-scene] > .fs-icon + h2 + .fintro + .flist > li) and turns it into:
   - a row of group tabs, each with a count of the features the visitor needs
   - one group at a time: a small animated illustration beside its features
   - an "I need this" button on every feature, collected in a bar at the bottom with the price and the trial button
   Without JavaScript the page stays the plain grouped list. */
(function () {
  var root = document.querySelector("[data-showcase]");
  if (!root) return;
  root.classList.add("js");

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var KEY = "hycros-needs";

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  // The features the visitor needs, by title.
  var picks = [];
  try {
    picks = JSON.parse(localStorage.getItem(KEY) || "[]");
    if (!Array.isArray(picks)) picks = [];
  } catch (e) {}
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(picks));
    } catch (e) {}
  }

  // ---------- Groups and tabs ----------
  var tabs = el("nav", "fs-tabs");
  tabs.setAttribute("aria-label", "Feature groups");
  var all = [];

  var groups = [].slice.call(root.querySelectorAll(".fgroup")).map(function (sec) {
    var g = { el: sec, id: sec.id, heading: sec.querySelector("h2").textContent, hue: sec.getAttribute("data-hue") || "238" };
    var iconEl = sec.querySelector(".fs-icon");
    var icon = iconEl ? iconEl.innerHTML : "";
    sec.style.setProperty("--h", g.hue);

    // An animated illustration of the group beside its features (decorative: the list says it all in words).
    var media = el("div", "fs-media");
    media.setAttribute("data-scene", sec.getAttribute("data-scene") || "");
    if (window.hycrosScene) window.hycrosScene(media);
    var row = el("div", "fs-row");
    var ul = sec.querySelector(".flist");
    sec.insertBefore(row, ul);
    row.appendChild(media);
    row.appendChild(ul);

    // "I need this" on every feature.
    g.items = [].slice.call(ul.querySelectorAll("li")).map(function (li) {
      var it = { li: li, g: g, title: li.querySelector("b").textContent };
      var b = el("button", "fs-add");
      b.type = "button";
      b.addEventListener("click", function () {
        toggle(it);
      });
      li.appendChild(b);
      it.btn = b;
      all.push(it);
      return it;
    });

    var t = el("button", "fs-tab");
    t.type = "button";
    t.style.setProperty("--h", g.hue);
    var i = el("i");
    i.innerHTML = icon;
    i.setAttribute("aria-hidden", "true");
    t.appendChild(i);
    t.appendChild(document.createTextNode(g.heading));
    g.badge = el("span", "fs-n");
    t.appendChild(g.badge);
    t.addEventListener("click", function () {
      open(g, true);
    });
    tabs.appendChild(t);
    g.tab = t;
    return g;
  });
  if (!groups.length) return;
  root.insertBefore(tabs, root.firstChild);

  function open(g, byUser) {
    groups.forEach(function (x) {
      x.el.hidden = x !== g;
      x.tab.setAttribute("aria-pressed", String(x === g));
    });
    if (byUser) {
      if (!reduce) {
        g.el.classList.remove("in");
        void g.el.offsetWidth;
        g.el.classList.add("in");
      }
      g.tab.scrollIntoView({ block: "nearest", inline: "center", behavior: reduce ? "auto" : "smooth" });
      try {
        history.replaceState(null, "", "#" + g.id);
      } catch (e) {}
    }
  }

  // ---------- The bar at the bottom ----------
  var bar = el("div", "fs-bar");
  bar.setAttribute("role", "region");
  bar.setAttribute("aria-label", "Features you need");
  var count = el("b", "fs-count", "0");
  var text = el("div", "fs-text");
  var line1 = el("b");
  var line2 = el("span");
  text.appendChild(line1);
  text.appendChild(line2);
  var go = el("a", "fs-go");
  bar.appendChild(count);
  bar.appendChild(text);
  bar.appendChild(go);
  document.body.appendChild(bar);
  var priceEl = document.getElementById("fs-price");
  var cta = document.querySelector(".fs-end a");

  function render() {
    all.forEach(function (it) {
      var on = picks.indexOf(it.title) !== -1;
      it.li.classList.toggle("need", on);
      it.btn.textContent = on ? "✓ Added" : "+ I need this";
      it.btn.setAttribute("aria-pressed", String(on));
      it.btn.setAttribute("aria-label", (on ? "Remove " : "I need ") + it.title);
    });
    groups.forEach(function (g) {
      var n = g.items.filter(function (it) {
        return picks.indexOf(it.title) !== -1;
      }).length;
      g.badge.textContent = n || "";
      g.tab.classList.toggle("has", n > 0);
    });
    var n = picks.length;
    count.textContent = n;
    line1.textContent = n === 1 ? "1 feature your team needs" : n + " features your team needs";
    line2.innerHTML = "All included, from <b></b> per person a month";
    line2.querySelector("b").innerHTML = priceEl ? priceEl.innerHTML : "";
    if (cta) {
      go.href = cta.getAttribute("href");
      go.textContent = cta.textContent.trim() + " →";
    }
    bar.classList.toggle("up", n > 0);
    document.body.classList.toggle("fs-on", n > 0);
  }

  function toggle(it) {
    var i = picks.indexOf(it.title);
    if (i === -1) picks.push(it.title);
    else picks.splice(i, 1);
    save();
    var first = i === -1 && picks.length === 1;
    render();
    if (i === -1) fly(it, first);
  }

  // A small green chip flies from the button into the bar, which gives a little bump.
  function fly(it, first) {
    if (reduce || !document.body.animate) return;
    var a = it.btn.getBoundingClientRect();
    var chip = el("span", "fs-fly", "✓ " + it.title);
    chip.style.left = a.left + "px";
    chip.style.top = a.top + "px";
    document.body.appendChild(chip);
    setTimeout(
      function () {
        var b = count.getBoundingClientRect();
        var dx = b.left - a.left;
        var dy = b.top - a.top;
        chip.animate(
          [
            { transform: "translate(0,0) scale(1)", opacity: 1 },
            { transform: "translate(" + dx + "px," + dy + "px) scale(0.3)", opacity: 0.3 },
          ],
          { duration: 600, easing: "cubic-bezier(.5,0,.4,1)" }
        ).onfinish = function () {
          chip.remove();
          bar.classList.remove("bump");
          void bar.offsetWidth;
          bar.classList.add("bump");
        };
      },
      first ? 350 : 0
    );
  }

  render();
  var hash = location.hash.slice(1);
  open(
    groups.filter(function (g) {
      return g.id === hash;
    })[0] || groups[0],
    false
  );
})();
