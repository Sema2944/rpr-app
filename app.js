(function () {
  "use strict";
  var R = window.RPR, root = document.getElementById("root"), nav = document.getElementById("tabs");
  R.root = root;
  var TABS = [["robots", "Роботы"], ["apply", "Заявка"], ["how", "Как это работает"], ["my", "Мои роботы"], ["contact", "Связаться"]];
  TABS.forEach(function (t) {
    var a = R.el("a", "tab", t[1]); a.href = "#" + t[0]; a.dataset.tab = t[0]; a.setAttribute("role", "tab"); nav.appendChild(a);
  });
  var timer = null;
  function route() {
    var h = (location.hash || "#robots").replace("#", "").split("/")[0];
    if (!R.tabs[h]) h = "robots";
    Array.prototype.forEach.call(nav.children, function (a) {
      var on = a.dataset.tab === h; a.classList.toggle("active", on); a.setAttribute("aria-selected", on ? "true" : "false");
      if (on && a.scrollIntoView) { try { a.scrollIntoView({ block: "nearest", inline: "center" }); } catch (e) {} }
    });
    clearInterval(timer); timer = null;
    R.tabs[h](root);
    if (h === "robots") timer = setInterval(function () { if (!document.hidden) R.tabs.robots(root); }, 5 * 60 * 1000);
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", route);
  route();
})();
