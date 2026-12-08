(function () {
  "use strict";
  var R = window.RPR, el = R.el, STALE_MIN = 180;

  function robotCard(r) {
    var c = el("div", "card"), top = el("div", "row"), left = el("div");
    left.appendChild(el("div", "name", r.name));
    if (r.what) left.appendChild(el("div", "hint", r.what));
    top.appendChild(left);
    var right = el("div", "right");
    right.appendChild(el("div", "mid " + R.tone(r.pct), R.arrow(r.pct) + R.fmt(r.pct)));
    right.appendChild(el("div", "hint", "с начала"));
    top.appendChild(right); c.appendChild(top);
    var sub = el("div", "sub"), t = el("span", "", "Сегодня: ");
    t.appendChild(el("b", R.tone(r.today_pct), r.today_pct === null || r.today_pct === undefined ? "—" : R.fmt(r.today_pct)));
    sub.appendChild(t);
    sub.appendChild(el("span", "pill " + (r.status === "running" ? "ok" : r.status === "paused" ? "pause" : "na"), r.status_text));
    c.appendChild(sub); return c;
  }

  function chart(ch) {
    var vals = (ch && ch.values) || [], dates = (ch && ch.dates) || [];
    if (vals.length < 2) return null;
    var W = 340, H = 190, L = 44, Rr = 10, T = 12, B = 26;
    var mn = Math.min.apply(null, vals.concat([0])), mx = Math.max.apply(null, vals.concat([0]));
    if (mx - mn < 0.5) { mx += 0.25; mn -= 0.25; }
    var pad = (mx - mn) * 0.08; mx += pad; mn -= pad;
    function x(i) { return L + (W - L - Rr) * i / (vals.length - 1); }
    function y(v) { return T + (H - T - B) * (mx - v) / (mx - mn); }
    var ns = "http://www.w3.org/2000/svg", svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 " + W + " " + H); svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", "Итог всех роботов в процентах по дням");
    function add(tag, attrs, text) { var n = document.createElementNS(ns, tag); for (var k in attrs) n.setAttribute(k, attrs[k]); if (text !== undefined) n.textContent = text; svg.appendChild(n); return n; }
    var span = mx - mn, step = span > 8 ? 2 : span > 4 ? 1 : span > 2 ? 0.5 : 0.25;
    for (var g = Math.ceil(mn / step) * step; g <= mx; g += step) {
      add("line", { x1: L, x2: W - Rr, y1: y(g), y2: y(g), stroke: "#b57aff", "stroke-opacity": Math.abs(g) < 1e-9 ? 0.6 : 0.18, "stroke-width": 1 });
      add("text", { x: L - 6, y: y(g) + 4, "text-anchor": "end" }, (Math.round(g * 100) / 100).toLocaleString("ru-RU") + "%");
    }
    var d = ""; for (var i = 0; i < vals.length; i++) d += (i ? "L" : "M") + x(i).toFixed(1) + " " + y(vals[i]).toFixed(1);
    var last = vals[vals.length - 1], col = last >= 0 ? "#3dff9a" : "#ff5d73";
    add("path", { d: d, fill: "none", stroke: col, "stroke-width": 3, "stroke-linejoin": "round", "stroke-linecap": "round" });
    add("circle", { cx: x(vals.length - 1), cy: y(last), r: 4.5, fill: col });
    add("text", { x: L, y: H - 6 }, dates[0]); add("text", { x: W - Rr, y: H - 6, "text-anchor": "end" }, dates[dates.length - 1]);
    var wrap = el("div", "card chart"); wrap.appendChild(svg); return wrap;
  }

  function render(root, d) {
    R.clear(root);
    root.appendChild(el("h1", "", "Как дела у роботов"));
    var ageMin = d.updated_ts ? (Date.now() / 1000 - d.updated_ts) / 60 : null;
    if (ageMin !== null && ageMin > STALE_MIN) root.appendChild(el("div", "warn-box", "Данные давно не обновлялись (последнее обновление: " + d.updated_msk + "). Цифры могут быть старыми."));
    var t = d.total || {}, hero = el("div", "card");
    hero.appendChild(el("div", "hint", "Все роботы вместе, с начала"));
    hero.appendChild(el("div", "big " + R.tone(t.pct), R.arrow(t.pct) + R.fmt(t.pct)));
    var sub = el("div", "sub"), today = el("span", "", "Сегодня: ");
    today.appendChild(el("b", R.tone(t.today_pct), R.fmt(t.today_pct))); sub.appendChild(today);
    sub.appendChild(el("span", "pill " + (t.running === t.count ? "ok" : "pause"), "работает " + t.running + " из " + t.count));
    hero.appendChild(sub); root.appendChild(hero);
    var ch = chart(d.chart);
    if (ch) { root.appendChild(el("h2", "", "Итог по дням")); root.appendChild(ch); root.appendChild(el("p", "hint", "До 6 декабря в итоге только закрытые сделки, дальше — вместе с открытыми.")); }
    root.appendChild(el("h2", "", "Роботы"));
    (d.robots || []).forEach(function (r) { root.appendChild(robotCard(r)); });
    if ((d.paper || []).length) {
      root.appendChild(el("h2", "", "Понарошку, на бумаге"));
      d.paper.forEach(function (r) { root.appendChild(robotCard(r)); });
      root.appendChild(el("p", "hint", "Бумажный результат считается отдельно и в общий итог не входит."));
    }
    if ((d.stocks || []).length) {
      root.appendChild(el("h2", "", "Акции (учебные)"));
      d.stocks.forEach(function (s) {
        var c = el("div", "card"), row = el("div", "row"), left = el("div");
        left.appendChild(el("div", "name", s.name)); left.appendChild(el("div", "hint", "за " + s.days + " дн., на " + s.as_of));
        row.appendChild(left); var right = el("div", "right");
        right.appendChild(el("div", "mid " + R.tone(s.pct), R.arrow(s.pct) + R.fmt(s.pct)));
        row.appendChild(right); c.appendChild(row); root.appendChild(c);
      });
    }
    var cta = el("div", "cta-row");
    cta.appendChild(R.btn("btn-primary", "Хочу такого же робота", function () { location.hash = "#apply"; }));
    root.appendChild(cta);
    root.appendChild(el("p", "hint updated", "Обновлено: " + d.updated_msk));
    root.appendChild(R.note(d.disclaimer || R.DISCLAIMER));
  }

  R.tabs.robots = function (root) {
    R.clear(root); root.appendChild(el("p", "loading", "Загружаю…"));
    R.loadJson("data.json").then(function (d) { render(root, d); }).catch(function () {
      R.clear(root);
      root.appendChild(el("p", "error", "Не получилось загрузить данные. Попробуйте открыть позже."));
      root.appendChild(R.note(R.DISCLAIMER));
    });
  };
})();
