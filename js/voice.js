/* Voice counting: counts mantras from the microphone while you chant aloud.
   Everything runs on the phone; no audio leaves the device.

   MantraDetector works on a loudness envelope (one value every 20 ms). Each
   mantra ends with a short dip (breath or pause). Once your mantra length is
   known, a mantra is counted at the deepest dip found between 0.6× and 1.4×
   that length after the previous one, or earlier when the dip is clearly a
   breath (near the noise floor and followed by the voice rising again).
   The length is learnt from three taps at the start (calibration), from the
   last session, or from the rhythm of the voice, and keeps adapting. */
(function () {
  "use strict";
  var SJ = (window.SJ = window.SJ || {});
  var FRAME = 20;                    // ms per envelope value

  function pct(arr, p) {
    if (!arr.length) return 0;
    var a = arr.slice().sort(function (x, y) { return x - y; });
    return a[Math.min(a.length - 1, Math.max(0, Math.round(p * (a.length - 1))))];
  }
  function median(arr) { return pct(arr, 0.5); }

  function MantraDetector(opts) {
    opts = opts || {};
    this.P = opts.period ? opts.period * 1000 / FRAME : 0;   // mantra length in frames (0 = unknown)
    this.known = !!opts.period;
    this.raw = []; this.env = [];
    this.t = -1;
    this.floor = -60; this.peak = -30; this.quiet = -70;
    this.started = false; this.voicedRun = 0;
    this.lastEnd = null; this.cand = null; this.segPeak = -120;
    this.intervals = [];             // frames between counted mantras
    this.lastVoice = -1;
    this.onMantra = opts.onMantra || function () {};
  }
  var D = MantraDetector.prototype;

  D.level = function () { var r = this.peak - this.floor; return r <= 0 ? 0 : Math.max(0, Math.min(1, ((this.env[this.env.length - 1] || -120) - this.floor) / r)); };
  D.voiced = function (v) {
    var range = this.peak - this.floor;
    if (range < 6) return v > this.quiet + 6;                 // steady sound: voiced unless near the room's quiet level
    return v > this.floor + 0.25 * range;
  };
  D.silentMs = function () { return this.lastVoice < 0 ? 0 : (this.t - this.lastVoice) * FRAME; };
  D.periodSec = function () { return this.P * FRAME / 1000; };

  /* Calibration taps: the times (ms) at which the user tapped at mantra ends. */
  D.calibrate = function (tapTimesMs) {
    if (tapTimesMs.length < 3) return false;
    var iv = []; for (var i = 1; i < tapTimesMs.length; i++) iv.push(tapTimesMs[i] - tapTimesMs[i - 1]);
    var m = median(iv);
    if (m < 1500 || m > 15000) return false;
    this.P = m / FRAME; this.known = true;
    this.lastEnd = this.t; this.cand = null; this.segPeak = -120;
    return true;
  };
  /* The user tapped (+1 or −1 correction): restart the search from now. */
  D.resync = function () { this.lastEnd = this.t; this.cand = null; this.segPeak = -120; };

  D._estimatePeriod = function () {
    // autocorrelation of the last ~16 s of envelope; lags 1.8–9 s
    var n = Math.min(this.env.length, 800); if (n < 700) return 0;
    var e = this.env.slice(-n), mean = 0, i; for (i = 0; i < n; i++) mean += e[i]; mean /= n;
    for (i = 0; i < n; i++) e[i] -= mean;
    var best = 0, bestLag = 0, lo = 90, hi = Math.min(450, n - 100), ac = [];
    for (var lag = lo; lag <= hi; lag++) {
      var s = 0; for (i = 0; i + lag < n; i++) s += e[i] * e[i + lag];
      s /= n; ac[lag] = s;                                   // biased: favours the shortest true period
      if (s > best) { best = s; bestLag = lag; }
    }
    if (!bestLag || best <= 0) return 0;
    // the shortest lag that is nearly as strong (a multiple of the period is always strong too)
    for (lag = lo + 1; lag < hi; lag++) {
      if (ac[lag] >= 0.8 * best && ac[lag] >= ac[lag - 1] && ac[lag] >= ac[lag + 1]) return lag;
    }
    return bestLag;
  };

  D._commit = function (i) {
    if (this.lastEnd != null) {
      var iv = i - this.lastEnd;
      this.intervals.push(iv);
      if (this.intervals.length > 12) this.intervals.shift();
      if (this.intervals.length >= 4) {                       // keep adapting to the chanter's pace
        var m = median(this.intervals.slice(-8));
        this.P = Math.max(this.P * 0.8, Math.min(this.P * 1.25, m));
      }
    }
    this.lastEnd = i; this.cand = null; this.segPeak = -120;
    this.onMantra({ atMs: i * FRAME, intervalMs: this.intervals.length ? this.intervals[this.intervals.length - 1] * FRAME : null });
  };

  D.push = function (db) {
    this.t++;
    var raw = this.raw; raw.push(db); if (raw.length > 15) raw.shift();
    var sm = 0; for (var i = 0; i < raw.length; i++) sm += raw[i]; sm /= raw.length;     // 300 ms average
    this.env.push(sm); if (this.env.length > 900) this.env.shift();
    if (this.t % 25 === 0 && this.env.length > 50) {
      var recent = this.env.slice(-500);
      this.floor = pct(recent, 0.08); this.peak = pct(recent, 0.92);
      this.quiet = Math.min(this.floor, this.quiet < -69 ? this.floor : this.quiet + 0.05);   // slowly tracks the room's quietest level
    }
    var voiced = this.voiced(sm);
    if (voiced) this.lastVoice = this.t;

    if (!this.started) {
      this.voicedRun = voiced ? this.voicedRun + 1 : 0;
      if (this.voicedRun >= 20) { this.started = true; if (this.lastEnd == null) this.lastEnd = this.t - 20; }
      return;
    }
    if (!this.known) {                                       // learn the rhythm from the voice
      if (this.env.length >= 800 && this.t % 50 === 0) {
        var p = this._estimatePeriod();
        if (p) {
          this.P = p; this.known = true;
          // credit the mantras chanted while the rhythm was being learnt
          var done = Math.floor((this.t - this.lastEnd) / p), from = this.lastEnd;
          for (var k = 1; k <= done; k++) { this.lastEnd = from + Math.round(k * p); this.onMantra({ atMs: this.lastEnd * FRAME, intervalMs: null, learnt: true }); }
          this.cand = null; this.segPeak = -120;
        }
      }
      return;
    }
    if (this.silentMs() > 6000) { this.cand = null; this.lastEnd = this.t; return; }   // stopped chanting: wait for the voice
    var since = this.t - this.lastEnd, P = this.P;
    if (sm > this.segPeak) this.segPeak = sm;
    if (since < 0.6 * P) return;
    if (!this.cand || sm < this.cand.v) this.cand = { i: this.t, v: sm };
    var c = this.cand, range = Math.max(6, this.peak - this.floor);
    var breath = c.v < this.floor + 0.22 * range;            // near the floor: a real breath or pause
    var rose = sm - c.v >= 0.3 * range && this.t - c.i >= 10;
    if (breath && rose && c.i - this.lastEnd >= 0.75 * P) { this._commit(c.i); return; }
    if (since >= 1.4 * P) this._commit(c.i);
  };

  /* ------------------------------------------------------------------ microphone */
  function VoiceCounter(opts) {
    this.opts = opts || {};
    this.det = new MantraDetector({ period: this.opts.period, onMantra: this._mantra.bind(this) });
    this.running = false; this.stream = null; this.ctx = null; this.timer = null;
    this.recorder = null; this.chunks = []; this.recordUrl = null;
    this.paused = false;
  }
  var V = VoiceCounter.prototype;
  VoiceCounter.supported = function () { return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && (window.AudioContext || window.webkitAudioContext)); };

  V.start = function () {
    var self = this;
    if (!VoiceCounter.supported()) return Promise.reject(new Error("unsupported"));
    return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true } }).then(function (stream) {
      self.stream = stream;
      var AC = window.AudioContext || window.webkitAudioContext;
      self.ctx = new AC();
      var src = self.ctx.createMediaStreamSource(stream);
      var an = self.ctx.createAnalyser(); an.fftSize = 1024; an.smoothingTimeConstant = 0;
      src.connect(an);
      var buf = new Float32Array(an.fftSize);
      self.running = true;
      self.timer = setInterval(function () {
        if (self.paused) return;
        an.getFloatTimeDomainData(buf);
        var s = 0; for (var i = 0; i < buf.length; i++) s += buf[i] * buf[i];
        var db = 10 * Math.log10(s / buf.length + 1e-10);
        self.det.push(db);
        if (self.opts.onLevel) self.opts.onLevel(self.det.level(), self.det);
      }, FRAME);
      if (self.ctx.state === "suspended") self.ctx.resume();
      return true;
    });
  };
  V._mantra = function (ev) { if (!this.paused && this.opts.onMantra) this.opts.onMantra(ev); };
  V.pause = function () { this.paused = true; if (this.recorder && this.recorder.state === "recording") try { this.recorder.pause(); } catch (e) {} };
  V.resume = function () {
    this.paused = false; this.det.resync();
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
    if (this.recorder && this.recorder.state === "paused") try { this.recorder.resume(); } catch (e) {}
  };
  V.calibrate = function (taps) { return this.det.calibrate(taps); };
  V.resync = function () { this.det.resync(); };
  V.periodSec = function () { return this.det.known ? this.det.periodSec() : 0; };
  V.nowMs = function () { return this.det.t * FRAME; };

  /* Listen back: records the round so you can hear yourself afterwards. */
  V.startRecording = function () {
    this.stopRecording(true);
    if (!this.stream || !window.MediaRecorder) return;
    var self = this;
    try {
      var type = MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported("audio/webm;codecs=opus") ? "audio/webm;codecs=opus" : "";
      this.recorder = new MediaRecorder(this.stream, type ? { mimeType: type, audioBitsPerSecond: 24000 } : undefined);
      this.chunks = [];
      this.recorder.ondataavailable = function (e) { if (e.data && e.data.size) self.chunks.push(e.data); };
      this.recorder.start(1000);
    } catch (e) { this.recorder = null; }
  };
  V.stopRecording = function (discard) {
    var self = this;
    return new Promise(function (resolve) {
      var r = self.recorder; self.recorder = null;
      if (!r || r.state === "inactive") { resolve(null); return; }
      r.onstop = function () {
        if (discard || !self.chunks.length) { resolve(null); return; }
        if (self.recordUrl) URL.revokeObjectURL(self.recordUrl);
        self.recordUrl = URL.createObjectURL(new Blob(self.chunks, { type: r.mimeType || "audio/webm" }));
        self.chunks = [];
        resolve(self.recordUrl);
      };
      try { r.stop(); } catch (e) { resolve(null); }
    });
  };

  V.stop = function () {
    this.running = false;
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
    this.stopRecording(true);
    if (this.stream) this.stream.getTracks().forEach(function (t) { t.stop(); });
    if (this.ctx) try { this.ctx.close(); } catch (e) {}
    if (this.recordUrl) { URL.revokeObjectURL(this.recordUrl); this.recordUrl = null; }
    this.stream = null; this.ctx = null;
  };

  /* Round review: how even was the pace? (works for voice and tap counting) */
  function review(intervalsMs) {
    var iv = intervalsMs.filter(function (x) { return x > 600 && x < 30000; });
    if (iv.length < 12) return null;
    var med = median(iv);
    var dev = iv.map(function (x) { return Math.abs(x - med); });
    var mad = median(dev);
    var evenness = Math.max(0, Math.min(100, Math.round(100 - mad / med * 220)));
    return {
      n: iv.length, median: med, evenness: evenness,
      hurried: iv.filter(function (x) { return x < 0.75 * med; }).length,
      pauses: iv.filter(function (x) { return x > 1.6 * med; }).length,
      fastest: pct(iv, 0.05), slowest: pct(iv, 0.95), all: iv
    };
  }

  SJ.MantraDetector = MantraDetector;
  SJ.VoiceCounter = VoiceCounter;
  SJ.paceReview = review;
  if (typeof module !== "undefined") module.exports = { MantraDetector: MantraDetector, review: review };
})();
