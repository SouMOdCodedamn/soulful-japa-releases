/* The chanting screen: bead mala counter, half-screen swipeable quotes,
   Hindi mahā-mantra, background photo with a right-edge handle, the lifetime
   score, a Soulful Japa reminder when the counter is touched, round and
   sitting panels.
   Nothing is written to history until the sitting is saved. */
(function () {
  "use strict";
  var SJ = window.SJ, C = window.SJ_CONTENT, U = SJ.ui, S = SJ.store, esc = U.esc, ic = U.icons;

  var CX = 150, R = 134;
  /* bead styles (wood colours as radial gradients); "classic" uses the mode colour */
  var BEADS = {
    tulasi: ["#F2D7A6", "#C9965A", "#7B5127"],
    neem: ["#F6E8C4", "#D6BC86", "#94783F"],
    sandal: ["#F8DDB4", "#DCA66C", "#9A6733"],
    crystal: ["#FFFFFF", "#DCE7F4", "#93A9C4"]
  };
  SJ.BEAD_STYLES = [["tulasi", "Tulasī"], ["neem", "Neem"], ["sandal", "Sandalwood"], ["crystal", "Crystal"], ["classic", "Classic"]];
  function beadDefs() {
    return "<defs>" + Object.keys(BEADS).map(function (k) {
      var c = BEADS[k];
      return '<radialGradient id="bg-' + k + '" cx="38%" cy="34%" r="70%"><stop offset="0" stop-color="' + c[0] + '"/><stop offset=".55" stop-color="' + c[1] + '"/><stop offset="1" stop-color="' + c[2] + '"/></radialGradient>';
    }).join("") + "</defs>";
  }
  SJ.beadSwatch = function (k) {
    if (k === "classic") return '<svg viewBox="0 0 20 20" class="swatch"><circle cx="10" cy="10" r="8" fill="var(--accent)"/></svg>';
    var c = BEADS[k];
    return '<svg viewBox="0 0 20 20" class="swatch"><defs><radialGradient id="sw-' + k + '" cx="38%" cy="34%" r="70%"><stop offset="0" stop-color="' + c[0] + '"/><stop offset=".55" stop-color="' + c[1] + '"/><stop offset="1" stop-color="' + c[2] + '"/></radialGradient></defs><circle cx="10" cy="10" r="8" fill="url(#sw-' + k + ')"/></svg>';
  };
  function ringSvg(markEvery) {
    var step = (360 - 14) / 107, out = [beadDefs()];
    out.push('<circle class="disc" cx="150" cy="150" r="124"/>');
    out.push('<circle class="thread" cx="150" cy="150" r="' + R + '"/>');
    out.push('<circle class="head" cx="150" cy="' + (150 - R) + '" r="8"/>');
    for (var i = 1; i <= 108; i++) {
      var a = (-90 + 7 + (i - 1) * step) * Math.PI / 180;
      var x = CX + R * Math.cos(a), y = CX + R * Math.sin(a);
      var mark = markEvery && i % markEvery === 0 && i < 108;
      out.push('<circle class="b' + (mark ? " mark" : "") + '" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (mark ? 4.8 : 4.25) + '"/>');
    }
    return '<svg viewBox="0 0 300 300">' + out.join("") + "</svg>";
  }

  function bookOr(it) { return it.meaning; }

  SJ.screens.chant = function (p) {
    var s = S.settings;
    var resume = p.resume || null;
    var mode = resume ? resume.mode : p.mode;
    var M = SJ.MODES[mode];
    var goal = resume ? resume.goal : (p.rounds || 16);
    var malaStart = resume ? resume.malaStart : (p.mala || 1);
    var voice = resume ? resume.voice : (p.voice || s.voice);
    var completed = resume ? resume.completed : 0;
    var sittingStart = resume ? resume.start : Date.now();
    var sittingDay = resume ? resume.day : S.dayKey();
    var roundsLog = resume ? (resume.log || []) : [];
    var lastMala = resume ? resume.lastMala : null;
    var engine = null, root = null, countdownTimer = null, leaving = false, hPos = 0, popupTimer = null;
    /* Starting a new sitting while another one is still open: save that one first instead of losing it. */
    var savedOld = 0;
    if (!resume && S.state.active && S.state.active.snap) savedOld = S.saveInterrupted(S.state.active) || -1;

    function malaNo(round) { return ((malaStart - 1 + round - 1) % 16) + 1; }
    function bhav(round) { return C.bhavanas[malaNo(round) - 1]; }
    function tapMode() { return voice === "silent" && s.silentCount === "tap"; }
    function voiceMode() { return voice === "silent" && s.silentCount === "voice"; }
    var vc = null, calibTaps = null, beadTimes = [], micWarned = false, lastRecording = null, listenWarned = false;

    var html =
      '<div class="chant" id="chant">' +
      '<div class="topbar"><button class="icon-btn" id="exit" aria-label="Back">' + ic.back + '</button><div class="t" id="hdr"></div>' +
      (U.native.canPip() ? '<button class="icon-btn" id="fl" aria-label="Float over other apps">' + ic.float + "</button>" : "") +
      '<button class="icon-btn" id="ph" aria-label="Background photo">' + ic.image + '</button>' +
      '<button class="icon-btn" id="aa" aria-label="Text size"><span class="aa">Aa</span></button><button class="icon-btn" id="more" aria-label="More">' + ic.more + "</button></div>" +
      '<div class="left">' +
      (mode === "heartful" ? '<button class="bhavana-pill" id="pill"></button>' : "") +
      '<div class="ring-row"><div class="ring-side"><b id="td">0</b>rounds today</div>' +
      '<div class="ring-wrap bs-' + (s.beadStyle || "tulasi") + '" id="ring">' + ringSvg(s.bellEvery || s.quoteEvery) +
      '<div class="ring-center"><div><div class="bead" id="bn">0</div><div class="of">of 108</div></div></div></div>' +
      '<div class="ring-side r"><b id="tm">0:00</b>this round</div></div>' +
      '<div class="state-line" id="st"></div><div class="mic hidden" id="mic"><i></i><span>Listening</span></div></div>' +
      '<div class="right"><div class="quote-area"><div class="quote-card" id="qc">' +
      '<div class="qtop"><div class="qlabel" id="ql"></div><div class="qcount" id="qn"></div></div>' +
      '<div class="qscroll"><div class="qinner" id="qi"><div class="qhead" id="qh"></div><div class="qverse" id="qv"></div><div class="qtext" id="qt"></div><div class="qsrc" id="qs"></div></div></div>' +
      '<div class="qnav"><button id="qprev" aria-label="Previous quote">' + ic.left + '</button><span class="hint">swipe for the next</span><button id="qnext" aria-label="Next quote">' + ic.right + "</button></div>" +
      "</div></div>" +
      '<div class="mantra" id="mantra"></div></div>' +
      '<div class="controls">' +
      '<button class="ctl" id="cl"></button>' +
      '<button class="play" id="pp" aria-label="Play or pause"></button>' +
      '<button class="ctl life-ctl" id="lt" aria-label="Lifetime rounds"><b id="lv">0</b><span>Lifetime rounds</span></button>' +
      "</div></div>" +
      '<div class="edge" id="edge" role="button" aria-label="Swipe to change the photo">' + ic.up + '<span class="grip"></span>' + ic.down + "</div>" +
      '<div class="pip-view"><div class="pip-top"><span id="pipm"></span><span id="pipr"></span></div><div class="pip-bead" id="pipb">0</div><div class="pip-of">of 108</div><div class="mantra pip-mantra" id="pipt"></div></div>';

    function $(id) { return root.querySelector("#" + id); }

    /* ---------- quote decks ---------- */
    function heartfulPool() {
      var b = bhav(engine.round), n = malaNo(engine.round), ach = null, out = [];
      C.sampradaya.items.forEach(function (it) { if (it.id === b.acharya) ach = it; });
      out.push({ label: "Mala " + n + " · " + b.name + " — " + b.title, text: b.trigger, source: b.about });
      out.push({ label: "Prayer · Mala " + n, text: b.prayer, source: b.prayerSource || "Soulful Japa training session" });
      b.reminders.forEach(function (r) { out.push({ label: b.name + " · " + b.title, text: r.text, source: r.source }); });
      b.nutshell.forEach(function (x) { out.push({ label: "In a nutshell · " + b.name, text: x, source: b.moduleMala ? "Soulful Japa modules" : "Soulful Japa training session" }); });
      if (ach) out.push({ label: "From the ācāryas", verse: ach.verse, text: bookOr(ach), source: ach.source });
      return out;
    }
    var ORD = ["", "First", "Second", "Third", "Fourth", "Fifth", "Sixth", "Seventh", "Eighth", "Ninth", "Tenth"];
    function plainPool() {
      if (mode === "soulful") {
        var per = {}, idx = {};
        C.niraparadh.forEach(function (q) { per[q.offence] = (per[q.offence] || 0) + 1; });
        return C.niraparadh.map(function (q) {
          idx[q.offence] = (idx[q.offence] || 0) + 1;
          return { label: "Verse " + idx[q.offence] + " of " + per[q.offence] + " on this offence",
                   head: { name: q.offenceName, roman: q.offenceRoman, n: q.offence, ord: ORD[q.offence] || "" },
                   verse: q.verse, text: q.text, source: q.source };
        });
      }
      if (mode === "spiritful") {
        /* the cue-card meditations in mala order, with a golden instruction or ācārya verse after every two */
        var out = [], other = C.mindful.map(function (q) { return { label: "Golden instruction", text: q.text, source: q.source }; });
        C.sampradaya.items.forEach(function (it) { other.push({ label: "From the ācāryas · " + it.title, verse: it.verse, text: bookOr(it), source: it.source }); });
        var o = 0, n = 0;
        (window.SJ_DECK || []).forEach(function (m) {
          m.items.forEach(function (it) {
            out.push({ label: "Mala " + m.mala + " · " + m.theme.split(" ")[0].replace(/-+$/, "").toLowerCase().replace(/^./, function (c) { return c.toUpperCase(); }), text: it.quote, source: "Soulful Japa cue card " + it.no + " · ISKCONBLR" });
            if (++n % 2 === 0) out.push(other[(o++ * 7) % other.length]);
          });
        });
        return out;
      }
      if (mode === "anchoring") return C.anchoring.map(function (q) { return { label: M.label, text: q.text, source: q.source }; });
      return C.mindful.map(function (q) { return { label: M.label, text: q.text, source: q.source }; });
    }
    function quoteAt(delta) {
      if (mode === "heartful") {
        var pool = heartfulPool();
        hPos = ((hPos + delta) % pool.length + pool.length) % pool.length;
        return { q: pool[hPos], pos: hPos, n: pool.length };
      }
      var arr = plainPool();
      var r = delta ? S.deckStep(mode, arr.length, false, delta) : S.deckCurrent(mode, arr.length, false);
      return { q: arr[r.index], pos: r.pos, n: arr.length };
    }
    function showQuote(delta, auto) {
      var res = quoteAt(delta), inner = $("qi"), card = $("qc");
      function apply() {
        $("ql").textContent = res.q.label;
        $("qn").textContent = (res.pos + 1) + " / " + res.n;
        var qh = $("qh");
        if (res.q.head) { qh.innerHTML = '<span class="ord">' + esc(res.q.head.ord) + ' offence</span><b>' + esc(res.q.head.name) + '</b><i>' + esc(res.q.head.roman) + "</i>"; qh.style.display = ""; }
        else { qh.innerHTML = ""; qh.style.display = "none"; }
        var v = $("qv"); v.textContent = res.q.verse || ""; v.style.display = res.q.verse ? "" : "none";
        var t = $("qt"); t.textContent = res.q.text; t.className = "qtext" + (res.q.verse ? " trans" : "") + (res.q.text.length > 190 ? " long" : "");
        $("qs").textContent = res.q.source || "";
        inner.parentNode.scrollTop = 0;
      }
      if (!delta && !auto) { apply(); return; }
      inner.style.transform = ""; inner.classList.add(delta < 0 ? "out-r" : "out-l");
      setTimeout(function () {
        apply();
        inner.classList.remove("out-l", "out-r");
        if (auto) { card.classList.remove("flash"); void card.offsetWidth; card.classList.add("flash"); }
        saveActive();
      }, 300);
    }
    function showIntroCard(on) {
      if (!on) { showQuote(0, true); return; }
      $("ql").textContent = "Pañca-tattva mahā-mantra";
      $("qn").textContent = "";
      $("qv").style.display = "none"; $("qh").style.display = "none";
      var t = $("qt");
      if (s.mantraScript === "hindi") { t.textContent = C.panchatattvaHindi; t.className = "qtext"; t.style.fontFamily = "var(--deva)"; t.style.fontWeight = "400"; }
      else { t.textContent = C.panchatattva; t.className = "qtext"; }
      $("qs").textContent = "Chanted once before japa begins";
    }
    function resetQtextFont() { var t = $("qt"); t.style.fontFamily = ""; t.style.fontWeight = ""; }

    /* ---------- ring + counters ---------- */
    var beadEls = null;
    /* Lifetime score: every full round chanted in this app (rounds added by hand
       are not counted), with the rounds of this sitting not saved yet. */
    function lifetime() {
      var n = 0, days = S.state.days;
      Object.keys(days).forEach(function (k) { var d = days[k]; n += Math.max(0, d.rounds - ((d.modes && d.modes.manual) || 0)); });
      return n + completed;
    }
    function lifetimeTxt() { return lifetime().toLocaleString(SJ.locale()); }
    function paintPip() {
      if (!document.body.classList.contains("pip") || !engine) return;
      $("pipb").textContent = engine.bead;
      $("pipm").textContent = M.name;
      $("pipr").textContent = "Round " + engine.round + "/" + goal;
    }
    function paintRing() {
      var n = engine.bead;
      for (var i = 0; i < 108; i++) {
        var el = beadEls[i];
        el.classList.toggle("on", i < n);
        el.classList.toggle("cur", i === n && (engine.state === "playing" || engine.state === "intro"));
      }
      $("bn").textContent = n;
      paintPip();
    }
    function paintState() {
      var st = engine.state, pp = $("pp");
      if (tapMode()) pp.innerHTML = '<span style="font-size:15px;font-weight:800;letter-spacing:.5px">+1</span>';
      else pp.innerHTML = st === "playing" || st === "intro" ? ic.pause : (voiceMode() ? ic.mic : ic.play);
      var label = { ready: "Tap play to begin", paused: "Paused", intro: "Pañca-tattva", playing: "", roundEnd: "Round complete" }[st] || "";
      if (tapMode() && (st === "ready" || st === "paused")) label = "Tap +1 after each mantra";
      if (voiceMode()) {
        if (st === "ready") label = "Tap the mic and chant aloud";
        else if (st === "playing" && calibTaps) label = "Tap the counter after each of your first 3 mantras (" + calibTaps.length + "/3)";
        $("mic").classList.toggle("hidden", st !== "playing");
      }
      $("st").textContent = label;
      U.native.pipState(st === "playing" || st === "intro");
      $("hdr").innerHTML = '<div class="h">' + esc(M.name) + '</div><div class="s">Round ' + engine.round + " of " + goal + "</div>";
      $("td").textContent = S.today().rounds + completed;
      $("lv").textContent = lifetimeTxt();
      var cl = $("cl");
      if (voice === "prabhupada") cl.innerHTML = "<b>" + s.speed.toFixed(2) + "×</b><span>Speed</span>";
      else if (s.silentCount === "auto") cl.innerHTML = "<b>" + s.silentPace + "</b><span>per min</span>";
      else if (voiceMode()) cl.innerHTML = "<b>−1</b><span>Correct</span>";
      else cl.innerHTML = "<b>−1</b><span>Undo</span>";
      if (mode === "heartful") {
        var b = bhav(engine.round);
        $("pill").innerHTML = '<span class="n">' + malaNo(engine.round) + '</span><span><div class="nm">' + esc(b.name) + " · " + esc(b.title) + '</div><div class="tr">' + esc(b.trigger) + "</div></span>";
      }
      paintRing();
    }
    /* the mahā-mantra as 8 two-word pairs: Hare Kṛṣṇa | Hare Kṛṣṇa | Kṛṣṇa Kṛṣṇa | Hare Hare | Hare Rāma | … */
    function mantraPairs() { var m = s.mantraScript === "hindi" ? C.mantraHindi : C.mantra, w = m.join(" ").split(/\s+/), out = []; for (var i = 0; i < 16; i += 2) out.push(w[i] + " " + w[i + 1]); return out; }
    function mantraHtml(lines) {
      var p = mantraPairs(), h = "";
      for (var l = 0; l < lines; l++) {
        var per = 8 / lines; h += '<span class="ln">';
        for (var j = l * per; j < (l + 1) * per; j++) h += '<span class="pr" data-p="' + j + '">' + esc(p[j]) + "</span>" + (j < (l + 1) * per - 1 ? " " : "");
        h += "</span>";
      }
      return h;
    }
    function paintMantra() {
      var el = $("mantra");
      if (!s.showMantra) { el.classList.add("hidden"); return; }
      el.classList.remove("hidden");
      var hi = s.mantraScript === "hindi";
      el.className = "mantra" + (hi ? " deva" : "") + (s.mantraGlow ? " glow" : "");
      el.innerHTML = mantraHtml(2);
      var pop = document.querySelector(".mantra-pop .big");
      if (pop) { pop.className = "big" + (hi ? " deva" : ""); pop.innerHTML = mantraHtml(4); }
      lastPair = -2;
    }
    /* which pair is sounding: exact for Śrīla Prabhupāda's recording, paced otherwise */
    var lastPair = -2, glowRaf = null, lastBeadAt = 0;
    function currentPair() {
      if (engine.state !== "playing") return engine.state === "paused" ? lastPair : -1;
      if (voice === "prabhupada") return engine.mantraPair();
      var per = voiceMode() && vc && vc.periodSec() ? vc.periodSec() * 1000 : s.silentCount === "auto" ? 60000 / s.silentPace : (s.voicePeriod || 4.2) * 1000;
      if (!lastBeadAt) return -1;
      return Math.max(0, Math.min(7, Math.floor((Date.now() - lastBeadAt) / per * 8)));
    }
    function glowTick() {
      glowRaf = requestAnimationFrame(glowTick);
      if (!s.mantraGlow || !engine) return;
      var p = currentPair();
      if (p === lastPair) return;
      lastPair = p;
      document.querySelectorAll(".mantra .pr, .mantra-pop .pr, .pip-mantra .pr").forEach(function (e) {
        var k = +e.getAttribute("data-p"); e.classList.toggle("lit", k === p); e.classList.toggle("done", p >= 0 && k < p);
      });
    }
    function openMantraPop() {
      if (document.querySelector(".mantra-pop")) return;
      var el = document.createElement("div");
      el.className = "mantra-pop";
      el.innerHTML = '<div class="card-m" role="dialog" aria-label="Mahā-mantra"><div class="big' + (s.mantraScript === "hindi" ? " deva" : "") + '">' + mantraHtml(4) + '</div><div class="hint">Two words at a time, with the voice · touch outside to close</div></div>';
      el.addEventListener("click", function (e) { if (!e.target.closest(".card-m")) closeMantraPop(); });
      document.body.appendChild(el);
      lastPair = -2;
    }
    function closeMantraPop() { var el = document.querySelector(".mantra-pop"); if (el) { el.classList.add("out"); setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 250); } }

    /* ---------- the sitting (kept aside until saved) ---------- */
    function snapshotSitting() {
      return { day: sittingDay, mode: mode, goal: goal, malaStart: malaStart, voice: voice, completed: completed, start: sittingStart,
               log: roundsLog, lastMala: lastMala, snap: engine ? engine.snapshot() : null };
    }
    function saveActive() {
      if (!engine || leaving) return;
      S.state.active = snapshotSitting();
      S.save();
    }

    /* ---------- Soulful Japa reminder when the counter is touched ---------- */
    function hidePopup() {
      var old = document.querySelector(".aparadha");
      if (old) { old.classList.add("out"); setTimeout(function () { if (old.parentNode) old.parentNode.removeChild(old); }, 350); }
      if (popupTimer) { clearTimeout(popupTimer); popupTimer = null; }
    }
    function showPopup(extra) {
      hidePopup();
      if (!C.soulful.length) { if (extra) U.toast(extra); return; }
      var r = S.deckStep("touch", C.soulful.length, false, 1), o = C.soulful[r.index];
      var el = document.createElement("div");
      el.className = "aparadha";
      el.innerHTML = '<div class="ak">Soulful Japa reminder · ' + (r.pos + 1) + " / " + C.soulful.length + '</div><div class="en">' + esc(o.text) + '</div><div class="src">' + esc(o.source) + "</div>" + (extra ? '<div class="hd">' + esc(extra) + "</div>" : "");
      el.onclick = hidePopup;
      document.body.appendChild(el);
      popupTimer = setTimeout(hidePopup, 7000);
    }

    /* Touching the counter while listening: a Soulful Japa reminder. */
    function touchTap() {
      if (engine.state === "ready") return;
      U.native.tick();
      if (s.offencePopup) showPopup();
    }
    function showLifetime() {
      var n = lifetime();
      U.toast(n.toLocaleString(SJ.locale()) + " round" + (n === 1 ? "" : "s") + " in Soulful Japa · " + (n * 108).toLocaleString(SJ.locale()) + " Names");
    }

    /* ---------- photo handle on the right edge ---------- */
    function photoCaption(p) {
      var old = document.querySelector(".photo-cap"); if (old) old.parentNode.removeChild(old);
      var c = document.createElement("div"); c.className = "photo-cap"; c.textContent = p.caption; document.body.appendChild(c);
      setTimeout(function () { if (c.parentNode) c.parentNode.removeChild(c); }, 2300);
    }
    function wireEdge() {
      var edge = $("edge"), y0 = null;
      edge.addEventListener("pointerdown", function (e) { y0 = e.clientY; edge.classList.add("drag"); try { edge.setPointerCapture(e.pointerId); } catch (x) {} });
      edge.addEventListener("pointerup", function (e) {
        edge.classList.remove("drag");
        if (y0 == null) return;
        var dy = e.clientY - y0; y0 = null;
        if (Math.abs(dy) < 18) { SJ.openPhotoSheet(); return; }
        if (!s.photo.on) { s.photo.on = true; S.save(); }
        photoCaption(SJ.photos.step(dy < 0 ? 1 : -1));
      });
      edge.addEventListener("pointercancel", function () { y0 = null; edge.classList.remove("drag"); });
    }

    /* ---------- swipe the quote ---------- */
    function wireSwipe() {
      var card = $("qc"), inner = $("qi"), x0 = null, y0 = null, dx = 0, horiz = false;
      card.addEventListener("touchstart", function (e) { var t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; dx = 0; horiz = false; }, { passive: true });
      card.addEventListener("touchmove", function (e) {
        if (x0 == null) return;
        var t = e.touches[0]; dx = t.clientX - x0; var dy = t.clientY - y0;
        if (!horiz && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy)) horiz = true;
        if (horiz) { inner.style.transform = "translateX(" + dx * 0.6 + "px)"; inner.style.opacity = String(1 - Math.min(0.6, Math.abs(dx) / 300)); }
      }, { passive: true });
      card.addEventListener("touchend", function () {
        inner.style.opacity = "";
        if (horiz && Math.abs(dx) > 50) showQuote(dx < 0 ? 1 : -1, false);
        else inner.style.transform = "";
        x0 = null;
      });
      $("qprev").onclick = function () { showQuote(-1, false); };
      $("qnext").onclick = function () { showQuote(1, false); };
    }

    /* ---------- round complete ---------- */
    var PAUSE_SECONDS = 15;
    /* The cue-card mala for each of the app's 16 bhāvanās, matched by name (their orders differ);
       the cue cards have none for Caraṇāśraya, the app's 10th. */
    var DECK_OF_BHAVANA = [1, 2, 4, 5, 6, 7, 8, 10, 11, 0, 12, 13, 3, 14, 15, 16];
    function deckCard() {
      var no = mode === "heartful" ? DECK_OF_BHAVANA[malaNo(engine.round + 1) - 1] : (S.today().rounds + completed) % 16 + 1;
      var m = no && (window.SJ_DECK || [])[no - 1];
      if (!m) return "";
      var it = m.items[S.nextFromBag("deck-" + no, m.items.length)];
      return '<div class="card verse-card" style="margin-top:12px"><div class="muted" style="font-size:11.5px;font-weight:700;letter-spacing:1.3px;margin-bottom:6px">' + esc(m.theme) + "</div>" +
        (it.cue ? '<div class="meaning" style="margin:0 0 8px">' + esc(it.cue) + "</div>" : "") +
        '<div class="verse" style="font-size:calc(18px * var(--fs))">' + esc(it.quote) + '</div><div class="src">Soulful Japa cue card ' + esc(it.no) + " · ISKCONBLR</div></div>";
    }
    /* Starts the next round by itself when the pause is over. */
    function startCountdown(panel) {
      var until = Date.now() + PAUSE_SECONDS * 1000;
      stopCountdown();
      countdownTimer = setInterval(function () {
        var left = Math.ceil((until - Date.now()) / 1000), n = panel.querySelector("#secs");
        if (leaving || engine.state !== "roundEnd") { stopCountdown(); return; }
        if (left > 0) { if (n) n.textContent = left; return; }
        stopCountdown(); U.closeOverlay(); startNextRound();
      }, 250);
    }
    function holdCountdown(panel) {
      stopCountdown();
      var w = panel.querySelector("#wait"); if (w) w.style.display = "none";
    }
    function onRoundEnd(st) {
      completed++;
      lastMala = malaNo(engine.round);
      roundsLog.push({ ms: Math.round(st.ms), beads: st.beads, heard: st.heard, mala: lastMala });
      SJ.sound.play(s.roundSound, s.reminderVolume);
      U.native.vibrate("70,90,70,90,180");
      paintRing(); paintState();
      saveActive();
      var more = engine.round < goal;
      var auto = more && mode !== "anchoring";
      var gift = null;
      if (s.acharyaGift) {
        if (mode === "heartful") { var id = bhav(engine.round).acharya; C.sampradaya.items.forEach(function (it) { if (it.id === id) gift = it; }); }
        if (!gift) {
          var pool = C.sampradaya.items.filter(function (it) { return mode !== "soulful" || it.book !== "hc"; });
          gift = pool[S.nextFromBag("gift-" + (mode === "soulful" ? "br" : "all"), pool.length)];
        }
      }
      var next = mode === "heartful" && more ? bhav(engine.round + 1) : null;
      var iv = []; for (var k = 1; k < beadTimes.length; k++) iv.push(beadTimes[k] - beadTimes[k - 1]);
      var rv = (tapMode() || voiceMode()) ? SJ.paceReview(iv) : null;
      beadTimes = [];
      if (vc && vc.periodSec()) { s.voicePeriod = Math.round(vc.periodSec() * 100) / 100; S.save(); }
      U.openOverlay(
        '<div class="done-badge">' + ic.check + "</div>" +
        "<h3>Round " + engine.round + " complete</h3>" +
        (auto ? '<div class="muted" id="wait" style="text-align:center;margin-top:6px">' + (SJ.lang === "hi" ? "अगली माला शुरू होगी" : "Next round starts in") + ' <b id="secs">' + PAUSE_SECONDS + "</b> " + (SJ.lang === "hi" ? "सेकंड में" : "seconds") + "</div>" + deckCard() : "") +
        (mode === "heartful" ? '<div class="serif" style="text-align:center;font-size:calc(18px * var(--fs));font-style:italic;margin-top:6px;opacity:.9">' + esc(bhav(engine.round).reminders[5].text) + "</div>" : "") +
        '<div class="stats"><div><b>' + U.fmtTime(st.ms) + '</b><small>time</small></div><div><b>' + lifetimeTxt() + '</b><small>lifetime</small></div><div><b>' + (S.today().rounds + completed) + '</b><small>today</small></div></div>' +
        (next ? '<div class="card" style="margin-top:10px;display:flex;gap:12px;align-items:center"><div style="width:46px;height:46px;flex-shrink:0;border-radius:50%;display:grid;place-items:center;background:var(--accent);color:var(--on-accent);font-weight:800">' + malaNo(engine.round + 1) + '</div><div><div class="muted" style="font-size:12px;font-weight:700;letter-spacing:1px">NEXT MALA</div><div class="serif" style="font-size:calc(21px * var(--fs));font-weight:650;line-height:1.1">' + esc(next.name) + " · " + esc(next.title) + '</div><div class="muted" style="font-size:calc(13.5px * var(--fs))">' + esc(next.trigger) + "</div></div></div>" : "") +
        (rv ? reviewCard(rv) : "") +
        (vc && s.recordRound ? '<div class="card listen" id="listen" style="margin-top:10px"><b>Listen to your round</b><small class="muted" id="lsub">Preparing the recording…</small><audio id="lau" controls preload="auto" style="width:100%;margin-top:8px;display:none"></audio></div>' : "") +
        (gift ? '<div class="card verse-card" style="margin-top:10px"><div class="muted" style="font-size:11.5px;font-weight:700;letter-spacing:1.3px;margin-bottom:6px">FROM THE ĀCĀRYAS</div><div class="verse" style="font-size:calc(17px * var(--fs))">' + esc(gift.verse) + '</div><div class="meaning">' + esc(bookOr(gift)) + '</div><div class="src">' + esc(gift.source) + "</div></div>" : "") +
        (more ? '<div class="btn-row"><button class="btn ghost" id="end">End sitting</button><button class="btn" id="cont">Next round</button></div>'
              : '<div class="btn-row"><button class="btn block" id="fin">Finish sitting</button></div>'),
        function (panel) {
          if (vc && s.recordRound) vc.stopRecording().then(function (url) {
            var a = panel.querySelector("#lau"), sub = panel.querySelector("#lsub");
            if (!a) return;
            if (!url) { sub.textContent = "No recording this time."; return; }
            lastRecording = url; a.src = url; a.style.display = ""; sub.textContent = "Hear your own chanting: is every Name clear and complete? Kept only until the next round.";
          });
          if (more) {
            panel.querySelector("#cont").onclick = function () { stopCountdown(); U.closeOverlay(); startNextRound(); };
            panel.querySelector("#end").onclick = function () { stopCountdown(); U.closeOverlay(); finishSitting(); };
          } else panel.querySelector("#fin").onclick = function () { U.closeOverlay(); finishSitting(); };
          if (auto) {
            /* listening back to the round takes longer than the pause: wait for "Next round" */
            var au = panel.querySelector("#lau"); if (au) au.addEventListener("play", function () { holdCountdown(panel); });
            startCountdown(panel);
          }
        });
    }
    function stopCountdown() { if (countdownTimer) { clearInterval(countdownTimer); countdownTimer = null; } }
    function reviewCard(rv) {
      var max = Math.max.apply(null, rv.all), w = 2.6, h = 34, bars = rv.all.map(function (x, i) {
        var bh = Math.max(2, x / max * h), cls = x < 0.75 * rv.median ? "fast" : x > 1.6 * rv.median ? "slow" : "";
        return '<rect class="' + cls + '" x="' + (i * w).toFixed(1) + '" y="' + (h - bh).toFixed(1) + '" width="' + (w - 0.8) + '" height="' + bh.toFixed(1) + '" rx=".6"/>';
      }).join("");
      return '<div class="card review" style="margin-top:10px"><div class="muted" style="font-size:11.5px;font-weight:700;letter-spacing:1.3px">ROUND REVIEW</div>' +
        '<div class="rv-row"><div><b>' + rv.evenness + '%</b><small>even pace</small></div><div><b>' + (rv.median / 1000).toFixed(1) + ' s</b><small>per mantra</small></div><div><b>' + rv.hurried + '</b><small>hurried</small></div><div><b>' + rv.pauses + '</b><small>long pauses</small></div></div>' +
        '<svg class="rv-bars" viewBox="0 0 ' + (rv.all.length * w).toFixed(0) + " " + h + '" preserveAspectRatio="none">' + bars + "</svg>" +
        '<small class="muted">' + (rv.hurried > 5 ? "Several mantras were much quicker than your usual pace. Give each Name its full time." : rv.evenness >= 80 ? "A steady, even round. Hear every Name just as clearly in the next one." : "Your pace varied. Let each mantra be one complete, unhurried offering.") + "</small></div>";
    }
    function startNextRound() {
      lastBeadAt = 0;
      if (vc && s.recordRound) vc.startRecording();
      engine.nextRound(voice === "prabhupada" || s.silentCount === "auto" || voiceMode());
      if (mode === "heartful") hPos = -1;
      if (s.photo.on && s.photo.auto === 108) SJ.photos.step(1);
      showQuote(1, true);
      paintState();
    }

    /* ---------- end of sitting ---------- */
    function finishSitting() {
      stopCountdown();
      if (engine.bead > 0 && engine.state !== "roundEnd") {
        roundsLog.push({ ms: Math.round(engine.roundMs), beads: engine.bead, heard: engine.heard, partial: true, mala: malaNo(engine.round) });
      }
      engine.pause();
      var ms = 0, beads = 0;
      roundsLog.forEach(function (r) { ms += r.ms; beads += r.beads; });
      var pace = beads && ms ? (beads / (ms / 60000)).toFixed(1) : "—";
      var refl = null, emo = [["Scattered", ic.cloud], ["Steady", ic.wave], ["Absorbed", ic.lotus]];
      U.openOverlay(
        '<div class="done-badge">' + ic.lotus + "</div><h3>" + (completed ? "Hare Kṛṣṇa!" : "Sitting ended") + "</h3>" +
        '<div class="muted" style="text-align:center;margin-top:4px">' + completed + " round" + (completed === 1 ? "" : "s") + " · " + (completed * 108).toLocaleString(SJ.locale()) + " Names offered</div>" +
        '<div class="stats"><div><b>' + U.fmtTime(ms) + '</b><small>time</small></div><div><b>' + pace + '</b><small>mantras / min</small></div><div><b>' + lifetimeTxt() + "</b><small>lifetime</small></div></div>" +
        '<div class="field" style="margin-top:14px"><div class="lbl">HOW WAS YOUR ATTENTION?</div><div class="reflect">' + emo.map(function (e) { return '<button data-rf="' + e[0] + '">' + e[1] + e[0] + "</button>"; }).join("") + "</div>" +
        '<textarea class="note" id="note" placeholder="A line about today\'s japa (optional)"></textarea></div>' +
        '<div class="btn-row"><button class="btn block" id="save">Save &amp; close</button></div>' +
        '<button class="btn ghost block" id="discard" style="margin-top:10px">Don\'t save — reset this sitting to zero</button>',
        function (panel) {
          panel.querySelectorAll("[data-rf]").forEach(function (b) { b.onclick = function () { refl = b.getAttribute("data-rf"); panel.querySelectorAll("[data-rf]").forEach(function (x) { x.classList.toggle("on", x === b); }); }; });
          panel.querySelector("#save").onclick = function () {
            S.commitSitting(snapshotSitting(), { reflection: refl, note: panel.querySelector("#note").value.trim() });
            U.closeOverlay(); leaving = true;
            U.show("home", {}, { reset: true, replace: true });
          };
          panel.querySelector("#discard").onclick = function () { U.closeOverlay(); discardSitting(); };
        });
    }
    function discardSitting() {
      leaving = true;
      S.state.active = null; S.save(true);
      U.show("home", {}, { reset: true, replace: true });
      U.toast("Nothing saved — this sitting was reset to zero");
    }

    function confirmExit() {
      if (!engine || (engine.bead === 0 && completed === 0)) { leaving = true; S.state.active = null; S.save(true); U.show("home", {}, { reset: true, replace: true }); return; }
      var wasPlaying = engine.state === "playing" || engine.state === "intro";
      engine.pause();
      U.openSheet('<h3>End this sitting?</h3><div class="sub">' + completed + " round" + (completed === 1 ? "" : "s") + " complete" + (engine.bead ? " · " + engine.bead + " beads into this one" : "") + ".</div>" +
        '<div class="btn-row" style="margin-top:22px"><button class="btn ghost" id="keep">Keep chanting</button><button class="btn" id="endit">Save &amp; exit</button></div>' +
        '<button class="btn ghost block" id="nosave" style="margin-top:10px">Exit without saving · reset to zero</button>' +
        '<button class="btn ghost block" id="later" style="margin-top:10px">Pause and come back later</button>',
        function (el, api) {
          el.querySelector("#keep").onclick = function () { api.close(); if (wasPlaying) engine.play(); };
          el.querySelector("#endit").onclick = function () { api.close(); finishSitting(); };
          el.querySelector("#nosave").onclick = function () { api.close(); discardSitting(); };
          el.querySelector("#later").onclick = function () { api.close(); saveActive(); leaving = true; U.show("home", {}, { reset: true, replace: true }); };
        });
    }

    function openMore() {
      U.openSheet('<h3>' + esc(M.name) + "</h3>" +
        '<div class="field">' +
        '<button class="row" id="m-restart" style="width:100%;text-align:left"><div class="rl"><b>Restart this round</b><small>Back to bead 0</small></div>' + ic.restart.replace("<svg", '<svg style="width:22px"') + "</button>" +
        '<button class="row" id="m-done" style="width:100%;text-align:left"><div class="rl"><b>I\'ve finished this round</b><small>Count it as complete (you chanted ahead)</small></div>' + ic.check.replace("<svg", '<svg style="width:22px"') + "</button>" +
        '<button class="row" id="m-beads" style="width:100%;text-align:left"><div class="rl"><b>Beads</b><small>' + ((SJ.BEAD_STYLES.filter(function (b) { return b[0] === (s.beadStyle || "tulasi"); })[0] || ["", ""])[1]) + "</small></div>" + SJ.beadSwatch(s.beadStyle || "tulasi") + "</button>" +
        '<button class="row" id="m-bell" style="width:100%;text-align:left"><div class="rl"><b>Bell</b><small>' + (s.bellEvery ? "Every " + s.bellEvery + " beads" : "Off") + " · quotes change every " + s.quoteEvery + " beads</small></div>" + ic.bell.replace("<svg", '<svg style="width:22px"') + "</button>" +
        (voice === "prabhupada" ? '<button class="row" id="m-speed" style="width:100%;text-align:left"><div class="rl"><b>Speed</b><small>' + s.speed.toFixed(2) + "×</small></div>" + ic.speed.replace("<svg", '<svg style="width:22px"') + "</button>" +
          '<button class="row" id="m-pitch" style="width:100%;text-align:left"><div class="rl"><b>Voice pitch</b><small>' + esc(SJ.pitchLabel(s.pitchKey)) + "</small></div>" + ic.note.replace("<svg", '<svg style="width:22px"') + "</button>" : "") +
        '<button class="row" id="m-end" style="width:100%;text-align:left"><div class="rl"><b>Save &amp; end sitting</b><small>See your summary</small></div>' + ic.stop.replace("<svg", '<svg style="width:22px"') + "</button>" +
        '<button class="row" id="m-discard" style="width:100%;text-align:left"><div class="rl"><b>Exit without saving</b><small>Reset this sitting to zero</small></div>' + ic.trash.replace("<svg", '<svg style="width:22px"') + "</button></div>",
        function (el, api) {
          el.querySelector("#m-restart").onclick = function () { api.close(); engine.restartRound(); if (mode === "heartful") hPos = -1; showQuote(1, true); paintState(); };
          el.querySelector("#m-done").onclick = function () { api.close(); engine.finishEarly(); };
          el.querySelector("#m-bell").onclick = function () { api.close(); openQuick(); };
          el.querySelector("#m-beads").onclick = function () { api.close(); SJ.openBeadSheet(function (st) { var rw = $("ring"); rw.className = rw.className.replace(/bs-\w+/, "bs-" + st); }); };
          var sp = el.querySelector("#m-speed"); if (sp) sp.onclick = function () { api.close(); SJ.openSpeedSheet(engine, paintState); };
          var pt = el.querySelector("#m-pitch"); if (pt) pt.onclick = function () { api.close(); SJ.openPitchSheet(engine); };
          el.querySelector("#m-end").onclick = function () { api.close(); finishSitting(); };
          el.querySelector("#m-discard").onclick = function () { api.close(); discardSitting(); };
        });
    }

    function openQuick() {
      function chips(attr, list, cur) { return '<div class="chips">' + list.map(function (x) { return '<button class="chip ' + (String(cur) === String(x[0]) ? "on" : "") + '" data-' + attr + '="' + x[0] + '">' + x[1] + "</button>"; }).join("") + "</div>"; }
      U.openSheet('<h3>Quotes &amp; bell</h3>' +
        '<div class="field"><div class="lbl">CHANGE THE QUOTE EVERY</div>' + chips("qe", [[4, "4 beads"], [8, "8"], [12, "12"], [18, "18"], [27, "27"], [36, "36"]], s.quoteEvery) + "</div>" +
        '<div class="field"><div class="lbl">RING A BELL EVERY</div>' + chips("be", [[0, "Off"], [4, "4 beads"], [8, "8"], [18, "18"], [27, "27"], [36, "36"], [54, "54"]], s.bellEvery) + "</div>" +
        '<div class="field"><div class="lbl">BELL SOUND</div>' + chips("snd", SJ.SOUNDS, s.reminderSound) + "</div>",
        function (el) {
          function wire(attr, fn) { el.querySelectorAll("[data-" + attr + "]").forEach(function (b) { b.onclick = function () { fn(b.getAttribute("data-" + attr)); S.save(); el.querySelectorAll("[data-" + attr + "]").forEach(function (x) { x.classList.toggle("on", x === b); }); }; }); }
          wire("qe", function (v) { s.quoteEvery = +v; });
          wire("be", function (v) { s.bellEvery = +v; });
          wire("snd", function (v) { s.reminderSound = v; SJ.sound.play(v, s.reminderVolume); });
        });
    }

    var lastTap = 0, dozeWarned = false;
    function countTap() { lastTap = Date.now(); dozeWarned = false; beadTimes.push(lastTap); engine.tapBead(); U.native.tick(); paintState(); }

    /* ---------- voice counting (offline) ---------- */
    function startVoice() {
      if (vc) { vc.resume(); engine.play(); return; }
      if (!SJ.VoiceCounter.supported()) { U.toast("This phone does not allow voice counting here — use tapping instead"); return; }
      vc = new SJ.VoiceCounter({
        period: s.voicePeriod || 0,
        onMantra: function (ev) {
          if (engine.state !== "playing" || calibTaps) return;
          beadTimes.push(Date.now());
          engine.tapBead(); paintState();
        },
        onLevel: function (lv, det) {
          var m = $("mic"); if (m) m.style.setProperty("--lv", lv.toFixed(2));
          if (engine.state !== "playing") return;
          var quiet = det.silentMs();
          if (quiet > 20000 && !micWarned) { micWarned = true; U.native.vibrate("120,120,120"); U.toast("Still chanting? I can't hear you"); }
          if (quiet < 1000) micWarned = false;
          if (quiet > 60000) { SJ.sound.play(s.reminderSound === "none" ? "bell" : s.reminderSound, s.reminderVolume); engine.pause(); vc.pause(); paintState(); saveActive(); }
        }
      });
      calibTaps = s.voicePeriod ? null : [];
      engine.play();
      vc.start().then(function () {
        if (s.recordRound) vc.startRecording();
        paintState();
      }).catch(function () {
        vc = null; engine.pause(); paintState();
        U.toast("Microphone not available — allow it in Android settings, or count by tapping");
      });
    }
    function calibTap() {
      calibTaps.push(vc.nowMs()); beadTimes.push(Date.now());
      engine.tapBead(); U.native.tick();
      if (calibTaps.length >= 3) {
        if (vc.calibrate(calibTaps)) { s.voicePeriod = Math.round(vc.periodSec() * 100) / 100; S.save(); calibTaps = null; U.toast("Got your pace — counting by voice now"); }
        else { calibTaps = []; U.toast("Let's try that again: tap after each of 3 mantras"); }
      }
      paintState();
    }
    function voiceToggle() {
      if (engine.state === "playing") { engine.pause(); if (vc) vc.pause(); }
      else startVoice();
      paintState();
    }
    function dozeCheck() {
      if (!tapMode() || engine.state !== "playing" || !lastTap) return;
      var idle = Date.now() - lastTap;
      if (idle > 90000 && !dozeWarned) { dozeWarned = true; U.native.vibrate("120,120,120"); U.toast("Still chanting? Tap +1 after each mantra"); }
      if (idle > 120000) { SJ.sound.play(s.reminderSound === "none" ? "bell" : s.reminderSound, s.reminderVolume); engine.pause(); paintState(); saveActive(); }
    }

    return {
      mode: mode,
      html: html,
      mount: function (r) {
        root = r;
        engine = new SJ.JapaEngine({ timing: C.timing, voice: voice, intro: s.introMode !== "off" && (!resume || s.introMode === "every"), introEvery: s.introMode === "every",
          speed: s.speed, reminderEvery: 100000,
          silentCount: s.silentCount, silentPace: s.silentPace, round: 1 });
        if (resume && resume.snap) engine.restore(resume.snap);
        if (voice === "prabhupada" && s.pitchKey) engine.setPitch(s.pitchKey);
        beadEls = root.querySelectorAll(".ring-wrap .b");
        SJ.sound.preload([s.reminderSound, s.roundSound]);

        engine.on("bead", function (n) {
          lastBeadAt = Date.now(); lastPair = -2;
          if (s.beadHaptic) U.native.tick();
          var rw = $("ring"); rw.classList.remove("pulse"); void rw.offsetWidth; rw.classList.add("pulse");
          paintRing();
          if (n < 108) {
            if (s.bellEvery && n % s.bellEvery === 0) { SJ.sound.play(s.reminderSound, s.reminderVolume); U.native.vibrate("40,70,40"); }
            if (s.quoteEvery && n % s.quoteEvery === 0) showQuote(1, true);
            if (s.photo.on && s.photo.auto && s.photo.auto < 108 && n % s.photo.auto === 0) SJ.photos.step(1);
          }
          saveActive();
        });
        engine.on("intro", function (on) { if (on) showIntroCard(true); else { resetQtextFont(); showIntroCard(false); } });
        engine.on("state", paintState);
        engine.on("roundEnd", onRoundEnd);
        engine.on("tick", function () { var t = $("tm"); if (t) t.textContent = U.fmtTime(engine.roundMs); dozeCheck(); });

        $("exit").onclick = confirmExit;
        $("aa").onclick = function () { SJ.openFontSheet(function () { paintMantra(); U.setMode(mode); }); };
        $("ph").onclick = function () { SJ.openPhotoSheet(); };
        $("more").onclick = openMore;
        $("pp").onclick = function () { if (tapMode()) { countTap(); return; } if (voiceMode()) { voiceToggle(); return; } engine.toggle(); paintState(); };
        $("lt").onclick = showLifetime;
        $("ring").onclick = function () { if (tapMode()) countTap(); else if (voiceMode() && calibTaps && engine.state === "playing") calibTap(); else touchTap(); };
        $("cl").onclick = function () {
          if (voice === "prabhupada") SJ.openSpeedSheet(engine, paintState);
          else if (s.silentCount === "auto") {
            U.openSheet('<h3>Steady pace</h3><div class="sub">For chanting silently: beads advance on their own at this pace.</div><div class="speed-big" id="pv"></div><input type="range" min="6" max="30" step="1" id="pr">', function (el) {
              var pr = el.querySelector("#pr"); pr.value = s.silentPace; U.rangeFill(pr);
              function upd() { el.querySelector("#pv").textContent = s.silentPace + " / min"; }
              upd();
              pr.oninput = function () { s.silentPace = +pr.value; engine.setSilentPace(s.silentPace); U.rangeFill(pr); upd(); S.save(); paintState(); };
            });
          } else if (engine.bead > 0) { engine.bead--; beadTimes.pop(); if (vc) vc.resync(); paintRing(); saveActive(); }
        };
        if (mode === "heartful") $("pill").onclick = function () {
          var b = bhav(engine.round);
          U.openSheet('<div class="pill" style="margin-bottom:10px">Mala ' + malaNo(engine.round) + " · " + esc(b.title) + "</div><h3>" + esc(b.name) + '</h3><div class="sub">' + esc(b.trigger) + "</div>" +
            '<div class="prose" style="margin-top:14px"><p>' + esc(b.about) + '</p><div class="prayer" style="margin-top:14px">' + esc(b.prayer) + "</div></div>");
        };
        wireEdge(); wireSwipe();
        $("mantra").onclick = openMantraPop;
        glowTick();
        var fl = $("fl"); if (fl) fl.onclick = function () { U.native.enterPip(); };
        U.native.pipAllowed(!!s.floatOver);
        SJ.onPip = function (on) {
          document.body.classList.toggle("pip", !!on);
          if (on) { $("pipt").innerHTML = mantraHtml(2); $("pipt").className = "mantra pip-mantra glow" + (s.mantraScript === "hindi" ? " deva" : ""); paintPip(); lastPair = -2; }
        };
        U.native.pipPlus(tapMode() || voiceMode());
        SJ.onPipAction = function (a) {
          if (a === "plus") { if (tapMode() || voiceMode()) countTap(); return; }
          if (voiceMode()) voiceToggle(); else { engine.toggle(); paintState(); }
          U.native.pipState(engine.state === "playing" || engine.state === "intro");
        };

        if (tapMode()) { U.native.volumeKeys(true); SJ.onVolumeKey = function () { countTap(); }; }
        if (voiceMode()) { U.native.volumeKeys(true); SJ.onVolumeKey = function () { if (engine.state !== "playing") return; if (calibTaps) { calibTap(); return; } beadTimes.push(Date.now()); engine.tapBead(); if (vc) vc.resync(); U.native.tick(); paintState(); }; }
        if (s.keepAwake) U.native.keepAwake(true);
        SJ.onAppPause = saveActive;

        paintMantra();
        if (mode === "heartful") hPos = 0;
        showQuote(0, false);
        paintState();
        if (savedOld > 0) U.toast("Your earlier sitting was saved (" + savedOld + " mala" + (savedOld === 1 ? "" : "s") + ")");
        else if (savedOld < 0) U.toast("Your earlier sitting was saved");
      },
      onBack: function () {
        if (document.querySelector(".mantra-pop")) { closeMantraPop(); return true; }
        if (document.querySelector(".aparadha")) { hidePopup(); return true; }
        confirmExit(); return true;
      },
      leave: function () {
        stopCountdown(); U.closeOverlay(); hidePopup(); closeMantraPop();
        if (glowRaf) cancelAnimationFrame(glowRaf);
        U.native.pipAllowed(false); SJ.onPip = null; SJ.onPipAction = null; document.body.classList.remove("pip");
        U.native.keepAwake(false); U.native.volumeKeys(false); SJ.onVolumeKey = null; SJ.onAppPause = null;
        if (vc) { vc.stop(); vc = null; }
        if (engine) engine.destroy();
      },
      _engine: function () { return engine; },
      _beadTimes: function () { return beadTimes; }
    };
  };
})();
