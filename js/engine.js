/* JapaEngine — counts beads in exact sync with Srila Prabhupada's recording.
   The bead count is derived from the audio clock (currentTime) and a table of
   the 108 mantra end-times measured from the recording, so it stays in sync
   at any speed and never drifts. Silent mode counts taps or a steady pace. */
(function () {
  "use strict";
  var SJ = (window.SJ = window.SJ || {});

  function makeAudio(src) {
    var a = new Audio();
    a.preload = "auto";
    a.src = src;
    try { a.preservesPitch = true; a.mozPreservesPitch = true; a.webkitPreservesPitch = true; } catch (e) {}
    return a;
  }

  function JapaEngine(opts) {
    this.timing = opts.timing;
    this.ends = opts.timing.beadEnds;            // seconds, 108 values
    this.voice = opts.voice || "prabhupada";     // prabhupada | silent
    this.useIntro = !!opts.intro;
    this.introEvery = !!opts.introEvery;          // Pañca-tattva before every mala, not only the first
    this.heardBlocks = {};                        // "Heard" blocks already credited this round
    this.speed = opts.speed || 1;
    this.every = opts.reminderEvery || 18;
    this.silentCount = opts.silentCount || "tap";
    this.silentPace = opts.silentPace || 15;
    this.round = opts.round || 1;
    this.bead = 0; this.heard = 0;
    this.roundMs = 0; this.sessionMs = 0;
    this.state = "ready";                         // ready | intro | playing | paused | roundEnd | ended
    this.introDone = !this.useIntro;
    this.h = {};
    this._last = 0; this._autoAcc = 0; this._pausing = false; this._pendingSeek = null;

    if (this.voice === "prabhupada") {
      var self = this;
      this.main = makeAudio("audio/hkm.mp3");
      this.intro = makeAudio("audio/panchatattva.mp3");
      this.main.addEventListener("ended", function () { if (self.state === "playing") self._advanceTo(108); });
      this.main.addEventListener("pause", function () { if (!self._pausing && self.state === "playing" && !self.main.ended) { self.state = "paused"; self._emit("state", self.state); } });
      this.main.addEventListener("loadedmetadata", function () {
        if (self._pendingSeek != null) { try { self.main.currentTime = self._pendingSeek; } catch (e) {} self._pendingSeek = null; }
      });
      this.intro.addEventListener("ended", function () {
        if (self.state !== "intro") return;
        self.introDone = true;
        self._emit("intro", false);
        self._playMain();
      });
      this.setSpeed(this.speed);
    }
    var me = this;
    this._iv = setInterval(function () { me._tick(); }, 100);
  }

  var P = JapaEngine.prototype;
  P.on = function (ev, fn) { (this.h[ev] = this.h[ev] || []).push(fn); return this; };
  P._emit = function (ev) {
    var args = Array.prototype.slice.call(arguments, 1), list = this.h[ev] || [];
    for (var i = 0; i < list.length; i++) { try { list[i].apply(null, args); } catch (e) { console.error(e); } }
  };

  /* Seconds of one mantra at 1x — used for pace read-outs. */
  P.mantraSeconds = function () { return (this.ends[107] - this.timing.firstOnset) / 108; };
  JapaEngine.mantraSeconds = function (timing) { return (timing.beadEnds[107] - timing.firstOnset) / 108; };

  P._count = function (t) {           // how many mantras are complete at audio time t
    var lo = 0, hi = this.ends.length;
    t += 0.03;
    while (lo < hi) { var mid = (lo + hi) >> 1; if (this.ends[mid] <= t) lo = mid + 1; else hi = mid; }
    return lo;
  };

  P._tick = function () {
    var now = performance.now();
    var dt = this._last ? Math.min(now - this._last, 600000) : 0;
    this._last = now;
    if (this.state === "playing" || this.state === "intro") { this.roundMs += dt; this.sessionMs += dt; }
    if (this.state === "playing") {
      if (this.voice === "prabhupada") {
        var n = this._count(this.main.currentTime || 0);
        if (n > this.bead) this._advanceTo(n);
      } else if (this.silentCount === "auto") {
        this._autoAcc += dt;
        var per = 60000 / this.silentPace;
        while (this._autoAcc >= per && this.state === "playing") { this._autoAcc -= per; this._advanceTo(this.bead + 1); }
      }
    }
    this._emit("tick");
  };

  P._advanceTo = function (n) {
    n = Math.min(n, 108);
    while (this.bead < n) {
      this.bead++;
      this._emit("bead", this.bead);
      if (this.bead < 108 && this.bead % this.every === 0) this._emit("reminder", this.bead / this.every, this.bead);
      if (this.bead >= 108) { this._endRound(true); return; }
    }
  };

  P._playMain = function () {
    this.state = "playing";
    var p = this.main.play();
    if (p && p.catch) { var self = this; p.catch(function () { self.state = "paused"; self._emit("state", self.state); }); }
    this._emit("state", this.state);
  };

  P.play = function () {
    if (this.state === "roundEnd" || this.state === "ended") return;
    this._last = performance.now();
    if (this.voice === "prabhupada") {
      if (!this.introDone && this.bead === 0 && (this.round === 1 || this.introEvery)) {
        this.state = "intro";
        this._emit("intro", true);
        var p = this.intro.play();
        var self = this;
        if (p && p.catch) p.catch(function () { self.state = "paused"; self._emit("state", self.state); });
        this._emit("state", this.state);
        return;
      }
      this._playMain();
    } else {
      this.state = "playing";
      this._emit("state", this.state);
    }
  };

  P.pause = function () {
    if (this.state !== "playing" && this.state !== "intro") return;
    this._pausing = true;
    if (this.main) { this.main.pause(); this.intro.pause(); }
    this._pausing = false;
    this.state = "paused";
    this._emit("state", this.state);
  };

  P.toggle = function () { if (this.state === "playing" || this.state === "intro") this.pause(); else this.play(); };

  P.setSpeed = function (s) {
    this.speed = s;
    if (this.main) { this.main.playbackRate = s; this.intro.playbackRate = s; }
  };

  P.setSilentPace = function (p) { this.silentPace = p; };

  /* Voice pitch: "" = as recorded (about A), otherwise a key from SJ.PITCHES.
     Each pitch is a separate recording made with Rubber Band (tools/audio/
     make_pitch_variants.sh); timing is unchanged, so the bead table still fits. */
  P.setPitch = function (key) {
    if (!this.main) return;
    key = key || "";
    if (key === (this.pitchKey || "")) return;
    this.pitchKey = key;
    var playing = this.state === "playing", intro = this.state === "intro", self = this;
    function swap(a, src) {
      var t = a.currentTime || 0, wasPlaying = !a.paused;
      self._pausing = true; a.pause(); self._pausing = false;
      a.src = src;
      try { a.preservesPitch = true; a.webkitPreservesPitch = true; } catch (e) {}
      a.playbackRate = self.speed;
      var go = function () { a.removeEventListener("loadedmetadata", go); try { a.currentTime = t; } catch (e) {} a.playbackRate = self.speed; if (wasPlaying) { var p = a.play(); if (p && p.catch) p.catch(function () {}); } };
      a.addEventListener("loadedmetadata", go);
      a.load();
    }
    swap(this.main, key ? "audio/pitch/hkm_" + key + ".ogg" : "audio/hkm.mp3");
    swap(this.intro, key ? "audio/pitch/panchatattva_" + key + ".ogg" : "audio/panchatattva.mp3");
    if (playing || intro) this._emit("state", this.state);
  };

  /* Silent mode: one tap = one bead. */
  P.tapBead = function () {
    if (this.state === "roundEnd" || this.state === "ended") return;
    if (this.state !== "playing") { this.state = "playing"; this._last = performance.now(); this._emit("state", this.state); }
    this._advanceTo(this.bead + 1);
  };

  /* Where the voice is inside the current mantra: pair 0–7 of the 8 two-word
     pairs (Hare Kṛṣṇa | Hare Kṛṣṇa | Kṛṣṇa Kṛṣṇa | Hare Hare | Hare Rāma | …). */
  P.mantraPair = function () {
    if (!this.main || !this.timing.spans) return -1;
    if (this.state === "intro") return -1;
    var t = this.main.currentTime || 0, k = Math.min(107, this._count(t - 0.03)), sp = this.timing.spans[k];
    if (!sp || t < sp[0] - 0.08) return k > 0 ? 7 : -1;
    return Math.max(0, Math.min(7, Math.floor((t - sp[0] + 0.08) / (sp[1] - sp[0]) * 8)));
  };

  P._endRound = function (full) {
    this._pausing = true;
    if (this.main) { this.main.pause(); this.intro.pause(); }
    this._pausing = false;
    this.state = "roundEnd";
    this._emit("roundEnd", { round: this.round, beads: full ? 108 : this.bead, heard: this.heard, ms: this.roundMs, full: full });
  };

  /* "I've finished this mala" — counts the round as complete. */
  P.finishEarly = function () {
    if (this.state === "roundEnd" || this.state === "ended") return;
    this.bead = 108;
    this._endRound(true);
  };

  P.nextRound = function (autoplay) {
    this.round++;
    this.bead = 0; this.heard = 0; this.roundMs = 0; this._autoAcc = 0; this.heardBlocks = {};
    this.introDone = !(this.useIntro && this.introEvery);
    if (this.main) { try { this.main.currentTime = 0; } catch (e) { this._pendingSeek = 0; } }
    this.state = "paused";
    this._emit("newRound", this.round);
    if (autoplay !== false) this.play(); else this._emit("state", this.state);
  };

  P.restartRound = function () {
    var wasPlaying = this.state === "playing" || this.state === "intro";
    this.bead = 0; this.heard = 0; this.roundMs = 0; this._autoAcc = 0; this.heardBlocks = {};
    if (this.main) { this.intro.pause(); try { this.main.currentTime = 0; } catch (e) {} }
    if (this.state === "intro") { this.introDone = true; this._emit("intro", false); }
    this._emit("newRound", this.round);
    if (wasPlaying) this.play();
  };

  P.snapshot = function () {
    return { round: this.round, bead: this.bead, heard: this.heard, roundMs: Math.round(this.roundMs), sessionMs: Math.round(this.sessionMs),
             audioTime: this.main ? (this.main.currentTime || 0) : 0, introDone: this.introDone, heardBlocks: this.heardBlocks };
  };

  P.restore = function (s) {
    this.round = s.round; this.bead = s.bead; this.heard = s.heard; this.roundMs = s.roundMs || 0; this.sessionMs = s.sessionMs || 0;
    this.heardBlocks = s.heardBlocks || {};
    if (this.bead >= 108) { this.round++; this.bead = 0; this.heard = 0; this.roundMs = 0; this.heardBlocks = {}; s = { audioTime: 0, bead: 0 }; }
    this.introDone = true;
    if (this.main) {
      var t = s.audioTime || (s.bead > 0 ? this.ends[s.bead - 1] + 0.05 : 0);
      if (this.main.readyState >= 1) { try { this.main.currentTime = t; } catch (e) { this._pendingSeek = t; } } else this._pendingSeek = t;
    }
    this.state = "paused";
  };

  P.destroy = function () {
    clearInterval(this._iv);
    this.state = "ended";
    if (this.main) { this.main.pause(); this.intro.pause(); this.main.src = ""; this.intro.src = ""; }
    this.h = {};
  };

  SJ.JapaEngine = JapaEngine;

  /* --- small sound player for reminder bells --- */
  var cache = {};
  SJ.sound = {
    play: function (name, vol) {
      if (!name || name === "none") return;
      var a = cache[name];
      if (!a) { a = cache[name] = new Audio("audio/" + name + ".mp3"); a.preload = "auto"; }
      a.volume = Math.max(0, Math.min(1, vol == null ? 0.7 : vol));
      try { a.currentTime = 0; } catch (e) {}
      var p = a.play(); if (p && p.catch) p.catch(function () {});
    },
    preload: function (names) { names.forEach(function (n) { if (!cache[n] && n !== "none") { cache[n] = new Audio("audio/" + n + ".mp3"); cache[n].preload = "auto"; } }); }
  };
})();
