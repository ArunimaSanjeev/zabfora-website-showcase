/* Zabfora Technologies - renders News & Achievements from data/announcements.json (managed in /admin) */
(function () {
  "use strict";
  var hosts = [].slice.call(document.querySelectorAll("[data-news]"));
  if (!hosts.length) return;
  var root = hosts[0].getAttribute("data-root") || "";
  var seedEl = document.getElementById("news-seed");

  function seed() { try { return JSON.parse(seedEl.textContent).items || []; } catch (e) { return []; } }
  function fmt(d) {
    var t = new Date(d + "T00:00:00");
    return isNaN(t) ? d : t.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function safeUrl(u) { return /^https?:\/\//i.test(u || "") ? u : ""; }

  function card(it, i, short) {
    var a = el("article", "card news"); a.id = "n-" + it.id;
    a.setAttribute("data-reveal", ["left", "up", "right"][i % 3]); a.setAttribute("data-delay", String((i % 3) * 90));
    if (it.image && /^uploads\/[A-Za-z0-9._-]+$/.test(it.image)) {
      var im = el("img", "news-img"); im.src = root + it.image; im.alt = it.title; im.loading = "lazy"; a.appendChild(im);
    }
    var meta = el("div", "news-meta");
    meta.appendChild(el("span", "badge " + (it.type === "achievement" ? "ach" : "ann"), it.type === "achievement" ? "Achievement" : "Announcement"));
    if (it.pinned) meta.appendChild(el("span", "badge pin", "Pinned"));
    var t = el("time", null, fmt(it.date)); t.setAttribute("datetime", it.date); meta.appendChild(t);
    a.appendChild(meta);
    a.appendChild(el("h3", null, it.title));
    var txt = it.text || "";
    if (short && txt.length > 170) txt = txt.slice(0, 167).replace(/\s+\S*$/, "") + "...";
    a.appendChild(el("p", "news-text", txt));
    var link = safeUrl(it.link);
    if (link) { var l = el("a", "more", "Read more"); l.href = link; l.target = "_blank"; l.rel = "noopener"; a.appendChild(l); }
    else if (short) { var m = el("a", "more", "See all updates"); m.href = root + "news.html#n-" + it.id; a.appendChild(m); }
    return a;
  }

  function render(host, items, filter) {
    var limit = parseInt(host.getAttribute("data-limit") || "0", 10), short = !!limit;
    var list = items.filter(function (x) { return !filter || filter === "all" || x.type === filter; });
    if (limit) list = list.slice(0, limit);
    host.textContent = "";
    if (!list.length) {
      var section = host.closest("[data-hide-empty]");
      if (section) { section.hidden = true; return; }
      host.appendChild(el("p", "news-empty", "No updates in this category yet. Please check back soon."));
      return;
    }
    list.forEach(function (it, i) { host.appendChild(card(it, i, short)); });
    if (window.zabReveal) window.zabReveal(host.querySelectorAll("[data-reveal]"));
  }

  function start(items) {
    hosts.forEach(function (h) {
      render(h, items, "all");
      var bar = document.querySelector("[data-news-filter]");
      if (bar && h.hasAttribute("data-filterable") && !bar.__bound) {
        bar.__bound = true;
        bar.addEventListener("click", function (e) {
          var b = e.target.closest("button[data-f]"); if (!b) return;
          [].forEach.call(bar.querySelectorAll("button"), function (x) { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
          render(h, items, b.getAttribute("data-f"));
        });
      }
      if (location.hash && h.hasAttribute("data-filterable")) {
        var t = document.getElementById(location.hash.slice(1)); if (t) setTimeout(function () { t.scrollIntoView({ behavior: "smooth", block: "center" }); }, 400);
      }
    });
  }

  fetch(root + "data/announcements.json?v=" + Date.now(), { cache: "no-store" })
    .then(function (r) { if (!r.ok) throw 0; return r.json(); })
    .then(function (d) { start(Array.isArray(d.items) ? d.items : []); })
    .catch(function () { start(seed()); });
})();
