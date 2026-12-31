// SYLLABIXAI motion layer — CouponBundle motion language ported 2026-12-31.
// Logo cutout reveal, staged focus, staggered reveals, scroll progress,
// desktop nav pill glide. No spotlight/parallax/tilt overlays.
// Perf: transform/opacity only, rAF-throttled, reduced-motion + low-power
// (touch/coarse/small/low-memory/data-saver) stay flat and fast.
(function () {
  "use strict";
  var mq = function (q) { return window.matchMedia && window.matchMedia(q).matches; };
  var reduced = mq("(prefers-reduced-motion: reduce)");
  var fine = mq("(hover: hover) and (pointer: fine)");
  var conn = navigator.connection || {};
  var lowPower = reduced || mq("(pointer: coarse)") || mq("(hover: none)") ||
    window.innerWidth < 1024 ||
    (navigator.deviceMemory && navigator.deviceMemory <= 4) ||
    (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
    conn.saveData || /^(slow-2g|2g|3g)$/.test(conn.effectiveType || "");
  if (lowPower) document.documentElement.classList.add("sx-lowpower");
  window.SXLowPower = lowPower;

  /* ---- Logo cutout reveal + staged focus (first load per session) ---- */
  (function intro() {
    var overlay = document.getElementById("logoCutout");
    var root = document.documentElement;
    if (!overlay) return;
    if (!root.classList.contains("sx-intro") || reduced) { overlay.remove(); return; }
    try { sessionStorage.setItem("sx_intro_seen", "1"); } catch (e) {}
    var finished = false, timers = [];
    function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
    function highlight(els, hold) {
      els.forEach(function (el) { if (el) el.classList.add("sx-focus-stage"); });
      setTimeout(function () {
        els.forEach(function (el) { if (el) el.classList.remove("sx-focus-stage"); });
      }, hold);
    }
    function stageFocus(fast) {
      var at = fast ? [30, 120, 210, 300, 390] : [980, 1080, 1180, 1280, 1380];
      var hold = fast ? 220 : 300;
      later(function () { highlight([document.querySelector("header .logo")], hold); }, at[0]);
      later(function () { highlight([document.querySelector(".hero h1,.dash-hero h2,main h2")], hold); }, at[1]);
      later(function () { highlight([document.querySelector(".global-search input")], hold + 160); }, at[2]);
      later(function () { highlight([document.querySelector(".syllbot-hero")], hold); }, at[3]);
      later(function () {
        highlight(Array.prototype.slice.call(document.querySelectorAll("#main .card"), 0, 3), hold);
      }, at[4]);
    }
    function cleanup() {
      overlay.removeEventListener("pointerdown", skip);
      window.removeEventListener("keydown", skip, true);
    }
    function skip() {
      if (finished) return;
      finished = true;
      timers.forEach(clearTimeout); timers = [];
      root.classList.add("sx-intro-done");
      overlay.classList.add("skipped");
      cleanup(); stageFocus(true);
      overlay.style.pointerEvents = "none"; setTimeout(function () { overlay.remove(); }, 300);
    }
    overlay.addEventListener("pointerdown", skip);
    window.addEventListener("keydown", skip, true);
    stageFocus(false);
    later(function () { if (!finished) { finished = true; cleanup(); root.classList.add("sx-intro-done"); overlay.remove(); } }, 1450);
    setTimeout(function () { if (overlay.parentNode) overlay.remove(); root.classList.remove("sx-intro"); }, 2500); // safety: never cover content
  })();

  /* ---- Staggered reveal (animate once, capped, JS-added hidden state) ---- */
  var io = null;
  if (!reduced && "IntersectionObserver" in window) {
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { threshold: 0.06, rootMargin: "0px 0px -28px 0px" });
  }
  var REVEAL_SEL = "#main .card, #main .subj-tile, #main .sec-card, main .card, " +
    "main section.hero, .guide-box, .seo-note";
  function revealize(root) {
    if (reduced || !io) return;
    var scope = root && root.querySelectorAll ? root : document;
    var els = [];
    if (scope !== document && scope.matches && scope.matches(REVEAL_SEL)) els.push(scope);
    scope.querySelectorAll(REVEAL_SEL).forEach(function (el) { els.push(el); });
    var batch = 0;
    els.forEach(function (el) {
      if (el.classList.contains("sx-reveal")) return;
      // Never hide interactive drill/chat surfaces mid-use.
      if (el.closest && el.closest(".chat,.modal,#moreSheet")) return;
      var siblings = el.parentElement ? Array.prototype.slice.call(el.parentElement.children) : [];
      var idx = Math.max(0, siblings.indexOf(el));
      el.style.setProperty("--d", Math.min(idx * 45, 225) + "ms");
      el.classList.add("sx-reveal");
      if (batch++ < 18) io.observe(el); else el.classList.add("in");
      // Safety: content can never stay hidden.
      setTimeout(function () { el.classList.add("in"); }, 1600);
    });
  }
  window.SXRevealize = revealize;
  revealize(document);
  var main = document.getElementById("main");
  if (main && "MutationObserver" in window && !reduced) {
    var pending = false;
    new MutationObserver(function () {
      if (pending) return; pending = true;
      requestAnimationFrame(function () { pending = false; revealize(main); });
    }).observe(main, { childList: true, subtree: false });
  }

  /* ---- Scroll progress + header state ---- */
  (function scrollFx() {
    var bar = document.createElement("div");
    bar.className = "sx-scroll-progress";
    bar.setAttribute("aria-hidden", "true");
    document.body.appendChild(bar);
    var header = document.querySelector("header");
    var ticking = false;
    function update() {
      ticking = false;
      var y = window.scrollY || 0;
      if (header) header.classList.toggle("sx-scrolled", y > 8);
      var max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = "scaleX(" + (max > 0 ? Math.min(y / max, 1) : 0) + ")";
    }
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    window.addEventListener("resize", function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
  })();

  /* ---- Pause idle loops when tab hidden ---- */
  document.addEventListener("visibilitychange", function () {
    document.body.classList.toggle("sx-paused", document.hidden);
  });

  if (reduced || lowPower || !fine) return; // nav pill glide: desktop fine-pointer only

  /* ---- Desktop nav pill glide (lime block behind active tab) ---- */
  (function navPill() {
    var nav = document.getElementById("nav");
    if (!nav) return;
    var pill = null, placed = false;
    function move() {
      var core = nav.querySelector(".nav-core");
      var active = core && core.querySelector("button.on");
      if (!core || !active || window.innerWidth <= 720) {
        if (pill) pill.classList.remove("ready");
        return;
      }
      if (!pill || pill.parentNode !== core) {
        pill = document.createElement("span");
        pill.className = "sx-nav-pill";
        pill.setAttribute("aria-hidden", "true");
        core.prepend(pill);
        placed = false;
      }
      if (!placed) pill.classList.add("noAnim");
      pill.style.transform = "translate(" + active.offsetLeft + "px,-50%) scaleX(" +
        (active.offsetWidth / 80) + ")";
      pill.classList.add("ready");
      if (!placed) requestAnimationFrame(function () {
        requestAnimationFrame(function () { pill.classList.remove("noAnim"); placed = true; });
      });
    }
    // Nav re-renders on every tab change; watch and glide to the new active.
    if ("MutationObserver" in window) {
      new MutationObserver(function () { requestAnimationFrame(move); })
        .observe(nav, { childList: true, subtree: false });
    }
    var resizeT;
    window.addEventListener("resize", function () {
      clearTimeout(resizeT);
      resizeT = setTimeout(function () { placed = false; move(); }, 140);
    }, { passive: true });
    move();
  })();
})();
