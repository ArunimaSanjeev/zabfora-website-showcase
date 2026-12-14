/* Zabfora Technologies — interactions (no dependencies) */
(function () {
  "use strict";
  var doc = document, root = doc.documentElement;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };
  var cfg = window.ZABFORA || {};

  /* ---------- navbar, progress bar, mobile menu ---------- */
  var nav = $(".nav"), bar = $(".progress");
  function onScroll() {
    var y = window.scrollY || root.scrollTop;
    if (nav) nav.classList.toggle("scrolled", y > 30);
    if (bar) {
      var h = root.scrollHeight - window.innerHeight;
      bar.style.transform = "scaleX(" + (h > 0 ? Math.min(1, y / h) : 0) + ")";
    }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  var burger = $(".burger");
  if (burger && nav) {
    burger.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      burger.setAttribute("aria-expanded", open ? "true" : "false");
    });
    $$(".menu a").forEach(function (a) { a.addEventListener("click", function () { nav.classList.remove("open"); }); });
  }

  /* ---------- scroll reveal: boxes fly in from left / right / top / bottom ---------- */
  var revealEls = $$("[data-reveal]");
  function show(el) {
    el.classList.add("in");
    var d = parseInt(el.getAttribute("data-delay") || "0", 10);
    setTimeout(function () { el.classList.add("done"); }, 1100 + d);
  }
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { show(e.target); io.unobserve(e.target); }
      });
    }, { threshold: 0.14, rootMargin: "0px 0px -6% 0px" });
    var watch = function (el) {
      var d = el.getAttribute("data-delay");
      if (d) el.style.setProperty("--d", d + "ms");
      io.observe(el);
    };
    revealEls.forEach(watch);
    window.zabReveal = function (list) { [].forEach.call(list, watch); };
  } else {
    revealEls.forEach(function (el) { el.classList.add("in", "done"); });
    window.zabReveal = function (list) { [].forEach.call(list, function (el) { el.classList.add("in", "done"); }); };
  }

  /* ---------- animated counters ---------- */
  var counters = $$("[data-count]");
  if (counters.length && "IntersectionObserver" in window) {
    var co = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        co.unobserve(e.target);
        var el = e.target, end = parseFloat(el.getAttribute("data-count")), suf = el.getAttribute("data-suffix") || "";
        if (reduce) { el.textContent = end + suf; return; }
        var t0 = null, dur = 1600;
        (function tick(t) {
          if (t0 === null) t0 = t;
          var p = Math.min(1, (t - t0) / dur), eased = 1 - Math.pow(1 - p, 3);
          el.textContent = Math.round(end * eased) + suf;
          if (p < 1) requestAnimationFrame(tick);
        })(performance.now());
      });
    }, { threshold: 0.6 });
    counters.forEach(function (c) { co.observe(c); });
  }

  /* ---------- hero typewriter ---------- */
  var tw = $("[data-typewriter]");
  if (tw && !reduce) {
    var words = tw.getAttribute("data-typewriter").split("|"), wi = 0, ci = 0, del = false;
    var out = $(".tw-text", tw);
    (function type() {
      var w = words[wi];
      out.textContent = w.slice(0, ci);
      var delay = del ? 35 : 80;
      if (!del && ci === w.length) { del = true; delay = 1400; }
      else if (del && ci === 0) { del = false; wi = (wi + 1) % words.length; delay = 350; }
      else ci += del ? -1 : 1;
      setTimeout(type, delay);
    })();
  }

  /* ---------- card spotlight + 3D tilt ---------- */
  if (!reduce && window.matchMedia("(hover:hover)").matches) {
    $$(".card").forEach(function (c) {
      c.addEventListener("pointermove", function (e) {
        var r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
        c.style.setProperty("--mx", x + "px");
        c.style.setProperty("--my", y + "px");
        if (c.classList.contains("done") || !c.hasAttribute("data-reveal")) {
          c.style.transform = "perspective(900px) rotateX(" + (((y / r.height) - 0.5) * -7).toFixed(2) + "deg) rotateY(" + (((x / r.width) - 0.5) * 7).toFixed(2) + "deg) translateY(-5px)";
        }
      });
      c.addEventListener("pointerleave", function () { c.style.transform = ""; });
    });
  }

  /* ---------- interactive bubbles (hover = they scatter, click = shockwave) ---------- */
  var PALETTE = [[110, 170, 255], [60, 125, 245], [255, 214, 90], [170, 205, 255], [245, 184, 0], [255, 255, 255]];
  function rand(a, b) { return a + Math.random() * (b - a); }
  function Bubbles(host) {
    var canvas = $("canvas.bubbles", host);
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext("2d"), W = 0, H = 0, dpr = 1, list = [], ripples = [];
    var mouse = { x: -9999, y: -9999, on: false }, running = false, visible = true, last = 0, density = parseInt(host.getAttribute("data-density") || "15000", 10);

    function make(initial) {
      var big = Math.random() < 0.2, r = big ? rand(26, 58) : rand(5, 24);
      return {
        x: rand(0, W), y: initial ? rand(0, H) : H + r + rand(0, 80), r: r,
        vy: -rand(0.12, 0.5) * (big ? 0.6 : 1), ph: rand(0, 6.28), sw: rand(0.2, 0.6),
        c: PALETTE[(Math.random() * PALETTE.length) | 0], a: rand(0.35, 0.8), kx: 0, ky: 0, pop: 0,
        sq: true, rot: rand(0, 6.28), vr: rand(-0.01, 0.01)
      };
    }
    function size() {
      var rc = host.getBoundingClientRect();
      W = rc.width; H = rc.height; dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.max(6, Math.min(16, Math.round(W * H / density * 0.28)));
      while (list.length < n) list.push(make(true));
      list.length = Math.min(list.length, n);
    }
    function draw(b) {
      var r = b.r * (1 + b.pop * 0.35), al = Math.min(1, b.a + b.pop * 0.3), c = b.c.join(",");
      if (b.sq) al = Math.max(al, 0.85);
      if (b.sq) {
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.rot);
        var s = r * 0.9, g2 = ctx.createLinearGradient(-s, -s, s, s);
        g2.addColorStop(0, "rgba(255,226,122," + al + ")"); g2.addColorStop(1, "rgba(201,138,0," + al + ")");
        ctx.fillStyle = g2; ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(-s / 2, -s / 2, s, s, 3); else ctx.rect(-s / 2, -s / 2, s, s);
        ctx.fill(); ctx.restore(); return;
      }
      var g = ctx.createRadialGradient(b.x - r * 0.35, b.y - r * 0.4, r * 0.05, b.x, b.y, r);
      g.addColorStop(0, "rgba(255,255,255," + (0.55 * al) + ")");
      g.addColorStop(0.45, "rgba(" + c + "," + (0.24 * al) + ")");
      g.addColorStop(1, "rgba(" + c + "," + (0.1 * al) + ")");
      ctx.globalCompositeOperation = "lighter";
      ctx.beginPath(); ctx.arc(b.x, b.y, r, 0, 6.2832); ctx.fillStyle = g; ctx.fill();
      ctx.globalCompositeOperation = "source-over";
      ctx.lineWidth = 1; ctx.strokeStyle = "rgba(255,255,255," + (0.28 * al) + ")"; ctx.stroke();
      ctx.beginPath(); ctx.arc(b.x - r * 0.34, b.y - r * 0.38, r * 0.16, 0, 6.2832); ctx.fillStyle = "rgba(255,255,255," + (0.55 * al) + ")"; ctx.fill();
    }
    function frame(t) {
      if (!running) return;
      var dt = Math.min(2.5, (t - last) / 16.67 || 1); last = t;
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < list.length; i++) {
        var b = list[i];
        b.ph += 0.012 * dt * b.sw * 3;
        if (mouse.on) {
          var dx = b.x - mouse.x, dy = b.y - mouse.y, d = Math.sqrt(dx * dx + dy * dy), R = 150 + b.r;
          if (d < R && d > 0.1) {
            var f = Math.pow(1 - d / R, 1.4);
            b.kx += dx / d * f * 3.2 * dt; b.ky += dy / d * f * 3.2 * dt; b.pop = Math.min(1, b.pop + f * 0.25);
          }
        }
        for (var k = 0; k < ripples.length; k++) {
          var rp = ripples[k], rx = b.x - rp.x, ry = b.y - rp.y, rd = Math.sqrt(rx * rx + ry * ry), edge = Math.abs(rd - rp.r);
          if (edge < 60 && rd > 0.1) { var rf = (1 - edge / 60) * rp.s; b.kx += rx / rd * rf * 2.4 * dt; b.ky += ry / rd * rf * 2.4 * dt; b.pop = Math.min(1, b.pop + rf * 0.3); }
        }
        b.kx *= Math.pow(0.95, dt); b.ky *= Math.pow(0.95, dt); b.pop *= Math.pow(0.93, dt);
        b.x += (Math.sin(b.ph) * 0.35 + b.kx) * dt;
        b.y += (b.vy + b.ky) * dt;
        b.rot += b.vr * dt;
        if (b.y < -b.r - 40) { b.y = H + b.r + 10; b.x = rand(0, W); b.kx = b.ky = 0; }
        if (b.y > H + b.r + 160) b.y = -b.r;
        if (b.x < -b.r - 40) b.x = W + b.r; else if (b.x > W + b.r + 40) b.x = -b.r;
        draw(b);
      }
      for (var j = ripples.length - 1; j >= 0; j--) {
        var p = ripples[j]; p.r += 9 * dt; p.s *= Math.pow(0.97, dt);
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.strokeStyle = "rgba(255,214,90," + Math.max(0, p.s * 0.5) + ")"; ctx.lineWidth = 2; ctx.stroke();
        if (p.s < 0.05) ripples.splice(j, 1);
      }
      requestAnimationFrame(frame);
    }
    function start() { if (!running && visible && !doc.hidden) { running = true; last = performance.now(); requestAnimationFrame(frame); } }
    function stop() { running = false; }
    function rel(e) { var rc = host.getBoundingClientRect(); mouse.x = e.clientX - rc.left; mouse.y = e.clientY - rc.top; mouse.on = true; }

    size();
    if (reduce) { list.forEach(draw); return; }
    host.addEventListener("pointermove", rel);
    host.addEventListener("pointerleave", function () { mouse.on = false; });
    host.addEventListener("pointerdown", function (e) {
      rel(e);
      if (e.target.closest && e.target.closest("a,button,input,select,textarea,summary")) return;
      ripples.push({ x: mouse.x, y: mouse.y, r: 10, s: 1 });
    });
    host.addEventListener("pointerup", function (e) { if (e.pointerType !== "mouse") setTimeout(function () { mouse.on = false; }, 250); });
    if ("ResizeObserver" in window) new ResizeObserver(size).observe(host); else window.addEventListener("resize", size);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; visible ? start() : stop(); }, { threshold: 0 }).observe(host);
    }
    doc.addEventListener("visibilitychange", function () { doc.hidden ? stop() : start(); });
    start();
  }
  $$("[data-bubbles]").forEach(Bubbles);

  /* ---------- hero logo parallax ---------- */
  var hl = $(".hero-logo");
  if (hl && !reduce) {
    var hh = hl.closest(".site-hero");
    hh.addEventListener("pointermove", function (e) {
      var r = hh.getBoundingClientRect();
      hl.style.setProperty("--px", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
      hl.style.setProperty("--py", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
    });
  }

  /* ---------- WhatsApp query form ---------- */
  var form = $("#queryForm");
  if (form) {
    var wa = (cfg.waNumber || "919895333112");
    var q = new URLSearchParams(location.search).get("service");
    if (q && form.service) {
      for (var i = 0; i < form.service.options.length; i++) if (form.service.options[i].value === q) form.service.selectedIndex = i;
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var ok = true;
      function check(name, test) {
        var f = form.elements[name], wrap = f.closest(".field"), good = test(f.value.trim());
        wrap.classList.toggle("bad", !good); if (!good) ok = false;
      }
      check("name", function (v) { return v.length >= 2; });
      check("phone", function (v) { return /^[+\d][\d\s\-]{7,}$/.test(v); });
      check("message", function (v) { return v.length >= 5; });
      if (!ok) { var bad = $(".field.bad input,.field.bad textarea", form); if (bad) bad.focus(); return; }
      var v = function (n) { return (form.elements[n].value || "").trim(); };
      var lines = ["Hello Zabfora Technologies,", "", "*Name:* " + v("name"), "*Phone:* " + v("phone")];
      if (v("email")) lines.push("*Email:* " + v("email"));
      if (v("service")) lines.push("*Interested in:* " + v("service"));
      lines.push("", "*Query:*", v("message"));
      window.open("https://wa.me/" + wa + "?text=" + encodeURIComponent(lines.join("\n")), "_blank", "noopener");
      var ok2 = $(".sent", form); if (ok2) ok2.hidden = false;
    });
  }

})();
