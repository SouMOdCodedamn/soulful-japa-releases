/* Fetches a new version when there is one, and switches to it from the home screen only. */
(function () {
  if (!("serviceWorker" in navigator)) return;
  var had = !!navigator.serviceWorker.controller, waiting = false;
  function apply() {
    var ui = window.SJ && SJ.ui;
    if (waiting && ui && ui.current && ui.current.name === "home" && !document.querySelector(".overlay, #sheet-root > *")) {
      waiting = false;
      location.reload();
    }
  }
  navigator.serviceWorker.addEventListener("controllerchange", function () {
    if (had) { waiting = true; apply(); }
    had = true;
  });
  navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(function (reg) {
    function look() { reg.update().catch(function () {}); }
    document.addEventListener("visibilitychange", function () { if (!document.hidden) look(); });
    window.addEventListener("online", look);
    setInterval(look, 30 * 60 * 1000);
  });
  setInterval(apply, 3000);
})();
