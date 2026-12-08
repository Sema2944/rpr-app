(function () {
  "use strict";
  var BOT = "robot_protiv_rynka_bot";
  var R = window.RPR = { BOT: BOT, tabs: {}, catalog: null };
  var qs = new URLSearchParams(location.search);

  R.tg = function () { return window.Telegram && window.Telegram.WebApp; };
  R.initTg = function () {
    try {
      var tg = R.tg(); if (!tg) return;
      tg.ready(); tg.expand();
      if (tg.setHeaderColor) tg.setHeaderColor("#07060c");
      if (tg.setBackgroundColor) tg.setBackgroundColor("#07060c");
    } catch (e) {}
  };
  R.initTg();

  // sendData работает только если приложение открыто кнопкой клавиатуры («Открыть приложение»).
  // У такого запуска в initData нет query_id (он есть у меню-кнопки и inline-кнопок).
  R.canSend = function () {
    if (qs.get("sd") === "1") return true;
    if (qs.get("sd") === "0") return false;
    var tg = R.tg();
    if (!tg || !tg.initData) return false;
    var u = tg.initDataUnsafe || {};
    return !u.query_id;
  };
  R.username = function () {
    if (qs.get("un")) return qs.get("un");
    var tg = R.tg(); var u = tg && tg.initDataUnsafe && tg.initDataUnsafe.user;
    return (u && u.username) || "";
  };
  R.sendData = function (obj) { R.tg().sendData(JSON.stringify(obj)); };

  R.el = function (tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = text;
    return n;
  };
  R.clear = function (n) { while (n.firstChild) n.removeChild(n.firstChild); };
  R.text = function (cls, s) { var n = R.el("p", cls || "pre", s); return n; };
  R.card = function () { var c = R.el("div", "card"); for (var i = 0; i < arguments.length; i++) if (arguments[i]) c.appendChild(arguments[i]); return c; };

  R.openLink = function (href) {
    var tg = R.tg();
    try {
      if (tg && /^https:\/\/t\.me\//.test(href) && tg.openTelegramLink) { tg.openTelegramLink(href); return; }
      if (tg && tg.openLink && /^https?:/.test(href)) { tg.openLink(href); return; }
    } catch (e) {}
    window.open(href, "_blank");
  };
  R.link = function (cls, label, href) {
    var a = R.el("a", cls, label); a.href = href;
    a.addEventListener("click", function (e) { if (/^https?:/.test(href)) { e.preventDefault(); R.openLink(href); } });
    return a;
  };
  R.btn = function (cls, label, fn) {
    var b = R.el("button", "btn " + cls, label); b.type = "button"; b.addEventListener("click", fn); return b;
  };

  R.fmt = function (v) {
    if (v === null || v === undefined || isNaN(v)) return "—";
    var s = Math.abs(v).toLocaleString("ru-RU", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return (v > 0 ? "+" : (v < 0 ? "−" : "")) + s + "%";
  };
  R.tone = function (v) { return v > 0.004 ? "up" : (v < -0.004 ? "down" : "flat"); };
  R.arrow = function (v) { return v > 0.004 ? "▲ " : (v < -0.004 ? "▼ " : ""); };

  R.loadJson = function (url) {
    return fetch(url + "?_=" + Date.now(), { cache: "no-store" }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  };
  R.loadCatalog = function () {
    if (R.catalog) return Promise.resolve(R.catalog);
    return R.loadJson("catalog.json").then(function (c) { R.catalog = c; return c; });
  };
  R.note = function (s) { return R.el("div", "note", s); };
  R.DISCLAIMER = "Учебные (демо) счета, не реальные деньги, не инвестиционная рекомендация.";
})();
