/* Persistence, history and statistics.
   Data is kept in Android SharedPreferences through the native bridge
   (window.Android), with localStorage as the fallback in a browser. */
(function () {
  "use strict";
  var SJ = (window.SJ = window.SJ || {});
  var KEY = "sj_state_v1";

  var DEFAULTS = {
    v: 2,
    onboarded: false,
    settings: {
      fontScale: 1.0,          // 0.85 – 1.8
      theme: "dark",           // dark | light
      quoteEvery: 18,          // beads between automatic quote changes
      bellEvery: 18,           // beads between bells (0 = off)
      reminderSound: "temple_bell",
      roundSound: "hk_tone2",
      reminderVolume: 0.7,
      vibrate: true,
      beadHaptic: false,
      introMode: "first",      // Pañca-tattva mantra: off | first (before the first mala) | every (before every mala)
      pitchKey: "",            // Śrīla Prabhupāda's voice: "" = as recorded (about A2); else a key of SJ.PITCHES
      ringOpacity: 1,          // counter visibility (fade it to see the photo and quote)
      floatOver: true,         // keep a small floating counter when you switch to another app during japa
      mantraGlow: true,        // light up the mahā-mantra two words at a time
      dailyGoal: 16,
      keepAwake: true,
      showMantra: true,
      mantraScript: "hindi",   // hindi | roman
      speed: 1.0,
      heardEvery: 4,           // "Heard" credits whole blocks of this many beads
      voice: "prabhupada",     // prabhupada | silent
      silentCount: "tap",      // tap | auto | voice
      silentPace: 15,
      acharyaGift: true,
      offencePopup: true,      // Soulful Japa reminder when the counter / Heard is touched
      beadStyle: "tulasi",     // tulasi | neem | sandal | crystal | classic
      quoteOpacity: 0.58,      // quote box background (0 = see-through, 1 = solid)
      voicePeriod: 0,          // learnt length of one mantra (s) for voice counting
      recordRound: true,       // voice counting: keep the round's audio to listen back
      photo: { on: true, visibility: 0.55, id: "p001", auto: 0, set: "all" },
      notify: { on: false, h: 5, m: 30 }
    },
    history: [],
    days: {},
    quotePos: {},              // mode -> {order:[...], pos:n}
    bags: {},
    heartful: { day: "", next: 1 },
    active: null
  };

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function merge(base, extra) {
    if (!extra || typeof extra !== "object") return base;
    Object.keys(extra).forEach(function (k) {
      if (base[k] && typeof base[k] === "object" && !Array.isArray(base[k]) && extra[k] && typeof extra[k] === "object" && !Array.isArray(extra[k])) {
        base[k] = merge(base[k], extra[k]);
      } else {
        base[k] = extra[k];
      }
    });
    return base;
  }

  function rawGet() {
    try { if (window.Android && Android.getItem) return Android.getItem(KEY); } catch (e) {}
    try { return window.localStorage.getItem(KEY); } catch (e) { return null; }
  }
  function rawSet(v) {
    try { if (window.Android && Android.setItem) { Android.setItem(KEY, v); return; } } catch (e) {}
    try { window.localStorage.setItem(KEY, v); } catch (e) {}
  }

  var state = clone(DEFAULTS);
  try { var saved = rawGet(); if (saved) state = merge(clone(DEFAULTS), JSON.parse(saved)); } catch (e) {}
  // migrate v1 sound names
  var oldSounds = { bell_temple: "temple_bell", bowl: "bell", chime: "hk_tone", jingle: "service_bell", round_done: "hk_tone2" };
  if (oldSounds[state.settings.reminderSound]) state.settings.reminderSound = oldSounds[state.settings.reminderSound];
  if (state.settings.reminderEvery && !state._migrated2) { state.settings.bellEvery = state.settings.reminderEvery; state._migrated2 = true; }
  // v1.3: Pañca-tattva setting became off / first / every
  if (state.settings.intro === false && !state._migrated3) state.settings.introMode = "off";
  state._migrated3 = true;

  var timer = null;
  function save(now) {
    if (timer) { clearTimeout(timer); timer = null; }
    if (now) { rawSet(JSON.stringify(state)); return; }
    timer = setTimeout(function () { timer = null; rawSet(JSON.stringify(state)); }, 400);
  }

  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function dayKey(d) { d = d || new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }

  function today() {
    var k = dayKey();
    return state.days[k] || { rounds: 0, ms: 0, beads: 0, heard: 0, modes: {} };
  }

  /* Commit one round (full or partial) to a given day. Sittings call this only when saved. */
  function addRound(mode, info, day) {
    var k = day || dayKey();
    var d = state.days[k] || (state.days[k] = { rounds: 0, ms: 0, beads: 0, heard: 0, modes: {} });
    d.rounds += info.full ? 1 : 0;
    d.ms += info.ms || 0;
    d.beads += info.beads || 0;
    d.heard += info.heard || 0;
    if (info.full) d.modes[mode] = (d.modes[mode] || 0) + 1;
    save();
  }

  function addSession(s) {
    state.history.unshift(s);
    if (state.history.length > 400) state.history.length = 400;
    save(true);
  }

  /* Save a sitting: commits every round in its log, then the session record. */
  function commitSitting(a, extra) {
    var day = a.day || dayKey(), ms = 0, beads = 0, heard = 0, full = 0;
    (a.log || []).forEach(function (r) {
      addRound(a.mode, { full: !r.partial, ms: r.ms, beads: r.beads, heard: r.heard }, day);
      ms += r.ms; beads += r.beads; heard += r.heard; if (!r.partial) full++;
    });
    if (a.mode === "heartful" && a.lastMala && day === dayKey()) setHeartfulNext(a.lastMala + 1);
    if (full || beads) addSession(merge({ id: Date.now(), mode: a.mode, start: a.start, end: Date.now(), rounds: full, beads: beads, heard: heard, ms: ms,
      heardPct: beads ? Math.round(heard / beads * 100) : null, voice: a.voice }, extra || {}));
    state.active = null;
    save(true);
  }

  /* A sitting that was left open (the app was closed, crashed or another sitting was started):
     save its finished rounds and the beads of the round in progress, so nothing chanted is lost. */
  function saveInterrupted(a) {
    if (!a) return 0;
    var b = JSON.parse(JSON.stringify(a)), sn = a.snap || {};
    b.log = (a.log || []).slice();
    if (sn.bead > 0 && sn.bead < 108) b.log.push({ partial: true, ms: sn.roundMs || 0, beads: sn.bead, heard: sn.heard || 0 });
    var full = (a.log || []).length;
    if (b.log.length) commitSitting(b, { note: "", interrupted: true }); else { state.active = null; save(true); }
    return full;
  }

  /* Rounds chanted away from the app, added by hand. */
  function addManual(dayKeyStr, rounds) {
    for (var i = 0; i < rounds; i++) addRound("manual", { full: true, ms: 0, beads: 108, heard: 0 }, dayKeyStr);
    addSession({ id: Date.now(), mode: "manual", start: Date.now(), end: new Date(dayKeyStr + "T12:00:00").getTime(), rounds: rounds, beads: rounds * 108, heard: 0, ms: 0, heardPct: null, manual: true });
  }

  function insights() {
    var best = 0, bestDay = null, sum30 = 0, d = new Date();
    Object.keys(state.days).forEach(function (k) { var r = state.days[k].rounds; if (r > best) { best = r; bestDay = k; } });
    for (var i = 0; i < 30; i++) { var k = dayKey(addDays(d, -i)); sum30 += (state.days[k] || {}).rounds || 0; }
    return { best: best, bestDay: bestDay, avg30: Math.round(sum30 / 30 * 10) / 10 };
  }

  function streak() {
    var cur = 0, d = new Date();
    if (!(state.days[dayKey(d)] && state.days[dayKey(d)].rounds > 0)) d = addDays(d, -1);
    while (state.days[dayKey(d)] && state.days[dayKey(d)].rounds > 0) { cur++; d = addDays(d, -1); }
    var best = 0, run = 0, keys = Object.keys(state.days).sort(), prev = null;
    keys.forEach(function (k) {
      if (!(state.days[k].rounds > 0)) return;
      var dt = new Date(k + "T00:00:00");
      run = prev && (dt - prev) / 864e5 < 1.5 ? run + 1 : 1;
      best = Math.max(best, run); prev = dt;
    });
    return { current: cur, best: Math.max(best, cur) };
  }

  function totals() {
    var r = 0, ms = 0, days = 0;
    Object.keys(state.days).forEach(function (k) { var d = state.days[k]; r += d.rounds; ms += d.ms; if (d.rounds > 0) days++; });
    return { rounds: r, ms: ms, days: days };
  }

  function lastDays(n) {
    var out = [], d = new Date();
    for (var i = n - 1; i >= 0; i--) {
      var x = addDays(d, -i), k = dayKey(x);
      out.push({ key: k, date: x, data: state.days[k] || { rounds: 0, ms: 0, modes: {} } });
    }
    return out;
  }

  function shuffled(n) {
    var order = []; for (var i = 0; i < n; i++) order.push(i);
    for (var j = n - 1; j > 0; j--) { var r = Math.floor(Math.random() * (j + 1)); var t = order[j]; order[j] = order[r]; order[r] = t; }
    return order;
  }
  function nextFromBag(name, size) {
    var b = state.bags[name];
    if (!b || !b.order || b.order.length !== size || b.pos >= size) b = state.bags[name] = { order: shuffled(size), pos: 0 };
    var idx = b.order[b.pos++];
    save();
    return idx;
  }

  /* Ordered quote deck per mode: a fixed shuffle you can step through
     forwards and backwards; it wraps round after the last quote. */
  function deck(name, size, shuffle) {
    var d = state.quotePos[name];
    if (!d || !d.order || d.order.length !== size) d = state.quotePos[name] = { order: shuffle ? shuffled(size) : shuffled(size).sort(function (a, b) { return a - b; }), pos: 0 };
    return d;
  }
  function deckStep(name, size, shuffle, delta) {
    var d = deck(name, size, shuffle);
    d.pos = ((d.pos + delta) % size + size) % size;
    save();
    return { index: d.order[d.pos], pos: d.pos };
  }
  function deckCurrent(name, size, shuffle) { var d = deck(name, size, shuffle); return { index: d.order[d.pos], pos: d.pos }; }

  function heartfulNext() {
    if (state.heartful.day !== dayKey()) return 1;
    return state.heartful.next || 1;
  }
  function setHeartfulNext(n) {
    state.heartful = { day: dayKey(), next: ((n - 1) % 16) + 1 };
    save();
  }

  SJ.store = {
    get state() { return state; },
    get settings() { return state.settings; },
    save: save, dayKey: dayKey, addManual: addManual, insights: insights, addDays: addDays, today: today, addRound: addRound, addSession: addSession, commitSitting: commitSitting, saveInterrupted: saveInterrupted,
    streak: streak, totals: totals, lastDays: lastDays, nextFromBag: nextFromBag,
    deckStep: deckStep, deckCurrent: deckCurrent,
    heartfulNext: heartfulNext, setHeartfulNext: setHeartfulNext,
    reset: function () { state = clone(DEFAULTS); save(true); }
  };
})();
