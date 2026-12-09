/* Screens: onboarding, home, session setup, progress, library, settings,
   plus the shared speed and text-size sheets. */
(function () {
  "use strict";
  var SJ = window.SJ, C = window.SJ_CONTENT, U = SJ.ui, S = SJ.store, esc = U.esc, ic = U.icons;

  SJ.MODES = {
    mindful: { name: "Mindful Japa", kicker: "Hearing", photo: "p001", label: "Golden instruction", color: "#4F8FF0",
      tagline: "Chant, and hear that very chant. Golden instructions on hearing keep you with the sound." },
    heartful: { name: "Sad-Bhavana Soulful Japa", kicker: "16 bhāvanās", photo: "c027", label: "Bhāvanā", color: "#F0605A",
      tagline: "One sad-bhāvanā, a devotional feeling, for each mala—obedience, faith, love… up to begging for service." },
    soulful: { name: "Niraparadh Japa", kicker: "Free from the ten offences", photo: "c041", label: "Śrī Harināma-cintāmaṇi", color: "#F5B82E",
      tagline: "60 verses of Śrī Harināma-cintāmaṇi on the ten offences to the Holy Name, with the book's translation." },
    spiritful: { name: "Spiritful Japa", kicker: "Cue cards · 16 malas", photo: "c065", label: "Spiritful cue card", color: "#A78BFA",
      tagline: "The Soulful Japa cue-card meditations for each mala, with golden instructions and ācārya verses between them." },
    anchoring: { name: "Anchoring Japa", kicker: "Start every sitting here", photo: "p017", label: "Anchoring reminder", color: "#2FBF8F",
      tagline: "Threshold tapasya for the first beads or first mala: deliberate chanting and hearing until Nāma Prabhu's energy takes over." }
  };
  SJ.MODE_ORDER = ["anchoring", "mindful", "heartful", "soulful", "spiritful"];
  SJ.MODE_COLORS = { anchoring: "#2FBF8F", mindful: "#5B9BFF", heartful: "#F0605A", soulful: "#F5B82E", spiritful: "#A78BFA", manual: "#9A8F86" };

  /* Śrīla Prabhupāda's recording is about A in the lower octave; these are
     separate pitch-shifted recordings (audio/pitch). E# sounds as F, B# as C. */
  SJ.PITCHES = {
    lower: [["L_Es", "E#", "F"], ["L_Fs", "F#"], ["L_Gs", "G#"], ["L_As", "A#"], ["L_Bs", "B#", "C"]],
    middle: [["M_Cs", "C#"], ["M_Ds", "D#"], ["M_Es", "E#", "F"], ["M_Fs", "F#"]]
  };
  SJ.pitchLabel = function (k) {
    if (!k) return "As recorded (about A)";
    var oct = k.charAt(0) === "L" ? "lower" : "middle", p = SJ.PITCHES[oct].filter(function (x) { return x[0] === k; })[0];
    return p ? p[1] + " · " + oct + " octave" : "As recorded";
  };
  SJ.openPitchSheet = function (engine, onChange) {
    var st = S.settings;
    function chip(p) { return '<button class="chip pitch ' + (st.pitchKey === p[0] ? "on" : "") + '" data-k="' + p[0] + '">' + p[1] + (p[2] ? "<small>= " + p[2] + "</small>" : "") + "</button>"; }
    U.openSheet('<h3>Voice pitch</h3><div class="sub">Choose the key of Śrīla Prabhupāda\'s voice. Speed and the bead count stay exactly the same.</div>' +
      '<div class="field"><div class="lbl">LOWER OCTAVE</div><div class="chips">' + SJ.PITCHES.lower.map(chip).join("") + "</div></div>" +
      '<div class="field"><div class="lbl">MIDDLE OCTAVE</div><div class="chips">' + SJ.PITCHES.middle.map(chip).join("") + "</div></div>" +
      '<div class="field"><button class="chip pitch ' + (!st.pitchKey ? "on" : "") + '" data-k="">As recorded<small>about A</small></button></div>' +
      '<small class="muted" style="display:block;margin-top:12px">Higher keys sound brighter; the original recording is close to A in the lower octave.</small>',
      function (el) {
        el.querySelectorAll("[data-k]").forEach(function (b) { b.onclick = function () {
          st.pitchKey = b.getAttribute("data-k"); S.save();
          el.querySelectorAll("[data-k]").forEach(function (x) { x.classList.toggle("on", x === b); });
          if (engine) engine.setPitch(st.pitchKey);
          if (onChange) onChange();
        }; });
      });
  };
  // names, labels and taglines edited in the texts workbook (content.js) take precedence
  if (C && C.modes) Object.keys(C.modes).forEach(function (k) {
    var m = SJ.MODES[k], e = C.modes[k];
    if (m && e) ["name", "kicker", "label", "tagline"].forEach(function (f) { if (e[f]) m[f] = e[f]; });
  });

  function navBar(active) {
    var items = [["home", "Home", ic.home], ["progress", "Progress", ic.chart], ["library", "Library", ic.book], ["settings", "Settings", ic.gear]];
    return '<nav class="nav">' + items.map(function (it) {
      return '<button data-nav="' + it[0] + '" class="' + (active === it[0] ? "on" : "") + '">' + it[2] + "<span>" + it[1] + "</span></button>";
    }).join("") + "</nav>";
  }
  function wireNav(root) {
    root.querySelectorAll("[data-nav]").forEach(function (b) {
      b.addEventListener("click", function () {
        var to = b.getAttribute("data-nav");
        if (U.current && U.current.name === to) return;
        U.show(to, {}, { reset: true, replace: true });
      });
    });
  }
  SJ.navBar = navBar; SJ.wireNav = wireNav;

  function dateLine() {
    return new Date().toLocaleDateString(SJ.locale(), { weekday: "long", day: "numeric", month: "long" });
  }
  /* one-letter weekday for the week row and charts */
  function wdLetter(d) { return SJ.lang === "hi" ? d.toLocaleDateString("hi-IN", { weekday: "narrow" }) : "SMTWTFS"[d.getDay()]; }
  /* English / हिन्दी */
  function langChips() {
    return '<div class="seg lang-seg"><button data-lang="en" class="' + (SJ.lang === "en" ? "on" : "") + '">English</button><button data-lang="hi" class="' + (SJ.lang === "hi" ? "on" : "") + '">हिन्दी</button></div>';
  }
  function wireLang(root) { root.querySelectorAll("[data-lang]").forEach(function (b) { b.onclick = function () { SJ.setLang(b.getAttribute("data-lang")); }; }); }
  function greeting() {
    var h = new Date().getHours();
    if (h < 4) return "Hare Kṛṣṇa";
    if (h < 7) return "Brahma-muhūrta";
    if (h < 12) return "Hare Kṛṣṇa";
    if (h < 17) return "Hare Kṛṣṇa";
    return "Hare Kṛṣṇa";
  }
  function verseOfDay() {
    var items = C.sampradaya.items;
    var d = new Date(), start = new Date(d.getFullYear(), 0, 0);
    var doy = Math.floor((d - start) / 864e5);
    return items[doy % items.length];
  }

  /* ================================================================ ONBOARDING */
  SJ.screens.onboard = function () {
    var step = 0;
    var slides = [
      { img: "photos/p001.webp", h: "Soulful Japa", p: "A companion for your daily japa. Chant along with Śrīla Prabhupāda, and let gentle reminders keep your attention on the holy Name." },
      { img: "photos/c027.webp", h: "Four ways to chant", p: "", modes: true },
      { img: "photos/p017.webp", h: "Gentle reminders", p: "A bell every 18 beads, and a reminder that changes as you chant—every 4, 8 or 18 beads, as you like. Swipe to read the next one." },
      { img: "photos/c041.webp", h: "Choose a comfortable text size", p: "You can change this any time with the Aa button.", size: true }
    ];
    function render(root) {
      var s = slides[step];
      root.innerHTML =
        '<div class="onb"><div class="hero"><img src="' + s.img + '" alt=""></div><div class="body">' +
        (step === 0 ? '<div class="lang-top">' + langChips() + "</div>" : "") +
        '<h1>' + s.h + "</h1>" + (s.p ? "<p>" + s.p + "</p>" : "") +
        (s.modes ? '<div class="mode-mini">' +
          '<div style="background:linear-gradient(150deg,#032a22,#118a69)"><b>Anchoring</b>start every sitting</div>' +
          '<div style="background:linear-gradient(150deg,#071A3D,#1E5BB8)"><b>Mindful</b>hear that very chant</div>' +
          '<div style="background:linear-gradient(150deg,#2A070C,#B3303A)"><b>Sad-Bhavana</b>16 bhāvanās, one per mala</div>' +
          '<div style="background:linear-gradient(150deg,#3A2A02,#B98A12)"><b>Niraparadh</b>chant free of the ten offences</div></div>' : "") +
        (s.size ? '<div class="textsize-preview"><div class="q">Chant, and hear that very chant.</div></div>' +
          '<div class="speed-row"><button class="stepbtn" data-fs="-1">A−</button><input type="range" min="0.85" max="1.8" step="0.05" value="' + S.settings.fontScale + '" id="fsr"><button class="stepbtn" data-fs="1">A+</button></div>' : "") +
        '<div class="dots">' + slides.map(function (_, i) { return '<i class="' + (i === step ? "on" : "") + '"></i>'; }).join("") + "</div>" +
        '<button class="btn block" id="next">' + (step === slides.length - 1 ? "Begin" : "Continue") + "</button></div></div>";
      wireLang(root);
      root.querySelector("#next").addEventListener("click", function () {
        if (step < slides.length - 1) { step++; render(root); }
        else { S.state.onboarded = true; S.save(true); U.show("home", {}, { reset: true, replace: true }); }
      });
      var r = root.querySelector("#fsr");
      if (r) {
        U.rangeFill(r);
        r.addEventListener("input", function () { U.setFontScale(+r.value); U.rangeFill(r); });
        root.querySelectorAll("[data-fs]").forEach(function (b) {
          b.addEventListener("click", function () { r.value = U.setFontScale(S.settings.fontScale + 0.05 * +b.getAttribute("data-fs")); U.rangeFill(r); });
        });
      }
    }
    return { mode: "home", html: "", mount: render };
  };

  /* ================================================================ HOME */
  SJ.screens.home = function () {
    var t = S.today(), goal = S.settings.dailyGoal, st = S.streak(), tot = S.totals();
    var pct = Math.min(1, t.rounds / goal), circ = 2 * Math.PI * 44;
    var act = S.state.active && S.state.active.day === S.dayKey() && S.state.active.snap ? S.state.active : null;
    var hn = S.heartfulNext(), bh = C.bhavanas[hn - 1];
    var v = verseOfDay();
    var html =
      '<div class="scroll">' +
      '<div class="home-head" style="padding:22px 2px 8px"><div><h1>' + greeting() + '</h1><div class="date">' + dateLine() + "</div></div>" +
      '<button class="icon-btn" data-go="settings" aria-label="Settings">' + ic.gear + "</button></div>" +
      (act ? '<button class="card resume" id="resume"><span class="dot">' + ic.play + '</span><span><b>Continue ' + esc(SJ.MODES[act.mode].name) + '</b><br><small class="muted">' +
        (act.completed ? act.completed + " mala" + (act.completed === 1 ? "" : "s") + " done · " : "") + "Round " + act.snap.round + " · bead " + act.snap.bead + " of 108</small></span></button>" : "") +
      '<div class="card today">' +
      '<div class="ring"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="none" stroke="var(--ring-off)" stroke-width="9"/>' +
      '<circle cx="50" cy="50" r="44" fill="none" stroke="var(--accent)" stroke-width="9" stroke-linecap="round" stroke-dasharray="' + circ.toFixed(1) + '" stroke-dashoffset="' + (circ * (1 - pct)).toFixed(1) + '"/></svg>' +
      '<div class="num"><div><b>' + t.rounds + "</b><small>of " + goal + " malas</small></div></div></div>" +
      '<div class="facts">' +
      '<div class="f">' + ic.flame + "<span><b>" + st.current + "</b> day" + (st.current === 1 ? "" : "s") + " in a row</span></div>" +
      '<div class="f">' + ic.clock + "<span>" + (t.ms ? U.fmtTime(t.ms, true) : "0 min") + " chanted today</span></div>" +
      '<div class="f">' + ic.beads + "<span>" + tot.rounds + " mala" + (tot.rounds === 1 ? "" : "s") + " in total</span></div>" +
      "</div></div>" +
      weekRow() +
      '<div class="section-title">Choose your japa</div>' +
      modeCard("anchoring", C.anchoring.length + " anchoring reminders") +
      modeCard("mindful", C.mindful.length + " golden instructions") +
      modeCard("heartful", "Next: Mala " + hn + " · <b>" + esc(bh.name) + "</b>") +
      modeCard("soulful", C.niraparadh.length + " verses · Śrī Harināma-cintāmaṇi") +
      modeCard("spiritful", (window.SJ_DECK || []).reduce(function (n, m) { return n + m.items.length; }, 0) + " cue-card meditations") +
      '<div class="section-title">Verse for today</div>' +
      '<div class="card verse-card"><div class="verse">' + esc(v.verse) + '</div><div class="meaning">' + esc(v.meaning) + '</div><div class="src">' + esc(v.source) + "</div></div>" +
      "</div>" + navBar("home");
    function weekRow() {
      var d = new Date(), mon = S.addDays(d, -((d.getDay() + 6) % 7)), cells = "";
      for (var i = 0; i < 7; i++) {
        var x = S.addDays(mon, i), k = S.dayKey(x), r = (S.state.days[k] || {}).rounds || 0, fut = x > d && k !== S.dayKey(d);
        var cls = fut ? "fut" : r >= goal ? "full" : r > 0 ? "part" : "none";
        cells += '<div class="wd ' + cls + (k === S.dayKey(d) ? " is-today" : "") + '"><i>' + (r >= goal ? ic.check : r > 0 ? r : "") + "</i><small>" + wdLetter(x) + "</small></div>";
      }
      return '<div class="card week" style="margin-top:12px"><div class="muted" style="font-size:12px;font-weight:700;letter-spacing:1px">THIS WEEK</div><div class="wrow">' + cells + "</div></div>";
    }
    function modeCard(m, meta) {
      var M = SJ.MODES[m];
      return '<button class="mode-card ' + m + '" data-mode="' + m + '"><img class="art" src="photos/' + M.photo + '.webp" alt="">' +
        '<div class="kicker">' + M.kicker + "</div><h2>" + M.name + "</h2><p>" + esc(M.tagline) + '</p><div class="meta">' + meta + "</div></button>";
    }
    return {
      mode: "home", html: html,
      mount: function (root) {
        wireNav(root);
        root.querySelector("[data-go=settings]").addEventListener("click", function () { U.show("settings", {}, { reset: true, replace: true }); });
        root.querySelectorAll("[data-mode]").forEach(function (b) { b.addEventListener("click", function () { openSetup(b.getAttribute("data-mode")); }); });
        var r = root.querySelector("#resume");
        if (r) r.addEventListener("click", function () { U.show("chant", { resume: act }); });
      }
    };
  };

  /* ================================================================ SETUP SHEET */
  function openSetup(mode) {
    var s = S.settings, M = SJ.MODES[mode];
    var left = Math.max(1, s.dailyGoal - S.today().rounds);
    var cfg = { rounds: S.today().rounds >= s.dailyGoal ? 4 : left, voice: s.voice, mala: S.heartfulNext() };
    var prevMode = document.body.className;
    U.setMode(mode);
    var api = U.openSheet('<div id="setup"></div>', function (el, api) {
      function draw() {
        var html = "<h3>" + M.name + '</h3><div class="sub">' + esc(M.tagline) + "</div>" +
          '<div class="field"><div class="lbl">MALAS IN THIS SITTING</div><div class="stepper"><button data-r="-1">−</button><div class="v">' + cfg.rounds +
          '</div><button data-r="1">+</button><div class="u">' + (cfg.rounds * 108).toLocaleString(SJ.locale()) + " mantras<br>≈ " + estimate() + "</div></div></div>";
        if (mode === "heartful") {
          html += '<div class="field"><div class="lbl">BEGIN WITH</div><div class="mala-chips">' + C.bhavanas.map(function (b) {
            return '<button class="chip ' + (b.n === cfg.mala ? "on" : "") + '" data-mala="' + b.n + '"><b>' + b.n + "</b><span>" + esc(b.name) + "</span></button>";
          }).join("") + "</div></div>";
        }
        if (mode === "spiritful") {
          html += '<div class="field"><div class="lbl">COLOUR</div><div class="chips">' + SJ.SPIRIT_HUES.map(function (h) {
            return '<button class="chip ' + (SJ.spiritHue() === h[1] ? "on" : "") + '" data-hue="' + h[1] + '"><span style="display:inline-block;width:12px;height:12px;border-radius:50%;margin-right:6px;background:hsl(' + h[1] + ',75%,60%)"></span>' + h[0] + "</button>";
          }).join("") + "</div></div>";
        }
        html += '<div class="field"><div class="lbl">CHANT WITH</div><div class="seg"><button data-v="prabhupada" class="' + (cfg.voice === "prabhupada" ? "on" : "") + '">Śrīla Prabhupāda</button>' +
          '<button data-v="silent" class="' + (cfg.voice === "silent" ? "on" : "") + '">Silent · my own pace</button></div></div>';
        if (cfg.voice === "prabhupada") {
          html += '<div class="field"><div class="row"><div class="rl"><b>Speed · ' + s.speed.toFixed(2) + '×</b><small>Pitch stays natural at every speed</small></div><button class="btn ghost small" id="spd">Adjust</button></div>' +
            '<div class="row"><div class="rl"><b>Voice pitch · ' + esc(SJ.pitchLabel(s.pitchKey)) + '</b><small>Speed and count stay the same</small></div><button class="btn ghost small" id="pit">Change</button></div></div>' +
            '<div class="field"><div class="lbl">PAÑCA-TATTVA MANTRA</div><div class="seg"><button data-im="off" class="' + (s.introMode === "off" ? "on" : "") + '">Off</button><button data-im="first" class="' + (s.introMode === "first" ? "on" : "") + '">Before 1st mala</button><button data-im="every" class="' + (s.introMode === "every" ? "on" : "") + '">Every mala</button></div></div>';
        } else {
          html += '<div class="field"><div class="lbl">COUNT BEADS BY</div><div class="seg"><button data-sc="voice" class="' + (s.silentCount === "voice" ? "on" : "") + '">My voice</button><button data-sc="tap" class="' + (s.silentCount === "tap" ? "on" : "") + '">Tapping</button>' +
            '<button data-sc="auto" class="' + (s.silentCount === "auto" ? "on" : "") + '">Steady pace</button></div>' +
            (s.silentCount === "auto" ? '<div class="row" style="margin-top:8px"><div class="rl"><b>' + s.silentPace + ' mantras a minute</b><small>≈ ' + Math.round(108 / s.silentPace) + ' min per mala</small></div></div><input type="range" min="6" max="30" step="1" value="' + s.silentPace + '" id="pace">' :
             s.silentCount === "voice" ? '<small class="muted" style="display:block;margin-top:8px">Chant aloud: the phone listens and counts each mantra, on the phone itself (nothing is uploaded). ' +
               (s.voicePeriod ? "It knows your pace (" + s.voicePeriod.toFixed(1) + " s a mantra) and keeps adapting. " : "The first time, tap the counter after each of your first 3 mantras so it learns your pace. ") +
               'Use −1 or a volume key to correct a count. Beta.</small>' + (s.voicePeriod ? '<button class="btn ghost small" id="recal" style="margin-top:8px">Learn my pace again</button>' : "") :
              '<small class="muted" style="display:block;margin-top:8px">Tap the bead ring—or press a volume key—after each mantra.</small>') + "</div>";
        }
        html += '<button class="btn block" id="go" style="margin-top:24px">' + U.icons.play.replace("<svg", '<svg style="width:20px;height:20px"') + " Begin " + (mode === "heartful" ? "with Mala " + cfg.mala : "") + "</button>";
        el.querySelector("#setup").innerHTML = html;
        el.querySelectorAll("[data-r]").forEach(function (b) { b.onclick = function () { cfg.rounds = Math.max(1, Math.min(64, cfg.rounds + +b.getAttribute("data-r"))); draw(); }; });
        el.querySelectorAll("[data-hue]").forEach(function (b) { b.onclick = function () { s.spiritHue = +b.getAttribute("data-hue"); S.save(); U.setMode("spiritful"); draw(); }; });
        el.querySelectorAll("[data-mala]").forEach(function (b) { b.onclick = function () { cfg.mala = +b.getAttribute("data-mala"); draw(); }; });
        el.querySelectorAll("[data-v]").forEach(function (b) { b.onclick = function () { cfg.voice = b.getAttribute("data-v"); s.voice = cfg.voice; S.save(); draw(); }; });
        el.querySelectorAll("[data-sc]").forEach(function (b) { b.onclick = function () { s.silentCount = b.getAttribute("data-sc"); S.save(); draw(); }; });
        el.querySelectorAll("[data-im]").forEach(function (b) { b.onclick = function () { s.introMode = b.getAttribute("data-im"); S.save(); draw(); }; });
        var pi = el.querySelector("#pit"); if (pi) pi.onclick = function () { SJ.openPitchSheet(null, draw); };
        var rc = el.querySelector("#recal"); if (rc) rc.onclick = function () { s.voicePeriod = 0; S.save(); draw(); };
        var pc = el.querySelector("#pace"); if (pc) { U.rangeFill(pc); pc.oninput = function () { s.silentPace = +pc.value; S.save(); draw(); }; }
        var sp = el.querySelector("#spd"); if (sp) sp.onclick = function () { openSpeedSheet(null, draw); };
        el.querySelector("#go").onclick = function () {
          api.close();
          U.show("chant", { mode: mode, rounds: cfg.rounds, mala: cfg.mala, voice: cfg.voice });
        };
      }
      function estimate() {
        var secs = cfg.voice === "silent" ? (s.silentCount === "auto" ? 108 * 60 / s.silentPace : 108 * (s.silentCount === "voice" && s.voicePeriod ? s.voicePeriod : 6)) : 108 * SJ.JapaEngine.mantraSeconds(C.timing) / s.speed;
        return U.fmtTime(secs * 1000 * cfg.rounds, true);
      }
      draw();
    }, { onClose: function () { if (U.current && U.current.name === "home") document.body.className = prevMode; } });
    return api;
  }
  SJ.openSetup = openSetup;

  /* ================================================================ SPEED SHEET */
  function openSpeedSheet(engine, onChange) {
    var s = S.settings, mSec = SJ.JapaEngine.mantraSeconds(C.timing);
    var presets = [["Gentle", 0.8], ["Natural", 1.0], ["Steady", 1.15], ["Brisk", 1.3], ["Fast", 1.5]];
    var taps = [];
    U.openSheet('<h3>Chanting speed</h3><div class="sub">Śrīla Prabhupāda\'s voice keeps its natural pitch. The bead count follows the voice exactly at any speed.</div>' +
      '<div class="speed-big" id="sv"></div><div class="speed-meta" id="sm"></div>' +
      '<div class="speed-row"><button class="stepbtn" data-d="-0.05">−</button><input type="range" min="0.5" max="1.75" step="0.01" id="sr"><button class="stepbtn" data-d="0.05">+</button></div>' +
      '<div class="chips" style="justify-content:center;margin-top:12px">' + presets.map(function (p) { return '<button class="chip" data-p="' + p[1] + '">' + p[0] + "<small>" + p[1].toFixed(2) + "×</small></button>"; }).join("") + "</div>" +
      '<div class="tap-pad"><b>Match my pace</b><div class="muted" style="font-size:13.5px;margin-top:4px">Chant aloud at your natural speed and tap once at the start of each mantra. After 4 taps the speed is set for you.</div>' +
      '<button class="big" id="tap">Tap at each “Hare Kṛṣṇa”</button></div>',
      function (el) {
        var r = el.querySelector("#sr");
        function set(v, fromSlider) {
          v = Math.max(0.5, Math.min(1.75, Math.round(v * 100) / 100));
          s.speed = v; S.save();
          if (engine) engine.setSpeed(v);
          if (!fromSlider) r.value = v;
          U.rangeFill(r);
          el.querySelector("#sv").textContent = v.toFixed(2) + "×";
          var per = mSec / v;
          el.querySelector("#sm").textContent = "≈ " + U.fmtTime(per * 108 * 1000) + " per mala · " + (60 / per).toFixed(1) + " mantras a minute";
          el.querySelectorAll("[data-p]").forEach(function (b) { b.classList.toggle("on", Math.abs(+b.getAttribute("data-p") - v) < 0.001); });
          if (onChange) onChange(v);
        }
        r.addEventListener("input", function () { set(+r.value, true); });
        el.querySelectorAll("[data-d]").forEach(function (b) { b.onclick = function () { set(s.speed + +b.getAttribute("data-d")); }; });
        el.querySelectorAll("[data-p]").forEach(function (b) { b.onclick = function () { set(+b.getAttribute("data-p")); }; });
        var tb = el.querySelector("#tap");
        tb.onclick = function () {
          var now = performance.now();
          if (taps.length && now - taps[taps.length - 1] > 12000) taps = [];
          taps.push(now);
          U.native.tick();
          if (taps.length < 5) { tb.textContent = "Tap " + (5 - taps.length) + " more…"; return; }
          var iv = []; for (var i = 1; i < taps.length; i++) iv.push(taps[i] - taps[i - 1]);
          var avg = iv.reduce(function (a, b) { return a + b; }, 0) / iv.length / 1000;
          set(mSec / avg);
          tb.textContent = "Set to " + s.speed.toFixed(2) + "× — tap again to re-measure";
          taps = [];
        };
        set(s.speed);
      });
  }
  SJ.openSpeedSheet = openSpeedSheet;

  /* quote box: from see-through to solid (used in the text, photo and settings screens) */
  function quoteBoxField() {
    return '<div class="field no-drag"><div class="lbl">QUOTE BOX</div><div class="speed-row" style="margin-top:0"><span class="muted" style="font-size:12.5px;width:72px">See-through</span><input type="range" min="0" max="1" step="0.05" class="qa-range"><span class="muted" style="font-size:12.5px;width:44px;text-align:right">Solid</span></div></div>';
  }
  function counterField() {
    return '<div class="field no-drag"><div class="lbl">COUNTER</div><div class="speed-row" style="margin-top:0"><span class="muted" style="font-size:12.5px;width:72px">Faint</span><input type="range" min="0.15" max="1" step="0.05" class="ra-range"><span class="muted" style="font-size:12.5px;width:44px;text-align:right">Clear</span></div></div>';
  }
  function wireCounter(el) {
    var s = S.settings, r = el.querySelector(".ra-range"); if (!r) return;
    r.value = s.ringOpacity == null ? 1 : s.ringOpacity; U.rangeFill(r);
    r.addEventListener("input", function () { s.ringOpacity = +r.value; U.rangeFill(r); document.documentElement.style.setProperty("--ra", String(s.ringOpacity)); S.save(); });
  }
  function wireQuoteBox(el) {
    var s = S.settings, r = el.querySelector(".qa-range"); if (!r) return;
    r.value = s.quoteOpacity == null ? 0.58 : s.quoteOpacity; U.rangeFill(r);
    r.addEventListener("input", function () { s.quoteOpacity = +r.value; U.rangeFill(r); document.documentElement.style.setProperty("--qa", String(s.quoteOpacity)); S.save(); });
    wireCounter(el);
  }
  SJ.quoteBoxField = quoteBoxField; SJ.wireQuoteBox = wireQuoteBox; SJ.counterField = counterField;

  /* ================================================================ TEXT SIZE SHEET */
  function openFontSheet(onChange) {
    var s = S.settings;
    U.openSheet('<h3>Text size</h3><div class="sub">Changes the text of the quotes, bhāvanās and library. The counter and buttons keep their size.</div>' +
      '<div class="textsize-preview"><div class="q">Hear the full mantra as one single sound.</div></div>' +
      '<div class="speed-row"><button class="stepbtn" data-fs="-1" style="font-family:var(--serif)">A−</button><input type="range" min="0.85" max="1.8" step="0.05" id="fsr"><button class="stepbtn" data-fs="1" style="font-family:var(--serif);font-size:26px">A+</button></div>' +
      quoteBoxField() + counterField() +
      '<div class="divider" style="margin-top:14px"></div>' +
      '<div class="row"><div class="rl"><b>Show the mahā-mantra</b><small>Under the quotes</small></div><button class="switch ' + (s.showMantra ? "on" : "") + '" id="sm"></button></div>' +
      '<div class="field" style="margin-top:6px"><div class="lbl">MANTRA SCRIPT</div><div class="seg"><button data-ms="hindi" class="' + (s.mantraScript === "hindi" ? "on" : "") + '" style="font-family:var(--deva);font-size:17px">हिन्दी</button><button data-ms="roman" class="' + (s.mantraScript !== "hindi" ? "on" : "") + '">English (Roman)</button></div></div>' +
      '<div class="row"><div class="rl"><b>Light theme</b><small>For daytime chanting</small></div><button class="switch ' + (s.theme === "light" ? "on" : "") + '" id="th"></button></div>',
      function (el) {
        var r = el.querySelector("#fsr"); r.value = s.fontScale; U.rangeFill(r); wireQuoteBox(el);
        r.addEventListener("input", function () { U.setFontScale(+r.value); U.rangeFill(r); onChange && onChange(); });
        el.querySelectorAll("[data-fs]").forEach(function (b) { b.onclick = function () { r.value = U.setFontScale(s.fontScale + 0.05 * +b.getAttribute("data-fs")); U.rangeFill(r); onChange && onChange(); }; });
        el.querySelector("#sm").onclick = function () { s.showMantra = !s.showMantra; S.save(); this.classList.toggle("on", s.showMantra); onChange && onChange(); };
        el.querySelectorAll("[data-ms]").forEach(function (b) { b.onclick = function () { s.mantraScript = b.getAttribute("data-ms"); S.save(); el.querySelectorAll("[data-ms]").forEach(function (x) { x.classList.toggle("on", x === b); }); onChange && onChange(); }; });
        el.querySelector("#th").onclick = function () {
          s.theme = s.theme === "light" ? "dark" : "light"; S.save(); this.classList.toggle("on", s.theme === "light");
          U.setMode((U.current && U.current.mode) || "home"); onChange && onChange();
        };
      });
  }
  SJ.openFontSheet = openFontSheet;

  /* ================================================================ PHOTO SHEET */
  function openPhotoSheet(onChange) {
    var ph = S.settings.photo;
    var autos = [[0, "Off"], [4, "4 beads"], [8, "8 beads"], [18, "18 beads"], [108, "Each round"]];
    var sets = [["all", "All"], ["caitanya", "Śrī Caitanya"], ["prabhupada", "Śrīla Prabhupāda"]];
    U.openSheet('<h3>Background photo</h3><div class="sub">Fade the photo in or out, choose one, or let it change as you chant. You can also swipe the handle on the right edge while chanting.</div>' +
      '<div class="photo-preview"><img id="pv" alt=""><div class="q">Chant, and hear that very chant.</div></div>' +
      '<div class="row" style="margin-top:6px"><div class="rl"><b>Show photo</b></div><button class="switch ' + (ph.on ? "on" : "") + '" id="pon"></button></div>' +
      '<div class="field" style="margin-top:4px"><div class="lbl">PHOTO VISIBILITY</div><div class="speed-row" style="margin-top:0"><button class="stepbtn" data-pv="-1">−</button><input type="range" min="0.05" max="1" step="0.05" id="pvr"><button class="stepbtn" data-pv="1">+</button></div></div>' +
      quoteBoxField() + counterField() +
      '<div class="field"><div class="lbl">CHANGE AUTOMATICALLY EVERY</div><div class="chips">' + autos.map(function (a) { return '<button class="chip" data-auto="' + a[0] + '">' + a[1] + "</button>"; }).join("") + "</div></div>" +
      '<div class="field"><div class="lbl">PHOTOS OF</div><div class="chips">' + sets.map(function (a) { return '<button class="chip" data-set="' + a[0] + '">' + a[1] + "</button>"; }).join("") + "</div></div>" +
      '<div class="photo-grid" id="pg"></div>',
      function (el) {
        var r = el.querySelector("#pvr");
        function paint() {
          el.querySelector("#pv").src = SJ.photos.src(ph.id);
          el.querySelector("#pv").style.opacity = ph.on ? ph.visibility : 0;
          r.value = ph.visibility; U.rangeFill(r);
          el.querySelector("#pon").classList.toggle("on", ph.on);
          el.querySelectorAll("[data-auto]").forEach(function (b) { b.classList.toggle("on", +b.getAttribute("data-auto") === ph.auto); });
          el.querySelectorAll("[data-set]").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-set") === ph.set); });
          el.querySelectorAll("#pg button").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-id") === ph.id); });
          SJ.photos.refresh(); onChange && onChange();
        }
        function grid() {
          el.querySelector("#pg").innerHTML = SJ.photos.list().map(function (p) {
            return '<button data-id="' + p.id + '" aria-label="' + esc(p.caption) + '"><img loading="lazy" src="' + SJ.photos.thumb(p.id) + '" alt=""></button>';
          }).join("");
          el.querySelectorAll("#pg button").forEach(function (b) { b.onclick = function () { ph.id = b.getAttribute("data-id"); ph.on = true; S.save(); paint(); }; });
        }
        r.addEventListener("input", function () { ph.visibility = +r.value; ph.on = true; S.save(); paint(); });
        el.querySelectorAll("[data-pv]").forEach(function (b) { b.onclick = function () { ph.visibility = Math.max(0.05, Math.min(1, Math.round((ph.visibility + 0.05 * +b.getAttribute("data-pv")) * 100) / 100)); ph.on = true; S.save(); paint(); }; });
        el.querySelector("#pon").onclick = function () { ph.on = !ph.on; S.save(); paint(); };
        el.querySelectorAll("[data-auto]").forEach(function (b) { b.onclick = function () { ph.auto = +b.getAttribute("data-auto"); S.save(); paint(); }; });
        el.querySelectorAll("[data-set]").forEach(function (b) { b.onclick = function () {
          ph.set = b.getAttribute("data-set"); var l = SJ.photos.list(); if (!l.some(function (x) { return x.id === ph.id; })) ph.id = l[0].id;
          S.save(); grid(); paint(); }; });
        grid(); paint(); wireQuoteBox(el);
      });
  }
  SJ.openPhotoSheet = openPhotoSheet;

  /* ================================================================ BEAD STYLE SHEET */
  function openBeadSheet(onChange) {
    var s = S.settings;
    U.openSheet('<h3>Beads</h3><div class="sub">The look of the mala around the counter.</div><div class="bead-pick">' +
      SJ.BEAD_STYLES.map(function (b) { return '<button data-bs="' + b[0] + '" class="' + ((s.beadStyle || "tulasi") === b[0] ? "on" : "") + '">' + SJ.beadSwatch(b[0]) + "<span>" + b[1] + "</span></button>"; }).join("") + "</div>",
      function (el, api) {
        el.querySelectorAll("[data-bs]").forEach(function (b) { b.onclick = function () { s.beadStyle = b.getAttribute("data-bs"); S.save(); if (onChange) onChange(s.beadStyle); api.close(); }; });
      });
  }
  SJ.openBeadSheet = openBeadSheet;

  /* ================================================================ PROGRESS */
  SJ.screens.progress = function () {
    var st = S.streak(), tot = S.totals(), t = S.today(), goal = S.settings.dailyGoal;
    var days14 = S.lastDays(14), max = Math.max(goal, 1);
    days14.forEach(function (d) { max = Math.max(max, d.data.rounds); });
    var KINDS = SJ.MODE_ORDER.concat(["manual"]), COL = SJ.MODE_COLORS;
    var kindName = function (m) { return m === "manual" ? "Added by hand" : SJ.MODES[m].name; };
    var bars = days14.map(function (d) {
      var r = d.data.rounds, mm = d.data.modes || {}, segs = "";
      KINDS.forEach(function (m) { if (mm[m]) segs += '<i style="flex:' + mm[m] + ';background:' + COL[m] + '"></i>'; });
      var h = r ? Math.max(4, r / max * 100) : 3;
      return '<div class="bcol"><div class="bar stack ' + (r === 0 ? "zero" : r >= goal ? "goal" : "") + '" style="height:' + h + '%" title="' + r + '">' + segs + '</div><div class="lbl">' + wdLetter(d.date) + "</div></div>";
    }).join("");
    var tm = t.modes || {}, todayRows = KINDS.filter(function (m) { return tm[m]; }).map(function (m) {
      return '<div class="row" style="min-height:34px"><span><i class="dot" style="background:' + COL[m] + '"></i>' + esc(kindName(m)) + "</span><b>" + tm[m] + "</b></div>";
    }).join("");
    // 16-week heat map, aligned to weeks
    var start = S.addDays(new Date(), -(7 * 15 + new Date().getDay()));
    var cells = "";
    for (var i = 0; i < 16 * 7; i++) {
      var dt = S.addDays(start, i), k = S.dayKey(dt), r = (S.state.days[k] || {}).rounds || 0;
      var lv = r === 0 ? "" : r < 4 ? "l1" : r < 8 ? "l2" : r < goal ? "l3" : "l4";
      cells += dt > new Date() ? '<i style="opacity:.25"></i>' : '<i class="' + lv + '" title="' + k + ": " + r + '"></i>';
    }
    var modes = {};
    Object.keys(S.state.days).forEach(function (k) { var m = S.state.days[k].modes || {}; Object.keys(m).forEach(function (x) { modes[x] = (modes[x] || 0) + m[x]; }); });
    var mt = KINDS.reduce(function (a, m) { return a + (modes[m] || 0); }, 0) || 1;
    var hist = S.state.history.slice(0, 20).map(function (h) {
      var M = SJ.MODES[h.mode] || (h.mode === "manual" ? { name: "added by hand", photo: "p001" } : { name: h.mode, art: "lotus" });
      var d = new Date(h.end || h.start);
      return '<div class="sess"><div class="ic" style="background-image:url(photos/t/' + (M.photo || "p001") + '.webp)"></div><div class="d"><b>' + h.rounds + " mala" + (h.rounds === 1 ? "" : "s") + " · " + esc(M.name) +
        "</b><small>" + d.toLocaleDateString(SJ.locale(), { day: "numeric", month: "short" }) + " · " + d.toLocaleTimeString(SJ.locale(), SJ.lang === "hi" ? { hour: "2-digit", minute: "2-digit", hour12: false } : { hour: "numeric", minute: "2-digit" }) + " · " + U.fmtTime(h.ms, true) +
        "</small>" + (h.reflection ? '<div class="nt">' + esc(h.reflection) + (h.note ? " — " + esc(h.note) : "") + "</div>" : (h.note ? '<div class="nt">' + esc(h.note) + "</div>" : "")) + "</div></div>";
    }).join("") || '<div class="muted" style="padding:10px 0">Your sessions will appear here.</div>';
    var ins = S.insights();
    var html = '<div class="topbar"><div class="t"><div class="h" style="font-size:20px">Your japa</div></div></div><div class="scroll">' +
      '<div class="stat-grid">' +
      '<div class="stat"><b>' + t.rounds + " / " + goal + "</b><small>malas today</small></div>" +
      '<div class="stat"><b>' + st.current + "</b><small>day streak · best " + st.best + "</small></div>" +
      '<div class="stat"><b>' + tot.rounds.toLocaleString(SJ.locale()) + "</b><small>malas in total · " + (tot.rounds * 108).toLocaleString(SJ.locale()) + " Names</small></div>" +
      '<div class="stat"><b>' + U.fmtTime(tot.ms, true) + "</b><small>with Nāma Prabhu · " + tot.days + " day" + (tot.days === 1 ? "" : "s") + "</small></div></div>" +
      '<div class="stat-grid" style="margin-top:10px"><div class="stat"><b>' + ins.best + '</b><small>most malas in a day' + (ins.bestDay ? " · " + new Date(ins.bestDay + "T00:00:00").toLocaleDateString(SJ.locale(), { day: "numeric", month: "short" }) : "") + '</small></div>' +
      '<div class="stat"><b>' + ins.avg30 + '</b><small>malas a day · last 30 days</small></div></div>' +
      '<div class="section-title">Today · all kinds of japa together</div><div class="card">' +
      (todayRows ? todayRows + '<div class="row" style="min-height:34px;border-top:1px solid var(--border)"><span><b>Total</b></span><b>' + t.rounds + " of " + goal + "</b></div>"
                 : '<div class="muted">No malas yet today. Every kind of japa you save adds to the same daily total.</div>') + "</div>" +
      '<button class="btn ghost block" id="addm" style="margin-top:12px">' + ic.plus + ' Add malas chanted elsewhere</button>' +
      '<div class="section-title">Last 14 days</div><div class="card"><div class="bars">' + bars + '</div><div class="legend kinds">' +
      KINDS.map(function (m) { return '<span><i style="background:' + COL[m] + '"></i>' + esc(m === "manual" ? "By hand" : SJ.MODES[m].name.replace(" Japa", "").replace(" Soulful", "")) + "</span>"; }).join("") + "</div></div>" +
      '<div class="section-title">16 weeks</div><div class="card"><div class="heat">' + cells + '</div><div class="legend">Less <i style="background:var(--ring-off)"></i><i class="l1" style="background:var(--accent);opacity:.35"></i><i style="background:var(--accent);opacity:.65"></i><i style="background:var(--accent)"></i><i style="background:var(--heard)"></i> ' + goal + "+</div></div>" +
      '<div class="section-title">By way of chanting</div><div class="card"><div class="split">' +
      KINDS.map(function (m) { return '<span style="width:' + ((modes[m] || 0) / mt * 100) + "%;background:" + COL[m] + '"></span>'; }).join("") + "</div>" +
      KINDS.map(function (m) { return '<div class="row" style="min-height:34px"><span><i class="dot" style="background:' + COL[m] + '"></i>' + esc(kindName(m)) + "</span><b>" + (modes[m] || 0) + "</b></div>"; }).join("") + "</div>" +
      '<div class="section-title">Recent sessions</div><div class="card" style="padding:4px 16px">' + hist + "</div>" +
      "</div>" + navBar("progress");
    return { mode: "home", html: html, mount: function (root) { wireNav(root); root.querySelector("#addm").onclick = openAddManual; } };
  };

  /* Add rounds chanted without the app (on beads, in the temple…) */
  function openAddManual() {
    var n = 4, day = S.dayKey(), days = [];
    for (var i = 0; i < 7; i++) { var dt = S.addDays(new Date(), -i); days.push([S.dayKey(dt), i === 0 ? "Today" : i === 1 ? "Yesterday" : dt.toLocaleDateString(SJ.locale(), { weekday: "short", day: "numeric" })]); }
    U.openSheet('<h3>Add malas</h3><div class="sub">Rounds you chanted on your beads without the app. They count towards your goal and streak.</div><div id="am"></div>', function (el, api) {
      function draw() {
        el.querySelector("#am").innerHTML = '<div class="field"><div class="lbl">DAY</div><div class="chips">' + days.map(function (d) { return '<button class="chip ' + (d[0] === day ? "on" : "") + '" data-day="' + d[0] + '">' + d[1] + "</button>"; }).join("") + "</div></div>" +
          '<div class="field"><div class="lbl">MALAS</div><div class="stepper"><button data-n="-1">−</button><div class="v">' + n + '</div><button data-n="1">+</button><div class="u">' + (n * 108).toLocaleString(SJ.locale()) + " mantras</div></div></div>" +
          '<button class="btn block" id="addgo" style="margin-top:22px">Add ' + n + " mala" + (n === 1 ? "" : "s") + "</button>";
        el.querySelectorAll("[data-day]").forEach(function (b) { b.onclick = function () { day = b.getAttribute("data-day"); draw(); }; });
        el.querySelectorAll("[data-n]").forEach(function (b) { b.onclick = function () { n = Math.max(1, Math.min(64, n + +b.getAttribute("data-n"))); draw(); }; });
        el.querySelector("#addgo").onclick = function () { S.addManual(day, n); api.close(); U.show("progress", {}, { replace: true }); U.toast(n + " mala" + (n === 1 ? "" : "s") + " added. Hare Kṛṣṇa!"); };
      }
      draw();
    });
  }
  SJ.openAddManual = openAddManual;

  /* ================================================================ LIBRARY */
  var libTab = "bhavanas";
  function bookOr(it) { return it.meaning; }
  SJ.screens.library = function (p) {
    if (p && p.tab) libTab = p.tab;
    var tabs = [["bhavanas", "16 Bhāvanās"], ["anchoring", "Anchoring"], ["mindful", "Golden instructions"], ["aparadha", "Ten offences"], ["soulful", "Soulful reminders"], ["sampradaya", "Bhajana-rahasya"], ["about", "About"]];
    if (libTab === "niraparadh") libTab = "aparadha";
    function body() {
      if (libTab === "bhavanas") {
        return '<div class="muted" style="margin:2px 2px 14px;font-size:14px">One bhāvanā for each of the sixteen malas. Chanting and hearing stay in the foreground; the feeling sits quietly in the background.</div>' +
          C.bhavanas.map(function (b) {
            return '<button class="lib-item" data-bh="' + b.n + '"><span class="badge">' + b.n + '</span><div><div class="nm">' + esc(b.name) + " · " + esc(b.title) + '</div><div class="tr">' + esc(b.trigger) + "</div></div></button>";
          }).join("");
      }
      if (libTab === "anchoring") {
        return '<div class="muted" style="margin:2px 2px 6px;font-size:13.5px">Anchoring tapasya from the Soulful Japa modules: the deliberate effort of the first beads—or the first mala—of every sitting, until Nāma Prabhu\'s energy holds the attention.</div>' +
          '<div class="qlist">' + C.anchoring.map(function (q, i) { return '<div class="q"><span class="num">' + (i + 1) + '</span><div><p>' + esc(q.text) + "</p><small>" + esc(q.source) + "</small></div></div>"; }).join("") + "</div>";
      }
      if (libTab === "mindful") {
        return '<div class="qlist">' + C.mindful.map(function (q, i) { return '<div class="q"><span class="num">' + (i + 1) + '</span><div><p>' + esc(q.text) + "</p><small>" + esc(q.source) + "</small></div></div>"; }).join("") + "</div>";
      }
      if (libTab === "soulful") {
        var groups = [], last = null, intro = '<div class="muted" style="margin:2px 2px 6px;font-size:13.5px">' + C.soulful.length + " reminders from the Soulful Japa modules. One appears whenever you touch the counter while chanting.</div>";
        C.soulful.forEach(function (q) { var g = q.source.split(/ [–-] /)[0]; if (g !== last) { groups.push({ g: q.source, items: [] }); last = g; } groups[groups.length - 1].items.push(q); });
        return intro + '<div class="qlist">' + groups.map(function (gr) {
          return '<div class="group-h" style="font-size:19px">' + esc(gr.g) + "</div>" + gr.items.map(function (q) { return '<div class="q"><div><p>' + esc(q.text) + "</p></div></div>"; }).join("");
        }).join("") + "</div>";
      }
      if (libTab === "aparadha") {
        var out = '<div class="muted" style="margin:2px 2px 6px;font-size:13.5px">' + C.niraparadh.length + " verses from Śrī Harināma-cintāmaṇi by Śrīla Bhaktivinoda Ṭhākura on the ten offences to the Holy Name, with the book's translation. They are the quotes of " + esc(SJ.MODES.soulful.name) + ".</div>", cur = 0;
        C.niraparadh.forEach(function (q) {
          if (q.offence !== cur) { cur = q.offence; out += '<div class="group-h">' + cur + ". " + esc(q.offenceName) + '<small class="roman">' + esc(q.offenceRoman) + "</small></div>"; }
          out += '<div class="card verse-card" style="margin-bottom:10px"><div class="verse">' + esc(q.verse) + '</div><div class="meaning">' + esc(q.text) + '</div><div class="src">' + esc(q.source) + "</div></div>";
        });
        return out;
      }
      if (libTab === "sampradaya") {
        var gs = {}, order = [];
        C.sampradaya.items.forEach(function (it) { if (it.book === "hc") return; if (!gs[it.group]) { gs[it.group] = []; order.push(it.group); } gs[it.group].push(it); });
        return '<div class="muted" style="margin:2px 2px 6px;font-size:13.5px">Verses from Śrī Bhajana-rahasya, compiled by Śrīla Bhaktivinoda Ṭhākura, with the book\'s translation.</div>' +
          order.map(function (g) {
            return '<div class="group-h">' + esc(g) + "</div>" + gs[g].map(function (it) {
              return '<div class="card verse-card" style="margin-bottom:10px"><div style="font-weight:700;margin-bottom:8px;font-size:calc(15px * var(--fs))">' + esc(it.title) + '</div><div class="verse">' + esc(it.verse) + '</div><div class="meaning">' + esc(bookOr(it)) + '</div><div class="src">' + esc(it.source) + "</div></div>";
            }).join("");
          }).join("");
      }
      return '<div class="prose">' +
        '<h2 style="font-size:calc(30px * var(--fs))">Soulful Japa</h2><p style="margin-top:10px">Soulful Japa is the practice taught by HG Madhu Pandit Dāsa: chanting the Hare Kṛṣṇa mahā-mantra and hearing that very chant, bead after bead, as a loving service to Nāma Prabhu—Kṛṣṇa present in His Name.</p>' +
        '<p style="margin-top:12px"><b>Foreground and background.</b> The foreground (executing) mind does only two things: chants, and hears that very chant. Feelings—bhāvanās—are offered from the background mind, triggered by a glance at the reminder, never by reading or thinking during japa.</p>' +
        '<p style="margin-top:12px"><b>Four ways to chant in this app</b></p><ul><li><b>' + esc(SJ.MODES.anchoring.name) + '</b> — anchoring tapasya for the first beads or the first mala of every sitting, with 36 reminders from the modules.</li><li><b>' + esc(SJ.MODES.mindful.name) + '</b> — lock the attention on hearing, with Śrīla Prabhupāda\'s golden instructions.</li><li><b>' + esc(SJ.MODES.heartful.name) + '</b> — sixteen malas, sixteen sad-bhāvanās: from obedience and faith to begging for service.</li><li><b>' + esc(SJ.MODES.soulful.name) + '</b> — 60 verses of Śrī Harināma-cintāmaṇi on avoiding the ten offences to the Holy Name.</li></ul>' +
        '<p style="margin-top:12px">Whenever you touch the counter, one of 60 reminders from the Soulful Japa modules appears.</p>' +
        '<p style="margin-top:12px"><b>How the counter works.</b> The bead count follows the exact moment each mantra ends in Śrīla Prabhupāda\'s recording, so it stays in sync at every speed.</p>' +
        '<p style="margin-top:16px;font-size:13px" class="muted">Sources: Soulful Japa modules and training session (HG Madhu Pandit Dāsa); Śrī Bhajana-rahasya and Śrī Harināma-cintāmaṇi (Śrīla Bhaktivinoda Ṭhākura). Audio: Śrīla Prabhupāda\'s japa recording, © The Bhaktivedanta Book Trust International, used with permission. Paintings of Śrī Caitanya Mahāprabhu and Śrīla Prabhupāda from the Krishna Art library. Verse translations from the published editions of both books, used with permission. Fonts: Inter, Cormorant Garamond and Tiro Devanagari Hindi (SIL Open Font Licence).</p>' +
        '<p style="margin-top:10px" class="muted">Version ' + esc(U.native.version()) + "</p></div>";
    }
    var html = '<div class="topbar"><div class="t" style="text-align:left;padding-left:8px"><div class="h" style="font-size:20px">Library</div></div>' +
      '<div class="fontbar"><button data-fs="-1">A−</button><button data-fs="1" style="font-size:20px">A+</button></div></div>' +
      '<div class="tabs">' + tabs.map(function (t) { return '<button data-tab="' + t[0] + '" class="' + (libTab === t[0] ? "on" : "") + '">' + t[1] + "</button>"; }).join("") + "</div>" +
      '<div class="scroll" id="lib">' + body() + "</div>" + navBar("library");
    return {
      mode: "home", html: html,
      mount: function (root) {
        wireNav(root);
        function wire() {
          root.querySelectorAll("[data-bh]").forEach(function (b) { b.onclick = function () { U.show("bhavana", { n: +b.getAttribute("data-bh") }); }; });
        }
        root.querySelectorAll("[data-tab]").forEach(function (b) {
          b.onclick = function () {
            libTab = b.getAttribute("data-tab");
            root.querySelectorAll("[data-tab]").forEach(function (x) { x.classList.toggle("on", x === b); });
            var lib = root.querySelector("#lib"); lib.innerHTML = body(); lib.scrollTop = 0; wire();
          };
        });
        root.querySelectorAll("[data-fs]").forEach(function (b) { b.onclick = function () { U.setFontScale(S.settings.fontScale + 0.1 * +b.getAttribute("data-fs")); }; });
        wire();
      }
    };
  };

  /* ================================================================ BHAVANA DETAIL */
  SJ.screens.bhavana = function (p) {
    var b = C.bhavanas[p.n - 1];
    var ach = null;
    C.sampradaya.items.forEach(function (it) { if (it.id === b.acharya) ach = it; });
    var cait = SJ.photos.list("caitanya"), hero = b.n === 1 ? "p001" : cait[(b.n * 11) % cait.length].id;
    var html = '<div class="scroll" style="padding:0">' +
      '<div class="detail-hero"><img src="' + SJ.photos.src(hero) + '" alt="" style="object-position:50% 25%"><button class="icon-btn back" id="bk">' + ic.back + "</button></div>" +
      '<div class="prose" style="padding:0 20px 30px;margin-top:-30px;position:relative">' +
      '<div class="pill" style="margin-bottom:10px">Mala ' + b.n + " of 16</div>" +
      "<h2>" + esc(b.name) + '</h2><div class="muted" style="font-size:calc(17px * var(--fs));margin-top:4px">' + esc(b.title) + " — " + esc(b.trigger) + "</div>" +
      '<p style="margin-top:16px">' + esc(b.about) + "</p>" +
      '<div class="section-title" style="margin-left:0">Prayer for this mala</div><div class="prayer">' + esc(b.prayer) + "</div>" +
      (b.prayerSource ? '<div class="muted" style="font-size:12.5px;margin-top:6px">' + esc(b.prayerSource) + "</div>" : "") +
      '<div class="section-title" style="margin-left:0">In a nutshell</div><ul>' + b.nutshell.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" +
      '<div class="section-title" style="margin-left:0">Reminders during this mala</div><ol class="rem">' + b.reminders.map(function (r) { return "<li>" + esc(r.text) + "</li>"; }).join("") + "</ol>" +
      (ach ? '<div class="section-title" style="margin-left:0">From the ācāryas</div><div class="card verse-card"><div class="verse">' + esc(ach.verse) + '</div><div class="meaning">' + esc(bookOr(ach)) + '</div><div class="src">' + esc(ach.source) + "</div></div>" : "") +
      (b.moduleMala ? '<p class="muted" style="margin-top:16px;font-size:13px">In the Soulful Japa modules: ' + esc(b.moduleMala) + ".</p>" : "") +
      '<button class="btn block" id="go" style="margin-top:20px">Chant this mala now</button>' +
      "</div></div>";
    return {
      mode: "heartful", html: html,
      mount: function (root) {
        root.querySelector("#bk").onclick = function () { U.back(); };
        root.querySelector("#go").onclick = function () { U.show("chant", { mode: "heartful", rounds: 1, mala: b.n, voice: S.settings.voice }); };
      }
    };
  };

  /* ================================================================ SETTINGS */
  SJ.SOUNDS = [["temple_bell", "Temple bell"], ["bell", "Bell"], ["service_bell", "Service bell"], ["hk_tone", "Hare Kṛṣṇa tone"], ["hk_tone2", "Hare Kṛṣṇa tone 2"], ["none", "No sound"]];
  SJ.screens.settings = function () {
    var s = S.settings, problems = "";
    try { if (window.Android && Android.problemReport) problems = Android.problemReport() || ""; } catch (e) {}
    function row(id, title, sub, on) { return '<div class="row"><div class="rl"><b>' + title + "</b>" + (sub ? "<small>" + sub + "</small>" : "") + '</div><button class="switch ' + (on ? "on" : "") + '" data-sw="' + id + '"></button></div>'; }
    function chips(attr, list, cur) { return '<div class="chips">' + list.map(function (x) { return '<button class="chip ' + (String(cur) === String(x[0]) ? "on" : "") + '" data-' + attr + '="' + x[0] + '">' + x[1] + "</button>"; }).join("") + "</div>"; }
    function pad(n) { return (n < 10 ? "0" : "") + n; }
    var ph = s.photo;
    var html = '<div class="topbar"><div class="t" style="text-align:left;padding-left:8px"><div class="h" style="font-size:20px">Settings</div></div></div><div class="scroll">' +
      '<div class="section-title">Language · भाषा</div><div class="card"><div class="field" style="margin-top:0">' + langChips() + "</div></div>" +
      '<div class="section-title">Reading</div><div class="card">' +
      '<div class="row"><div class="rl"><b>Text size</b><small>Quotes and library · buttons keep their size</small></div><button class="btn ghost small" id="fs">' + Math.round(s.fontScale * 100) + "%</button></div>" +
      '<div class="field" style="margin-top:6px"><div class="lbl">MAHĀ-MANTRA SCRIPT</div>' + chips("ms", [["hindi", "हिन्दी"], ["roman", "English (Roman)"]], s.mantraScript) + "</div>" +
      row("showMantra", "Show the mahā-mantra", "Under the quotes while chanting", s.showMantra) +
      row("theme", "Light theme", "Dark is gentler for early-morning japa", s.theme === "light") +
      quoteBoxField() + counterField() + "</div>" +
      '<div class="section-title">Background photo</div><div class="card">' +
      row("photoOn", "Show photo", "Śrī Caitanya Mahāprabhu and Śrīla Prabhupāda", ph.on) +
      '<div class="field" style="margin-top:4px"><div class="lbl">PHOTO VISIBILITY</div><input type="range" min="0.05" max="1" step="0.05" value="' + ph.visibility + '" id="pvis"></div>' +
      '<div class="field"><div class="lbl">CHANGE AUTOMATICALLY EVERY</div>' + chips("pauto", [[0, "Off"], [4, "4 beads"], [8, "8 beads"], [18, "18 beads"], [108, "Each round"]], ph.auto) + "</div>" +
      '<div class="row" style="margin-top:8px"><div class="rl"><b>Choose a photo</b><small>' + SJ.photos.list("all").length + ' paintings</small></div><button class="btn ghost small" id="pick">Choose</button></div></div>' +
      '<div class="section-title">Quotes while chanting</div><div class="card">' +
      '<div class="field" style="margin-top:0"><div class="lbl">CHANGE THE QUOTE EVERY</div>' + chips("qe", [[4, "4 beads"], [8, "8 beads"], [12, "12"], [18, "18"], [27, "27"], [36, "36"]], s.quoteEvery) + '<small class="muted" style="display:block;margin-top:8px">Swipe the quote to move on yourself; after the last one they begin again.</small></div>' +
      row("offencePopup", "Soulful Japa reminder on touch", "One of 60 module reminders when you touch the counter", s.offencePopup) +
      row("acharyaGift", "Verse after each mala", "From Śrī Bhajana-rahasya and Śrī Harināma-cintāmaṇi", s.acharyaGift) + "</div>" +
      '<div class="section-title">Bell</div><div class="card">' +
      '<div class="field" style="margin-top:0"><div class="lbl">RING A BELL EVERY</div>' + chips("be", [[0, "Off"], [4, "4 beads"], [8, "8"], [18, "18"], [27, "27"], [36, "36"], [54, "54"]], s.bellEvery) + "</div>" +
      '<div class="field"><div class="lbl">BELL SOUND</div>' + chips("snd", SJ.SOUNDS, s.reminderSound) + "</div>" +
      '<div class="field"><div class="lbl">WHEN A ROUND IS COMPLETE</div>' + chips("rsnd", SJ.SOUNDS, s.roundSound) + "</div>" +
      '<div class="field"><div class="lbl">VOLUME</div><input type="range" min="0" max="1" step="0.05" value="' + s.reminderVolume + '" id="vol"></div>' +
      row("vibrate", "Vibrate with the bell", "A gentle double pulse", s.vibrate) + "</div>" +
      '<div class="section-title">Chanting</div><div class="card">' +
      '<div class="row"><div class="rl"><b>Speed</b><small>' + s.speed.toFixed(2) + "× · pitch stays natural</small></div><button class=\"btn ghost small\" id=\"spd\">Adjust</button></div>" +
      '<div class="row"><div class="rl"><b>Beads</b><small>' + (SJ.BEAD_STYLES.filter(function (b) { return b[0] === (s.beadStyle || "tulasi"); })[0] || ["", "Tulasī"])[1] + ' mala around the counter</small></div><button class="btn ghost small" id="beads">Choose</button></div>' +
      '<div class="field"><div class="lbl">PAÑCA-TATTVA MANTRA</div>' + chips("im", [["off", "Off"], ["first", "Before the 1st mala"], ["every", "Before every mala"]], s.introMode) + "</div>" +
      '<div class="row"><div class="rl"><b>Voice pitch</b><small>' + esc(SJ.pitchLabel(s.pitchKey)) + '</small></div><button class="btn ghost small" id="pitch">Change</button></div>' +
      row("mantraGlow", "Light the mahā-mantra", "Two words at a time, with the voice; touch the mantra to enlarge it", s.mantraGlow) +
      (U.native.canPip() ? row("floatOver", "Float over other apps", "A small counter stays on screen if you open another app while chanting", s.floatOver) : "") +
      row("recordRound", "Listen back after each round", "When counting by voice: the round is kept on the phone until the next one", s.recordRound) +
      (s.voicePeriod ? '<div class="row"><div class="rl"><b>Voice counting pace</b><small>' + s.voicePeriod.toFixed(1) + ' s a mantra · learnt from your chanting</small></div><button class="btn ghost small" id="vreset">Relearn</button></div>' : "") +
      row("beadHaptic", "Tick on every bead", "A light vibration for each mantra", s.beadHaptic) +
      row("keepAwake", "Keep the screen on", "While a japa session is open", s.keepAwake) + "</div>" +
      '<div class="section-title">Daily practice</div><div class="card">' +
      '<div class="row"><div class="rl"><b>Daily goal</b><small>Rounds a day</small></div><div class="stepper"><button data-goal="-1" style="width:40px;height:40px">−</button><div class="v" style="font-size:22px;min-width:40px">' + s.dailyGoal + '</div><button data-goal="1" style="width:40px;height:40px">+</button></div></div>' +
      row("notify", "Daily japa reminder", "A notification at the time you choose", s.notify.on) +
      '<div class="row ' + (s.notify.on ? "" : "hidden") + '" id="nt"><div class="rl"><b>Remind me at</b></div><input type="time" id="ntime" value="' + pad(s.notify.h) + ":" + pad(s.notify.m) + '" style="background:var(--surface2);border:0;border-radius:12px;padding:10px 12px;font-size:16px"></div></div>' +
      '<div class="section-title">About</div><div class="card">' +
      '<button class="row" id="about" style="width:100%;text-align:left"><div class="rl"><b>About Soulful Japa &amp; this app</b><small>Sources and credits</small></div>' + ic.right.replace("<svg", '<svg style="width:20px"') + "</button>" +
      '<button class="row" id="replay" style="width:100%;text-align:left"><div class="rl"><b>Show the introduction again</b></div></button>' +
      (problems ? '<div class="row"><div class="rl"><b>Problem report</b><small>The app noted a problem. Share the report with HKM Jaipur to help fix it.</small><small>' + esc(problems.split("\n")[1].slice(0, 16)) + '</small></div>' +
        '<button class="btn ghost small" id="prshare">Share</button></div>' : "") + "</div>" +
      '<p class="muted" style="text-align:center;font-size:12.5px;margin-top:20px">Soulful Japa · Hare Krishna Movement, Jaipur</p>' +
      "</div>" + navBar("settings");
    return {
      mode: "home", html: html,
      mount: function (root) {
        wireNav(root); wireLang(root);
        var prs = root.querySelector("#prshare");
        if (prs) prs.onclick = function () { try { Android.shareText(problems); Android.clearProblems(); } catch (e) {} };
        function rerender() { var sc = root.querySelector(".scroll").scrollTop; U.show("settings", {}, { replace: true }); document.querySelector("#app .scroll").scrollTop = sc; }
        function pickChip(attr, fn) { root.querySelectorAll("[data-" + attr + "]").forEach(function (b) { b.onclick = function () { fn(b.getAttribute("data-" + attr)); S.save(); root.querySelectorAll("[data-" + attr + "]").forEach(function (x) { x.classList.toggle("on", x === b); }); }; }); }
        root.querySelector("#fs").onclick = function () { openFontSheet(function () { root.querySelector("#fs").textContent = Math.round(s.fontScale * 100) + "%"; }); };
        root.querySelector("#spd").onclick = function () { openSpeedSheet(null, function () {}); };
        root.querySelector("#pick").onclick = function () { openPhotoSheet(); };
        wireQuoteBox(root);
        pickChip("im", function (v) { s.introMode = v; });
        root.querySelector("#pitch").onclick = function () { SJ.openPitchSheet(null, rerender); };
        root.querySelector("#beads").onclick = function () { openBeadSheet(function () { rerender(); }); };
        var vr = root.querySelector("#vreset"); if (vr) vr.onclick = function () { s.voicePeriod = 0; S.save(); rerender(); U.toast("Next time, tap after your first 3 mantras"); };
        root.querySelectorAll("[data-sw]").forEach(function (b) {
          b.onclick = function () {
            var k = b.getAttribute("data-sw");
            if (k === "theme") { s.theme = s.theme === "light" ? "dark" : "light"; S.save(); rerender(); return; }
            if (k === "photoOn") { ph.on = !ph.on; S.save(); b.classList.toggle("on", ph.on); SJ.photos.refresh(); return; }
            if (k === "notify") { s.notify.on = !s.notify.on; S.save(); U.native.schedule(s.notify); rerender(); if (s.notify.on && !U.native.has) U.toast("Notifications work in the Android app"); return; }
            s[k] = !s[k]; S.save(); b.classList.toggle("on", s[k]);
          };
        });
        pickChip("ms", function (v) { s.mantraScript = v; });
        pickChip("pauto", function (v) { ph.auto = +v; });
        pickChip("qe", function (v) { s.quoteEvery = +v; });
        pickChip("be", function (v) { s.bellEvery = +v; });
        pickChip("snd", function (v) { s.reminderSound = v; SJ.sound.play(v, s.reminderVolume); });
        pickChip("rsnd", function (v) { s.roundSound = v; SJ.sound.play(v, s.reminderVolume); });
        root.querySelectorAll("[data-goal]").forEach(function (b) { b.onclick = function () { s.dailyGoal = Math.max(1, Math.min(64, s.dailyGoal + +b.getAttribute("data-goal"))); S.save(); rerender(); }; });
        var pv = root.querySelector("#pvis"); U.rangeFill(pv);
        pv.oninput = function () { ph.visibility = +pv.value; ph.on = true; U.rangeFill(pv); S.save(); SJ.photos.refresh(); };
        var vol = root.querySelector("#vol"); U.rangeFill(vol);
        vol.oninput = function () { s.reminderVolume = +vol.value; U.rangeFill(vol); S.save(); };
        vol.onchange = function () { SJ.sound.play(s.reminderSound, s.reminderVolume); };
        var nt = root.querySelector("#ntime");
        nt.onchange = function () { var q = nt.value.split(":"); s.notify.h = +q[0]; s.notify.m = +q[1]; S.save(); U.native.schedule(s.notify); U.toast("Reminder set for " + nt.value); };
        root.querySelector("#about").onclick = function () { U.show("library", { tab: "about" }, { reset: true, replace: true }); };
        root.querySelector("#replay").onclick = function () { U.show("onboard", {}, { reset: true, replace: true }); };
      }
    };
  };
})();
