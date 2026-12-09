/* Language: English or हिन्दी.
   - The content bundle (quotes, prayers, verses' translations, names) is switched to Hindi here, before
     any screen reads it, from the dictionary in content_hi.js (English text -> Hindi).
   - Interface text is translated where it appears: every text node and label the app puts on screen is
     looked up in the UI dictionary. Numbers and Hindi names inside it become {1}, {2}… so one entry
     covers "Round 3 of 16" and "Round 4 of 16" alike (tools/i18n/uikeys.py builds keys the same way).
   Changing the language reloads the page. */
(function () {
  "use strict";
  var SJ = (window.SJ = window.SJ || {});
  var lang = "en", stored = null;
  try {
    var raw = (window.Android && Android.getItem) ? Android.getItem("sj_state_v1") : window.localStorage.getItem("sj_state_v1");
    if (raw) { var st = JSON.parse(raw); stored = st && st.settings && st.settings.lang; }
  } catch (e) {}
  if (stored === "hi" || stored === "en") lang = stored;
  else { try { if (/^hi\b/i.test(navigator.language || "")) lang = "hi"; } catch (e) {} }
  var HI = window.SJ_HI || null;
  if (lang === "hi" && !HI) lang = "en";
  SJ.lang = lang;
  SJ.locale = function () { return lang === "hi" ? "hi-IN" : "en-IN"; };
  SJ.setLang = function (l) {
    if (l === lang) return;
    SJ.store.settings.lang = l; SJ.store.save(true);
    try { if (window.Android && Android.setLang) Android.setLang(l); } catch (e) {}
    setTimeout(function () { location.reload(); }, 60);
  };
  document.documentElement.lang = lang;
  if (lang !== "hi") { SJ.t = function (s) { return s; }; return; }

  /* ---- content ---- */
  var CD = HI.content, SKIP = { verse: 1, id: 1, key: 1, image: 1, theme: 1, book: 1, acharya: 1, ref: 1 };
  (function walk(o) {
    if (!o || typeof o !== "object") return;
    for (var k in o) {
      if (!Object.prototype.hasOwnProperty.call(o, k) || SKIP[k]) continue;
      var v = o[k];
      if (typeof v === "string") { if (CD[v]) o[k] = CD[v]; }
      else if (v && typeof v === "object") walk(v);
    }
  })(window.SJ_CONTENT);

  /* ---- interface ---- */
  var UI = HI.ui;
  /* Tokens that become {n}: names from the content bundle (where the code wrote them in English they are
     put back in Hindi), runs of Hindi text, and numbers. */
  var NAMES = (HI.names || []).map(function (n) { return n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); });
  var TOK = new RegExp((NAMES.length ? NAMES.join("|") + "|" : "") + "[\\u0900-\\u097F]+(?:[\\s\\-–'’]+[\\u0900-\\u097F]+)*|[+−-]?\\d(?:[\\d,.:]*\\d)?(?:×|%)?", "g");
  var miss = SJ.i18nMissing = {};
  function tr(text) {
    if (!/[A-Za-z]{2}/.test(text)) return null;
    var t = text.replace(/\s+/g, " ").trim();
    if (!t) return null;
    var out = UI[t];
    if (out == null) {
      var vals = [];
      var k = t.replace(TOK, function (m) { vals.push(CD[m] || m); return "{" + vals.length + "}"; });
      out = UI[k];
      if (out == null) { miss[t] = 1; return null; }
      out = out.replace(/\{(\d+)\}/g, function (m, i) { return vals[i - 1] != null ? vals[i - 1] : m; });
    }
    var lead = text.match(/^\s*/)[0], trail = text.match(/\s*$/)[0];
    return lead + out + trail;
  }
  SJ.t = function (s) { var r = tr(String(s)); return r == null ? s : r; };
  var ATTRS = ["aria-label", "placeholder", "title"];
  function doText(n) {
    var p = n.parentNode;
    if (!p || p.nodeName === "SCRIPT" || p.nodeName === "STYLE") return;
    var v = n.nodeValue;
    if (n.__done === v) return;
    var r = tr(v);
    if (r != null && r !== v) { n.__done = r; n.nodeValue = r; } else n.__done = v;
  }
  function doAttr(el, a) {
    var v = el.getAttribute(a); if (!v) return;
    var r = tr(v); if (r != null && r !== v) el.setAttribute(a, r);
  }
  function doTree(root) {
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n;
    while ((n = w.nextNode())) doText(n);
    for (var i = 0; i < ATTRS.length; i++) {
      if (root.hasAttribute && root.hasAttribute(ATTRS[i])) doAttr(root, ATTRS[i]);
      var els = root.querySelectorAll ? root.querySelectorAll("[" + ATTRS[i] + "]") : [];
      for (var j = 0; j < els.length; j++) doAttr(els[j], ATTRS[i]);
    }
  }
  function start() {
    doTree(document.body);
    new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) {
        var m = list[i];
        if (m.type === "characterData") doText(m.target);
        else if (m.type === "attributes") doAttr(m.target, m.attributeName);
        else for (var j = 0; j < m.addedNodes.length; j++) doTree(m.addedNodes[j]);
      }
    }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
})();
