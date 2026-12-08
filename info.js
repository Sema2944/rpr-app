(function () {
  "use strict";
  var R = window.RPR, el = R.el;
  function load(root, fn) {
    R.clear(root); root.appendChild(el("p", "loading", "Загружаю…"));
    R.loadCatalog().then(function (c) { R.clear(root); fn(c); }).catch(function () { R.clear(root); root.appendChild(el("p", "error", "Не получилось загрузить данные. Попробуйте открыть позже.")); });
  }
  function goApply(label) { var r = el("div", "cta-row"); r.appendChild(R.btn("btn-primary", label || "Оставить заявку", function () { location.hash = "#apply"; })); return r; }

  R.tabs.how = function (root) {
    load(root, function (c) {
      root.appendChild(el("h1", "", "Как это работает"));
      root.appendChild(R.card(el("p", "pre", c.greeting)));
      root.appendChild(el("h2", "", "Цены"));
      c.stages.forEach(function (s) { root.appendChild(el("h3", "", s.title)); root.appendChild(R.card(el("p", "pre", s.packages_text))); });
      root.appendChild(el("h2", "", "Подписка"));
      root.appendChild(R.card(el("p", "pre", c.stages[0].subscriptions_text)));
      root.appendChild(R.note(c.notes.server_ai));
      root.appendChild(el("h2", "", "Что дальше после заявки"));
      root.appendChild(R.card(el("p", "pre", c.next_steps)));
      root.appendChild(R.note(c.payment_note));
      root.appendChild(el("h2", "", "Частые вопросы"));
      [["Чем отличаются ступени?", c.stage_help], ["Чем отличаются роботы?", c.robot_diff], ["Какую биржу выбрать?", c.exchange_help], ["Про ИИ-агента", c.notes.agent_test], ["Реальный счёт", c.notes.live_switch]].forEach(function (q) {
        var d = el("details", "faq"); d.appendChild(el("summary", "", q[0])); d.appendChild(el("p", "pre", q[1])); root.appendChild(d);
      });
      root.appendChild(goApply());
      root.appendChild(R.note(c.notes.disclaimer_tariff));
    });
  };

  R.tabs.my = function (root) {
    R.clear(root);
    root.appendChild(el("h1", "", "Мои роботы"));
    root.appendChild(R.card(
      el("p", "pre", "Ваши личные цифры по вашим роботам бот пришлёт в чат: проценты с начала, сегодня и график. Данные клиента приложение не хранит и не видит, поэтому показывает их бот."),
      el("p", "pre", "Нажмите кнопку — окно закроется, и бот отправит отчёт. Если роботов пока нет, бот предложит оставить заявку.")
    ));
    var row = el("div", "cta-row");
    row.appendChild(R.btn("btn-primary", "Показать мои роботы в чате", function () {
      if (R.canSend()) { try { R.sendData({ v: 1, type: "moi" }); return; } catch (e) {} }
      var tg = R.tg(); R.openLink("https://t.me/" + R.BOT + "?start=moi"); if (tg && tg.close) setTimeout(function () { tg.close(); }, 300);
    }));
    root.appendChild(row);
    if (!R.canSend()) root.appendChild(el("p", "hint", "Откроется чат с ботом, и он пришлёт отчёт."));
    root.appendChild(R.note(R.DISCLAIMER));
  };

  R.tabs.contact = function (root) {
    load(root, function (c) {
      root.appendChild(el("h1", "", "Связаться"));
      root.appendChild(R.card(el("p", "pre", c.notes.executor), el("p", "pre", "Пишите в любое время. " + c.sla_before_20.replace("Заявка пришла", "Если вы написали") + " " + c.sla_after_20.replace("Заявка пришла", "Если вы написали"))));
      var col = el("div", "cta-col");
      col.appendChild(R.link("btn btn-tg", "Написать в Telegram", c.contact.owner_url));
      col.appendChild(R.link("btn btn-ghost", "Чат с ботом", "https://t.me/" + R.BOT));
      col.appendChild(R.link("btn btn-ghost", "Telegram-канал", "https://t.me/robot_protiv_rynka"));
      root.appendChild(col);
      root.appendChild(goApply());
      root.appendChild(R.note(c.notes.disclaimer_tariff));
    });
  };
})();
