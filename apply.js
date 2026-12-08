(function () {
  "use strict";
  var R = window.RPR, el = R.el;
  var KEY = "rpr_apply_v1";
  var STEPS = ["stage", "package", "sub", "card", "name", "contact", "robot", "exchange", "server", "confirm"];
  var st = { step: "stage", d: {} };
  try { var saved = JSON.parse(sessionStorage.getItem(KEY) || "null"); if (saved && saved.d) st = saved; } catch (e) {}
  function save() { try { sessionStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }
  function go(step) { st.step = step; save(); R.tabs.apply(R.root); window.scrollTo(0, 0); }
  function idx() { return STEPS.indexOf(st.step); }
  function back() { var i = idx(); if (st.step === "robot_text") return go("robot"); if (st.step === "exchange_text") return go("exchange"); if (i > 0) go(STEPS[i - 1]); }
  function find(list, key) { for (var i = 0; i < list.length; i++) if (list[i].key === key) return list[i]; return null; }
  function help(root, label, text) {
    var box = el("div", "help"), open = false, body = el("div", "help-body", text); body.hidden = true;
    var b = R.btn("btn-ghost btn-small", label, function () { open = !open; body.hidden = !open; });
    box.appendChild(b); box.appendChild(body); root.appendChild(box);
  }
  function head(root, n, title) {
    root.appendChild(el("div", "step", "Шаг " + n + " из 9"));
    root.appendChild(el("h1", "", title));
  }
  function option(root, label, sub, fn, sel) {
    var b = el("button", "opt" + (sel ? " sel" : "")); b.type = "button";
    b.appendChild(el("span", "opt-t", label)); if (sub) b.appendChild(el("span", "opt-s", sub));
    b.addEventListener("click", fn); root.appendChild(b);
  }
  function nav(root, extra) {
    var row = el("div", "nav-row");
    if (idx() > 0 || st.step === "robot_text" || st.step === "exchange_text") row.appendChild(R.btn("btn-ghost", "← Назад", back));
    row.appendChild(R.btn("btn-ghost", "Начать заново", function () { st = { step: "stage", d: {} }; save(); R.tabs.apply(R.root); window.scrollTo(0, 0); }));
    root.appendChild(row);
  }
  function inputStep(root, n, title, hint, field, next, opts) {
    opts = opts || {};
    head(root, n, title);
    root.appendChild(el("p", "pre", hint));
    var inp = el(opts.area ? "textarea" : "input", "field"); if (!opts.area) inp.type = "text";
    inp.maxLength = opts.max || 200; inp.value = st.d[field] || ""; if (opts.ph) inp.placeholder = opts.ph;
    root.appendChild(inp);
    var err = el("p", "error small"); err.hidden = true; root.appendChild(err);
    function done() {
      var v = inp.value.replace(/[\u0000-\u001f\u007f\u202a-\u202e]/g, " ").replace(/\s+/g, " ").trim();
      if (!v && !opts.optional) { err.textContent = "Заполните это поле."; err.hidden = false; return; }
      st.d[field] = v; save(); next();
    }
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter" && !opts.area) { e.preventDefault(); done(); } });
    var row = el("div", "cta-row"); row.appendChild(R.btn("btn-primary", opts.cta || "Дальше", done)); root.appendChild(row);
    if (opts.extra) opts.extra(root, inp, done);
    nav(root);
  }

  function banner(root) {
    if (R.canSend()) return;
    var b = el("div", "warn-box");
    b.appendChild(el("b", "", "Отправить заявку отсюда нельзя. "));
    b.appendChild(document.createTextNode("Это окно открыто не кнопкой «Открыть приложение» под полем ввода в чате, поэтому Telegram не даёт передать боту данные. Вы можете посмотреть цены и шаги здесь, а заявку оформить в чате или закрыть окно и открыть приложение кнопкой внизу чата (если кнопки нет, напишите боту /app)."));
    var row = el("div", "cta-row");
    row.appendChild(R.link("btn btn-tg", "Продолжить заявку в чате", "https://t.me/" + R.BOT + "?start=app"));
    b.appendChild(row); root.appendChild(b);
  }

  function fromPrice(c, stageKey) {
    var best = null;
    c.packages.forEach(function (p) { var v = p.by_stage[stageKey]; if (v && (!best || v.rub < best.rub)) best = v; });
    return best ? best.price.replace(/ разово.*$/, "") : "";
  }
  var VIEWS = {};
  VIEWS.stage = function (root, c) {
    head(root, 1, "Выберите ступень");
    root.appendChild(el("p", "pre", c.greeting));
    c.stages.forEach(function (s) { option(root, s.title + " — от " + fromPrice(c, s.key), s.summary, function () { st.d.stage_key = s.key; save(); go("package"); }, st.d.stage_key === s.key); });
    help(root, "В чём разница?", c.stage_help);
  };
  VIEWS.package = function (root, c) {
    var s = find(c.stages, st.d.stage_key); if (!s) return go("stage");
    head(root, 2, "Выберите пакет");
    root.appendChild(el("p", "pre", s.packages_text));
    c.packages.forEach(function (p) { var v = p.by_stage[s.key]; option(root, p.title + " — " + v.price, v.summary, function () { st.d.package_key = p.key; save(); go("sub"); }, st.d.package_key === p.key); });
    help(root, "Подробнее о пакетах", c.package_help); nav(root);
  };
  VIEWS.sub = function (root, c) {
    var s = find(c.stages, st.d.stage_key); if (!s) return go("stage");
    head(root, 3, "Выберите тариф подписки");
    root.appendChild(el("p", "pre", s.subscriptions_text));
    c.subscriptions.forEach(function (u) { option(root, u.button_title, null, function () { st.d.subscription_key = u.key; save(); go("card"); }, st.d.subscription_key === u.key); });
    help(root, "Подробнее о тарифах", c.subscription_help); nav(root);
  };
  VIEWS.card = function (root, c) {
    var combo = c.combos[st.d.stage_key + "|" + st.d.package_key + "|" + st.d.subscription_key]; if (!combo) return go("stage");
    head(root, 4, "Ваш выбор");
    root.appendChild(R.card(el("p", "pre", combo.card)));
    root.appendChild(R.note(c.notes.server_ai)); root.appendChild(R.note(c.notes.agent_test));
    var row = el("div", "cta-row"); row.appendChild(R.btn("btn-primary", "Всё верно, дальше", function () { go("name"); })); root.appendChild(row); nav(root);
  };
  VIEWS.name = function (root) { inputStep(root, 5, "Как к вам обращаться?", "Имя или ник, как вам удобно.", "name", function () { go("contact"); }, { ph: "Например, Анна" }); };
  VIEWS.contact = function (root, c) {
    var un = R.username();
    inputStep(root, 6, "Контакт для связи", un ? "Можно написать другой контакт или нажать кнопку — возьмём ваш Telegram." : "Например, Telegram-ник (@name).", "contact",
      function () { delete st.d.contact_username; go("robot"); }, { ph: "@name", max: 120, extra: function (r2) {
        if (un) { var row = el("div", "cta-row"); row.appendChild(R.btn("btn-tg", "Использовать @" + un, function () { st.d.contact = "@" + un; st.d.contact_username = true; save(); go("robot"); })); r2.insertBefore(row, r2.querySelector(".nav-row")); }
      } });
    root.appendChild(R.note(c.secret_note));
  };
  VIEWS.robot = function (root, c) {
    head(root, 7, "Какой робот нужен?");
    root.appendChild(el("p", "pre", "Какой робот нужно установить или сопровождать?"));
    c.robots.forEach(function (r) { option(root, r.label, null, function () { st.d.robot = r.key; save(); go(r.key === "robot_other" ? "robot_text" : "exchange"); }, st.d.robot === r.key); });
    option(root, "Посоветуйте сами", null, function () { st.d.robot = "robot_advise"; save(); go("exchange"); }, st.d.robot === "robot_advise");
    help(root, "В чём разница?", c.robot_diff); help(root, "Что советуете?", c.robot_advice); nav(root);
  };
  VIEWS.robot_text = function (root) { inputStep(root, 7, "Какой робот?", "Напишите, какой робот нужен.", "robot_text", function () { go("exchange"); }, { ph: "Название робота" }); };
  VIEWS.exchange = function (root, c) {
    head(root, 8, "Какая биржа?");
    c.exchanges.forEach(function (r) { option(root, r.label, null, function () { st.d.exchange = r.key; save(); go(r.key === "ex_other" ? "exchange_text" : "server"); }, st.d.exchange === r.key); });
    option(root, "Не знаю", null, function () { st.d.exchange = "ex_unknown"; save(); go("server"); }, st.d.exchange === "ex_unknown");
    help(root, "Какую выбрать?", c.exchange_help); nav(root);
  };
  VIEWS.exchange_text = function (root) { inputStep(root, 8, "Какая биржа?", "Напишите, какая биржа.", "exchange_text", function () { go("server"); }, { ph: "Название биржи" }); };
  VIEWS.server = function (root, c) {
    head(root, 9, "Есть ли у вас сервер?");
    root.appendChild(el("p", "pre", "Есть ли у вас сервер (VPS или свой компьютер, который может работать постоянно)?"));
    c.servers.forEach(function (r) { option(root, r.label, null, function () { st.d.server = r.key; save(); go("confirm"); }, st.d.server === r.key); });
    nav(root);
  };
  function labelOf(list, key, text) { if (key === "robot_advise") return "Посоветуйте сами"; if (key === "ex_unknown") return "Не знаю, подскажем"; var o = find(list, key); return o ? (o.key.slice(-5) === "other" ? text : o.label) : ""; }
  VIEWS.confirm = function (root, c) {
    var d = st.d, combo = c.combos[d.stage_key + "|" + d.package_key + "|" + d.subscription_key]; if (!combo) return go("stage");
    root.appendChild(el("div", "step", "Последний шаг")); root.appendChild(el("h1", "", "Проверьте заявку"));
    var comment = (d.comment || "").trim();
    var body = combo.confirm_head + "Как обращаться: " + d.name + "\nКонтакт: " + d.contact + "\nРобот: " + labelOf(c.robots, d.robot, d.robot_text) + "\nБиржа: " + labelOf(c.exchanges, d.exchange, d.exchange_text) + "\nСервер: " + (find(c.servers, d.server) || {}).label + "\n" + (comment ? "Комментарий: " + comment + "\n" : "") + combo.confirm_tail;
    root.appendChild(R.card(el("p", "pre", body)));
    var ta = el("textarea", "field"); ta.maxLength = 500; ta.placeholder = "Комментарий (по желанию)"; ta.value = d.comment || "";
    ta.addEventListener("change", function () { d.comment = ta.value.replace(/\s+/g, " ").trim(); save(); VIEWS_rerender(); });
    root.appendChild(ta);
    if (!R.canSend()) {
      root.appendChild(el("p", "hint", "Чтобы отправить заявку из приложения, откройте его кнопкой «Открыть приложение» под полем ввода в чате. Сейчас можно продолжить в чате — данные из этого окна туда не переносятся, бот спросит их заново."));
      var r0 = el("div", "cta-row"); r0.appendChild(R.link("btn btn-tg", "Продолжить заявку в чате", "https://t.me/" + R.BOT + "?start=app")); root.appendChild(r0);
    } else {
      var err = el("p", "error small"); err.hidden = true; root.appendChild(err);
      var row = el("div", "cta-row");
      row.appendChild(R.btn("btn-primary", "Подтвердить и отправить", function () {
        var p = { v: 1, type: "lead", stage_key: d.stage_key, package_key: d.package_key, subscription_key: d.subscription_key, name: d.name, robot: d.robot, exchange: d.exchange, server: d.server };
        if (d.contact_username && R.username()) p.contact_username = true; else p.contact = d.contact;
        if (d.robot === "robot_other") p.robot_text = d.robot_text; if (d.exchange === "ex_other") p.exchange_text = d.exchange_text;
        if ((d.comment || "").trim()) p.comment = d.comment.trim();
        try { R.sendData(p); R.clear(root); root.appendChild(el("h1", "", "Отправляю…")); root.appendChild(el("p", "pre", "Окно закроется, подтверждение придёт в чат с ботом.")); try { sessionStorage.removeItem(KEY); } catch (e) {} }
        catch (e) { err.textContent = "Не получилось отправить из приложения. Продолжите заявку в чате: /start."; err.hidden = false; }
      }));
      root.appendChild(row);
    }
    root.appendChild(R.note(c.notes.disclaimer_tariff)); nav(root);
  };
  function VIEWS_rerender() { R.tabs.apply(R.root); }

  R.tabs.apply = function (root) {
    R.root = root; R.clear(root);
    R.loadCatalog().then(function (c) {
      R.clear(root); banner(root);
      var v = VIEWS[st.step] || VIEWS.stage; v(root, c);
    }).catch(function () { R.clear(root); root.appendChild(el("p", "error", "Не получилось загрузить условия. Откройте позже или напишите боту /start.")); });
  };
  // Только для скриншотов/проверки: ?demo=<шаг> подставляет пример ответов в память окна. Ничего не отправляет.
  var demo = new URLSearchParams(location.search).get("demo");
  if (demo && VIEWS[demo]) {
    st = { step: demo, d: { stage_key: "stage_demo", package_key: "pkg_turnkey", subscription_key: "sub_basic", name: "Анна", contact: "@anna", robot: "robot_nfi", exchange: "ex_bybit", server: "server_no" } };
  }
  R.applyReset = function () { st = { step: "stage", d: {} }; save(); };
  R.applyDebug = function (step, d) { st = { step: step, d: d || st.d }; };
})();
