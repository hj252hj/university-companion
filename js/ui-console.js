/* 大学陪伴 · 控制台（首屏学生台账）；所有拼入 HTML 字段统一 esc */
window.UC = window.UC || {};
UC.views.console = {
  name: '控制台', group: '总览', pri: '', render: function (root) {
    var S = UC.store, E = UC.engine, U = UC.ui, p = S.state.profile;
    if (!p) {
      root.innerHTML = U.head('大学陪伴', '校规适配的大学事务操作系统——把你学校的规则和你的现实日程，变成今天能执行、算得清、查得到出处的大学行动清单。') +
        U.banner('info', '全部计算在本地代码完成，档案/课表/任务只存浏览器 localStorage。模型为可选增强（用户自带百炼 key），未启用时全本地解析。') +
        '<div class="panel" style="text-align:center;padding:34px"><h2>开始使用</h2><p class="muted">评委可直接载入体验档案（大三·电子信息·目标考研，含课表/任务/本校规则示例/培养方案片段，均为演示数据，日期相对今天动态生成）。</p>' +
        '<div class="btn-row" style="justify-content:center"><button class="btn btn-seal" id="c-demo">一键载入体验档案</button><button class="btn btn-ink" id="c-new">手动建档</button></div></div>' +
        '<div class="panel"><h2>三条边界</h2><ul class="muted" style="margin:0;padding-left:20px"><li>不承诺知道所有学校规定；只承诺有校规后不乱猜，并指出缺什么。</li><li>不做法律 / 升学 / 心理诊断。</li><li>首版不爬取、不建大库，档案只存本地。</li></ul></div>';
      root.querySelector('#c-demo').onclick = function () { if (S.loadDemo()) U.toast('体验档案已载入', 'ok'); };
      root.querySelector('#c-new').onclick = U.profileModal;
      return;
    }
    var b = E.budget(), dl = E.nearestDeadline(), cp = E.creditProgress(p), week = E.currentWeek(p), wr = E.weeksRemaining(p);
    var conf = E.conflicts(week), pending = S.state.rules.filter(function (r) { return r.status === 'pending' || r.status === 'conflict'; });
    var ledger = '<div class="ledger">' +
      cell(wr == null ? '—' : wr, '周', '本学期剩余周数', '第 ' + (week == null ? '—' : week) + ' / ' + U.esc(p.semesterWeeks || 18) + ' 周', '') +
      cell(b ? b.available.toFixed(1) : '—', 'h', '每周可用小时', b ? '计划 ' + b.planned.toFixed(1) + 'h · ' + U.esc(b.state) : '未设目标', b && b.state === '超载' ? 'alarm' : (b && b.state === '接近上限' ? 'warn' : 'good')) +
      cell(dl && !dl.none ? E.countdownText(dl) : '无', '', '最近死线', dl && !dl.none ? U.esc(dl.title) + ' · ' + U.esc(dl.date) : '近期无截止', dl && !dl.none && dl.days <= 3 ? 'alarm' : '') +
      cell(cp ? cp.totalGap : '—', '分', '当前学分缺口', cp ? '已修 ' + cp.totalEarned + ' / ' + cp.totalRequired : '未录培养方案', cp && cp.totalGap > 0 ? 'warn' : 'good') +
      '</div>';
    function cell(num, unit, lbl, sub, cls) { return '<div class="ledger-cell ' + cls + '"><div class="num">' + U.esc(num) + '<small>' + U.esc(unit) + '</small></div><div class="lbl">' + U.esc(lbl) + '</div><div class="sub">' + sub + '</div></div>'; }

    var today = new Date(), wd = today.getDay() === 0 ? 7 : today.getDay();
    var todayCourses = S.state.events.filter(function (e) { return E.courseActive(e, week) && e.day === wd; }).sort(function (a, c) { return a.p1 - c.p1; });
    var brief = '<div class="panel"><h2>今日简报 · ' + U.esc(S.todayStr()) + ' ' + U.esc(E.dayName(wd)) + '</h2>' +
      (todayCourses.length ? '<table class="ledger-table"><tr><th>节次</th><th>课程</th><th>地点</th></tr>' + todayCourses.map(function (c) { return '<tr><td class="n">' + U.esc(c.p1) + '–' + U.esc(c.p2) + '</td><td>' + U.esc(c.title) + '</td><td>' + U.esc(c.location || '—') + '</td></tr>'; }).join('') + '</table>' : '<p class="muted">今天没有课（按当前周次）。</p>') +
      (conf.length ? U.banner('error', '<b>' + conf.length + ' 处时间冲突</b>，去「课表与冲突」处理。') : '') +
      (b && b.state === '超载' ? U.banner('error', '<b>时间超载</b>：计划 ' + b.planned.toFixed(1) + 'h &gt; 可用 ' + b.available.toFixed(1) + 'h。任务生成已暂停，请先在「时间预算」选择调整方案。') : '') +
      (pending.length ? U.banner('warn', pending.length + ' 条规则待确认/冲突，去「校规识别器」补齐出处。') : '') +
      (dl && !dl.none ? '<p class="muted">最近死线：<b>' + U.esc(dl.title) + '</b>（' + U.esc(dl.date) + (dl.time ? ' ' + U.esc(dl.time) : '') + '），剩 ' + U.esc(E.countdownText(dl)) + '。</p>' : '') +
      (dl && dl.todayExpired && dl.todayExpired.length ? U.banner('warn', '<b>今日已过期</b>（过点未消失）：' + dl.todayExpired.map(function (x) { return U.esc(x.title) + (x.time ? ' ' + U.esc(x.time) : ''); }).join('、')) : '') +
      '</div>';

    var todos = S.state.tasks.filter(function (t) { return t.status !== 'done'; }).sort(function (a, c) {
      var ka = a.kind === 'must' ? 0 : 1, kc = c.kind === 'must' ? 0 : 1;
      if (a.due && c.due) return a.due < c.due ? -1 : 1; if (a.due) return -1; if (c.due) return 1; return ka - kc;
    }).slice(0, 3);
    var three = '<div class="panel"><h2>本周只做三件事</h2><div id="c-three"></div></div>';

    var done = S.state.tasks.filter(function (t) { return t.status === 'done'; }).length, total = S.state.tasks.length;
    var pct = total ? Math.round(done / total * 100) : 0;
    var progress = '<div class="panel"><h2>任务完成率 <span class="count">' + done + ' / ' + total + '</span></h2><div class="progress"><i style="width:' + pct + '%"></i></div><p class="muted" style="margin:6px 0 0">' + pct + '% 完成 · 延期 ' + S.state.tasks.filter(function (t) { return t.status === 'deferred'; }).length + ' 项</p>' +
      '<div class="btn-row"><button class="btn btn-sm" id="c-tasks">任务闭环</button><button class="btn btn-sm" id="c-rules">校规识别器</button><button class="btn btn-sm" id="c-schedule">课表与冲突</button><button class="btn btn-sm" id="c-budget">时间预算</button></div></div>';

    root.innerHTML = U.head('学生控制台', '记得住 · 算得清 · 管得动。每个数字都由本地代码算出，每条结论可回链原文。') +
      (p.demo ? U.banner('warn', '当前为<b>演示数据</b>（演示大学·大三·电子信息·考研，日期相对今天动态生成）。可在设置中一键清空，换成你的真实档案。') : '') +
      ledger + '<div class="cols" style="margin-top:12px">' + brief + three + '</div>' + progress;

    var host = root.querySelector('#c-three');
    if (!todos.length) host.innerHTML = U.empty('暂无待办。去「任务闭环」生成本学期清单。');
    else todos.forEach(function (t) {
      var card = U.el('div', 'task kind-' + t.kind);
      var main = U.el('div');
      main.appendChild(U.el('div', 'task-title', t.title));
      var meta = U.el('div', 'task-meta');
      [t.due ? '截止 ' + t.due : '截止未提供', '预计 ' + t.estHours + 'h', t.ruleId ? '绑定规则' : ''].forEach(function (x) { if (x) meta.appendChild(U.el('span', null, x)); });
      main.appendChild(meta); card.appendChild(main);
      var actions = U.el('div', 'task-actions'); var doneBtn = U.el('button', 'btn btn-sm', '完成');
      doneBtn.onclick = function () { S.commit(function (st) { var x = st.tasks.find(function (y) { return y.id === t.id; }); if (x) { x.status = 'done'; x.completedAt = S.todayStr(); } }, '已完成'); };
      actions.appendChild(doneBtn); card.appendChild(actions); host.appendChild(card);
    });
    [['c-tasks', 'tasks'], ['c-rules', 'rules'], ['c-schedule', 'schedule'], ['c-budget', 'budget']].forEach(function (pair) {
      var e = root.querySelector('#' + pair[0]); if (e) e.onclick = function () { U.switchView(pair[1]); };
    });
  }
};