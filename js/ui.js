/* UI helpers: icons, theming, native bridge, sheets, toasts, router. */
(function () {
  "use strict";
  var SJ = (window.SJ = window.SJ || {});
  var C = window.SJ_CONTENT;

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  var I = function (d, extra) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" ' + (extra || "") + ">" + d + "</svg>"; };
  var icons = {
    back: I('<path d="M15 5l-7 7 7 7"/>'),
    close: I('<path d="M6 6l12 12M18 6L6 18"/>'),
    home: I('<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>'),
    chart: I('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
    book: I('<path d="M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1z"/><path d="M12 6v14"/>'),
    gear: I('<circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.2-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4.2" height="14" rx="1.4"/><rect x="13.8" y="5" width="4.2" height="14" rx="1.4"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" style="width:18px;height:18px;vertical-align:-3px"><path d="M12 5v14M5 12h14"/></svg>',
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>',
    check: I('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 'stroke-width="2.6"'),
    restart: I('<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>'),
    flag: I('<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>'),
    stop: I('<rect x="6" y="6" width="12" height="12" rx="2"/>'),
    flame: I('<path d="M12 21c4 0 7-2.7 7-6.6 0-3.5-2.4-5.6-4-7.9-.5 2-1.6 3-2.8 3.4C12.8 7 11.4 4.5 9 3c.4 3-1.3 4.6-2.7 6.3C5.1 10.8 5 12.3 5 14.4 5 18.3 8 21 12 21z"/>'),
    clock: I('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    beads: I('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="4" r="1.6" fill="currentColor"/><circle cx="12" cy="20" r="1.6" fill="currentColor"/><circle cx="4" cy="12" r="1.6" fill="currentColor"/><circle cx="20" cy="12" r="1.6" fill="currentColor"/>'),
    bell: I('<path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>'),
    ear: I('<path d="M7 10a5 5 0 1 1 10 0c0 3-3 4-3 7a3 3 0 0 1-5 2"/><path d="M10 10a2 2 0 1 1 4 0"/>'),
    speed: I('<path d="M12 14l4-6"/><path d="M4.5 18a9 9 0 1 1 15 0"/>'),
    note: I('<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>'),
    float: I('<rect x="3" y="5" width="18" height="14" rx="2.5"/><rect x="12" y="11" width="7" height="6" rx="1.2" fill="currentColor" stroke="none"/>'),
    anchor: I('<circle cx="12" cy="5" r="2"/><path d="M12 7v14M8 11h8M5 14a7 7 0 0 0 14 0"/>'),
    sun: I('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
    moon: I('<path d="M20 14.5A8 8 0 1 1 9.5 4 6.5 6.5 0 0 0 20 14.5z"/>'),
    more: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
    cloud: I('<path d="M7 18h10a4 4 0 0 0 0-8 6 6 0 0 0-11.5 1.5A3.3 3.3 0 0 0 7 18z"/>'),
    wave: I('<path d="M2 12c2.5-4 5-4 7.5 0s5 4 7.5 0 3.8-2.7 5-1"/>'),
    lotus: I('<path d="M12 20c-4 0-8-2-9-6 3-1 6 0 9 3 3-3 6-4 9-3-1 4-5 6-9 6z"/><path d="M12 17c-2-3-2-7 0-11 2 4 2 8 0 11z"/>'),
    star: I('<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>'),
    image: I('<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>'),
    up: I('<path d="M6 15l6-6 6 6"/>'),
    down: I('<path d="M6 9l6 6 6-6"/>'),
    left: I('<path d="M15 6l-6 6 6 6"/>'),
    right: I('<path d="M9 6l6 6-6 6"/>'),
    trash: I('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>')
  };

  /* ---------- native bridge (graceful in a browser) ---------- */
  var A = window.Android || null;
  var native = {
    has: !!A,
    keepAwake: function (on) { try { A && A.keepAwake(!!on); } catch (e) {} },
    vibrate: function (pattern) {
      if (!SJ.store.settings.vibrate) return;
      try { if (A && A.vibrate) { A.vibrate(String(pattern)); return; } } catch (e) {}
      try { navigator.vibrate && navigator.vibrate(pattern); } catch (e) {}
    },
    tick: function () { try { if (A && A.vibrate) A.vibrate("12"); else navigator.vibrate && navigator.vibrate(12); } catch (e) {} },
    bars: function (color, lightIcons) { try { A && A.setBars(color, !!lightIcons); } catch (e) {} },
    volumeKeys: function (on) { try { A && A.captureVolumeKeys(!!on); } catch (e) {} },
    schedule: function (n) { try { A && A.scheduleReminder(!!n.on, n.h, n.m); } catch (e) {} },
    exit: function () { try { A && A.exitApp(); } catch (e) {} },
    version: function () { try { return A ? A.appVersion() : "web"; } catch (e) { return "?"; } },
    /* float over other apps (Android picture-in-picture) */
    canPip: function () { try { return !!(A && A.canPip && A.canPip()); } catch (e) { return false; } },
    pipAllowed: function (on) { try { A && A.setPipAllowed && A.setPipAllowed(!!on); } catch (e) {} },
    pipState: function (playing) { try { A && A.setPipPlaying && A.setPipPlaying(!!playing); } catch (e) {} },
    enterPip: function () { try { A && A.enterPip && A.enterPip(); } catch (e) {} },
    pipPlus: function (on) { try { A && A.setPipPlus && A.setPipPlus(!!on); } catch (e) {} },
    share: function (text) {
      try { if (A && A.share) { A.share(text); return true; } } catch (e) {}
      try { if (navigator.share) { navigator.share({ text: text }); return true; } } catch (e) {}
      return false;
    }
  };

  /* ---------- theming ---------- */
  SJ.SPIRIT_HUES = [["Violet", 275], ["Rose", 340], ["Saffron", 32], ["Forest", 140], ["Teal", 175], ["Ocean", 215]];
  SJ.spiritHue = function () { var h = SJ.store && SJ.store.settings.spiritHue; return h == null ? 275 : h; };
  function hsl2rgb(h, s, l) {
    var a = s * Math.min(l, 1 - l), f = function (n) { var k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); };
    return f(0) + "," + f(8) + "," + f(4);
  }
  function setMode(mode) {
    var s = SJ.store.settings;
    document.body.className = "mode-" + mode + " theme-" + (s.theme === "light" ? "light" : "dark") + (s.theme === "light" ? " light-scrim" : "");
    document.documentElement.style.setProperty("--fs", String(s.fontScale));
    document.documentElement.style.setProperty("--qa", String(s.quoteOpacity == null ? 0.58 : s.quoteOpacity));
    document.documentElement.style.setProperty("--ra", String(s.ringOpacity == null ? 1 : s.ringOpacity));
    /* Spiritful Japa has its own colour, chosen by hue (Setup sheet) */
    var hue = SJ.spiritHue(), b = document.body, dark = s.theme !== "light";
    document.documentElement.style.setProperty("--sph", String(hue));
    if (mode === "spiritful") {
      var v = dark ? {
        "--bg1": "hsl(" + hue + ",55%,11%)", "--bg2": "hsl(" + hue + ",45%,24%)", "--rgb": hsl2rgb(hue, 0.55, 0.11), "--glow1": "hsla(" + hue + ",90%,70%,.24)", "--glow2": "hsla(" + hue + ",90%,75%,.10)",
        "--surface": "rgba(255,255,255,.09)", "--surface2": "rgba(255,255,255,.15)", "--border": "rgba(255,255,255,.20)",
        "--text": "hsl(" + hue + ",60%,97%)", "--muted": "hsl(" + hue + ",35%,78%)", "--accent": "hsl(" + hue + ",85%,72%)", "--accent2": "hsl(" + hue + ",85%,84%)", "--on-accent": "hsl(" + hue + ",70%,10%)",
        "--ring-off": "rgba(255,255,255,.22)", "--heard": "#FFE29A", "--bar": "hsl(" + hue + ",55%,11%)"
      } : {
        "--bg1": "hsl(" + hue + ",100%,96%)", "--bg2": "hsl(" + hue + ",90%,88%)", "--rgb": hsl2rgb(hue, 1, 0.96), "--glow1": "hsla(" + hue + ",80%,55%,.16)", "--glow2": "hsla(" + hue + ",80%,70%,.14)",
        "--surface": "rgba(255,255,255,.78)", "--surface2": "#FFFFFF", "--border": "hsla(" + hue + ",60%,30%,.14)",
        "--text": "hsl(" + hue + ",70%,15%)", "--muted": "hsl(" + hue + ",30%,38%)", "--accent": "hsl(" + hue + ",70%,42%)", "--accent2": "hsl(" + hue + ",75%,32%)", "--on-accent": "#FFFFFF",
        "--ring-off": "hsla(" + hue + ",60%,30%,.17)", "--heard": "#C98000", "--bar": "hsl(" + hue + ",100%,96%)"
      };
      for (var k in v) b.style.setProperty(k, v[k]);
    } else {
      ["--bg1", "--bg2", "--rgb", "--glow1", "--glow2", "--surface", "--surface2", "--border", "--text", "--muted", "--accent", "--accent2", "--on-accent", "--ring-off", "--heard", "--bar"].forEach(function (k) { b.style.removeProperty(k); });
    }
    if (SJ.photos) SJ.photos.refresh();
    var bar = getComputedStyle(document.body).getPropertyValue("--bar").trim() || "#120D0A";
    native.bars(bar, s.theme !== "light");
  }

  function imgSrc(id) { return "photos/" + id + ".webp"; }

  /* ---------- background photos ---------- */
  var front = "A";
  SJ.photos = {
    list: function (set) {
      set = set || SJ.store.settings.photo.set;
      return C.photos.filter(function (p) { return set === "all" || p.group === set; });
    },
    byId: function (id) { for (var i = 0; i < C.photos.length; i++) if (C.photos[i].id === id) return C.photos[i]; return C.photos[0]; },
    src: function (id) { return "photos/" + id + ".webp"; },
    thumb: function (id) { return "photos/t/" + id + ".webp"; },
    /* show the current photo (cross-fade when it changes) */
    refresh: function (force) {
      var ph = SJ.store.settings.photo, a = document.getElementById("bgA"), b = document.getElementById("bgB");
      if (!a) return;
      document.documentElement.style.setProperty("--photo", String(ph.on ? ph.visibility : 0));
      var cur = front === "A" ? a : b, next = front === "A" ? b : a;
      var want = SJ.photos.src(ph.id);
      if (!ph.on) { cur.classList.remove("show"); next.classList.remove("show"); return; }
      if (cur.getAttribute("src") === want && !force) { cur.classList.add("show"); return; }
      var swap = function () { next.classList.add("show"); cur.classList.remove("show"); front = front === "A" ? "B" : "A"; };
      if (next.getAttribute("src") === want && next.complete) { swap(); return; }
      next.onload = swap;
      next.setAttribute("src", want);
    },
    set: function (id) { SJ.store.settings.photo.id = id; SJ.store.save(); SJ.photos.refresh(); },
    step: function (delta) {
      var list = SJ.photos.list(), id = SJ.store.settings.photo.id, i = 0;
      for (var k = 0; k < list.length; k++) if (list[k].id === id) { i = k; break; }
      var p = list[((i + delta) % list.length + list.length) % list.length];
      SJ.photos.set(p.id);
      return p;
    }
  };

  /* ---------- toasts ---------- */
  function toast(text, cls) {
    var root = document.getElementById("toast-root");
    root.innerHTML = "";
    var el = document.createElement("div");
    el.className = "toast " + (cls || "");
    el.textContent = text;
    root.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 2300);
  }

  /* ---------- bottom sheets ---------- */
  var sheetStack = [];
  function openSheet(html, onMount, opts) {
    opts = opts || {};
    var root = document.getElementById("sheet-root");
    var wrap = document.createElement("div");
    wrap.innerHTML = '<div class="sheet-backdrop"></div><div class="sheet" role="dialog"><div class="grab"></div>' + html + "</div>";
    root.appendChild(wrap);
    var api = {
      el: wrap.querySelector(".sheet"),
      close: function () {
        if (!wrap.parentNode) return;
        wrap.parentNode.removeChild(wrap);
        sheetStack.splice(sheetStack.indexOf(api), 1);
        if (opts.onClose) opts.onClose();
      }
    };
    wrap.querySelector(".sheet-backdrop").addEventListener("click", api.close);
    dragToClose(api.el, wrap.querySelector(".sheet-backdrop"), api.close);
    sheetStack.push(api);
    if (onMount) onMount(api.el, api);
    return api;
  }
  /* Pull a sheet down to close it: drag from its top edge, or anywhere on it
     while its content is scrolled to the top. */
  function dragToClose(sheet, backdrop, close) {
    var y0 = null, x0 = 0, dy = 0, t0 = 0, decided = false, active = false, fromTop = false;
    sheet.addEventListener("touchstart", function (e) {
      var t = e.touches[0], tag = e.target.tagName;
      y0 = null;
      if (e.touches.length > 1 || tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || e.target.closest(".no-drag")) return;
      fromTop = t.clientY - sheet.getBoundingClientRect().top < 76;
      if (!fromTop && sheet.scrollTop > 0) return;
      y0 = t.clientY; x0 = t.clientX; dy = 0; t0 = Date.now(); decided = false; active = false;
    }, { passive: true });
    sheet.addEventListener("touchmove", function (e) {
      if (y0 == null) return;
      var t = e.touches[0], dx = t.clientX - x0;
      dy = t.clientY - y0;
      if (!decided) {
        if (Math.abs(dy) < 8 && Math.abs(dx) < 8) return;
        decided = true;
        active = dy > 0 && Math.abs(dy) > Math.abs(dx) * 1.2 && (fromTop || sheet.scrollTop <= 0);
        if (!active) { y0 = null; return; }
        sheet.style.animation = "none"; sheet.style.transition = "none";
      }
      if (e.cancelable) e.preventDefault();
      var d = Math.max(0, dy);
      sheet.style.transform = "translateY(" + d + "px)";
      backdrop.style.opacity = String(Math.max(0.1, 1 - d / Math.max(240, sheet.offsetHeight)));
    }, { passive: false });
    function end() {
      if (y0 == null || !active) { y0 = null; return; }
      y0 = null; active = false;
      var fast = dy / Math.max(1, Date.now() - t0) > 0.55;
      if (dy > Math.min(130, sheet.offsetHeight * 0.3) || (fast && dy > 30)) {
        sheet.style.transition = "transform .2s ease-in"; sheet.style.transform = "translateY(100%)";
        backdrop.style.transition = "opacity .2s"; backdrop.style.opacity = "0";
        setTimeout(close, 190);
      } else {
        sheet.style.transition = "transform .25s cubic-bezier(.2,.8,.2,1)"; sheet.style.transform = "";
        backdrop.style.opacity = "";
      }
    }
    sheet.addEventListener("touchend", end);
    sheet.addEventListener("touchcancel", end);
    // mouse / stylus: drag the grab handle
    var grab = sheet.querySelector(".grab"), py = null;
    if (grab) {
      grab.addEventListener("pointerdown", function (e) { if (e.pointerType === "touch") return; py = e.clientY; try { grab.setPointerCapture(e.pointerId); } catch (x) {} });
      grab.addEventListener("pointermove", function (e) { if (py == null) return; sheet.style.animation = "none"; sheet.style.transform = "translateY(" + Math.max(0, e.clientY - py) + "px)"; });
      grab.addEventListener("pointerup", function (e) { if (py == null) return; var d = e.clientY - py; py = null; if (d > 90) close(); else sheet.style.transform = ""; });
    }
  }
  function closeTopSheet() { if (sheetStack.length) { sheetStack[sheetStack.length - 1].close(); return true; } return false; }

  /* ---------- overlays (centered panels) ---------- */
  var overlay = null;
  function openOverlay(html, onMount) {
    closeOverlay();
    var el = document.createElement("div");
    el.className = "overlay";
    el.innerHTML = '<div class="panel">' + html + "</div>";
    document.body.appendChild(el);
    overlay = el;
    if (onMount) onMount(el.querySelector(".panel"));
    return el;
  }
  function closeOverlay() { if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay); overlay = null; }

  /* ---------- router ---------- */
  var stack = [];
  var current = null;
  function show(name, params, opts) {
    opts = opts || {};
    if (current && current.leave) { try { current.leave(); } catch (e) { console.error(e); } }
    if (!opts.replace && current) stack.push({ name: current.name, params: current.params });
    if (opts.reset) stack = [];
    var def = SJ.screens[name];
    var app = document.getElementById("app");
    var scr = def(params || {});
    scr.name = name; scr.params = params || {};
    current = scr;
    setMode(scr.mode || "home");
    app.innerHTML = '<div class="screen">' + scr.html + "</div>";
    if (scr.mount) scr.mount(app.firstChild);
  }
  function back() {
    if (closeTopSheet()) return true;
    if (current && current.onBack && current.onBack() === true) return true;
    if (stack.length) { var p = stack.pop(); show(p.name, p.params, { replace: true }); return true; }
    if (current && current.name !== "home") { show("home", {}, { reset: true, replace: true }); return true; }
    return false;
  }

  /* text-size helpers */
  function setFontScale(v) {
    v = Math.max(0.85, Math.min(1.8, Math.round(v * 100) / 100));
    SJ.store.settings.fontScale = v;
    document.documentElement.style.setProperty("--fs", String(v));
    SJ.store.save();
    return v;
  }

  function fmtTime(ms, long) {
    var s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
    if (long) { if (ms > 0 && ms < 60000) return "under a minute"; return h ? h + " h " + m + " min" : m + " min"; }
    return (h ? h + ":" + (m < 10 ? "0" : "") : "") + m + ":" + (x < 10 ? "0" : "") + x;
  }

  function rangeFill(input) {
    var p = (input.value - input.min) / (input.max - input.min) * 100;
    input.style.setProperty("--p", p + "%");
  }

  SJ.ui = {
    esc: esc, icons: icons, native: native, setMode: setMode, imgSrc: imgSrc, toast: toast,
    openSheet: openSheet, closeTopSheet: closeTopSheet, openOverlay: openOverlay, closeOverlay: closeOverlay,
    show: show, back: back, setFontScale: setFontScale, fmtTime: fmtTime, rangeFill: rangeFill,
    get current() { return current; }
  };
  SJ.screens = SJ.screens || {};
  SJ.C = C;
})();
