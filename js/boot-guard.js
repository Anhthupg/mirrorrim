// Classic (non-module) script, loaded BEFORE the app: if anything fails while loading or running, the error is
// written on the page in plain words instead of leaving a blank screen. Also: ?reset=1 clears saved settings.
// Only errors from THIS app's own script files are shown. Browsers and their add-ons put scripts of their own into
// every page (6/12/2026, Brave on an iPhone: "__firefox__", its wallet's "window.ethereum"); their errors come
// reported against the page itself ("phone.html:1") or as "Script error." with no details, and are not this app's.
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
  var base = location.href.replace(/[?#].*$/, "").replace(/[^/]*$/, ""); // this page's folder: the app's files are under it
  function ours(file) { return !!file && file.indexOf(base) === 0 && /\.m?js$/.test(file.split(/[?#]/)[0]); }
  window.addEventListener("error", function (e) {
    if (!ours(e.filename)) return; // the page itself (a browser's injected script) or "Script error." from elsewhere
    show((e.message || "Error") + " (" + e.filename.split("/").pop() + ":" + e.lineno + ")");
  });
  window.addEventListener("unhandledrejection", function (e) {
    var st = e.reason && e.reason.stack;
    if (st && st.indexOf(base) < 0) return; // raised in someone else's script
    show("Promise: " + (e.reason && (e.reason.message || e.reason.name) || e.reason));
  });
})();
