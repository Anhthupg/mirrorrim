// Classic (non-module) script, loaded BEFORE the app: if anything fails while loading or running, the error is
// written on the page in plain words instead of leaving a blank screen. Also: ?reset=1 clears saved settings.
(function () {
  if (new URLSearchParams(location.search).get("reset")) {
    try { ["mirrorrim.v1", "multicam.v1"].forEach(function (k) { localStorage.removeItem(k); }); } catch (e) { /* nothing saved */ } // keys as in js/brand.js
  }
  var box = null;
  function show(msg) {
    if (!box) {
      box = document.getElementById("boot-error");
      if (!box) return;
      box.hidden = false;
    }
    var line = document.createElement("div");
    line.textContent = String(msg).slice(0, 500);
    box.querySelector(".lines").append(line);
  }
  window.addEventListener("error", function (e) {
    show((e.message || "Error") + (e.filename ? " (" + e.filename.split("/").pop() + ":" + e.lineno + ")" : ""));
  });
  window.addEventListener("unhandledrejection", function (e) {
    show("Promise: " + (e.reason && (e.reason.message || e.reason.name) || e.reason));
  });
})();
