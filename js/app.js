/* Bootstrap + hooks called by the Android shell. */
(function () {
  "use strict";
  var SJ = window.SJ, U = SJ.ui, S = SJ.store;

  /* Android back button: return true when handled in the app. */
  SJ.onBack = function () {
    if (document.querySelector(".overlay")) return true;   // panels need an explicit choice
    return U.back();
  };
  SJ.onAppPause = null;
  SJ.appPaused = function () { if (SJ.onAppPause) SJ.onAppPause(); S.save(true); };
  SJ.appResumed = function () { if (U.current && U.current.name === "home") U.show("home", {}, { replace: true }); };

  /* Browser preview: hardware back via Escape. */
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") SJ.onBack();
    if ((e.key === "ArrowUp" || e.key === "ArrowDown") && SJ.onVolumeKey) { e.preventDefault(); SJ.onVolumeKey(); }
  });

  /* First run: start from the phone's own text-size setting. */
  if (!S.state.onboarded) {
    try { if (window.Android && Android.systemFontScale) S.settings.fontScale = Math.max(0.85, Math.min(1.8, +Android.systemFontScale() || 1)); } catch (e) {}
  }
  /* the native side shows notifications and the floating window in the same language */
  try { if (window.Android && Android.setLang) Android.setLang(SJ.lang); } catch (e) {}
  /* Script errors go into the problem report (Settings › About › Problem report). */
  var errCount = 0;
  window.addEventListener("error", function (e) {
    if (++errCount > 5) return;
    try { if (window.Android && Android.noteProblem) Android.noteProblem("script: " + e.message + " @ " + String(e.filename || "").split("/").pop() + ":" + e.lineno); } catch (x) {}
  });
  /* A sitting left unsaved on an earlier day is saved for that day, with the round in progress. */
  var a = S.state.active;
  if (a && a.day && a.day !== S.dayKey()) S.saveInterrupted(a);
  a = S.state.active;
  var recovered = /[?&]recovered=1/.test(location.search);
  U.setMode("home");
  if (!S.state.onboarded) U.show("onboard", {}, { reset: true });
  else if (recovered && a && a.snap) {
    /* the page had to be restarted in the middle of japa: go straight back to the sitting */
    U.show("chant", { resume: a }, { reset: true });
    setTimeout(function () { U.toast("The app restarted itself — your sitting is safe. Tap play to continue."); }, 600);
  }
  else U.show("home", {}, { reset: true });
})();
