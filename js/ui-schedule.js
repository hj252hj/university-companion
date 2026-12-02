/* 大学陪伴 · 课表引擎与冲突预警（P0）：粘贴→结构化→校验→确认写入；≥90分钟空窗/冲突/提前量/倒计时
   安全：所有拼入 HTML 的字段统一 esc；事件时间严格 HH:MM 校验。 */
window.UC = window.UC || {};
UC.views.schedule = {
  name: '课表与冲突', group: '规则与日程', pri: 'P0', render: function (root) {
    var S = UC.store, E = UC.engine, P = UC.parse, U = UC.ui, D = UC.data, p = S.state.profile;
    var week = p ? E.currentWeek(p) : null, map = E.pm();
    root.innerHTML = U.head('课表引擎与冲突预警', '只做标准周课表（不推导单双周）。课程/考试/作业死线/申请截止统一进 events，由本地代码算冲突、≥90分钟整块空窗、材料准备提前量与死线倒计时。') +
      '<div class="panel"><h2>粘贴课表文本</h2><div class="field"><textarea id="tt-text" placeholder="每行一门课，例如：\n周一 1-2节 信号与系统 1-16周 教三201\n周二 第3-4节 数字信号处理 第1-16周 教二108"></textarea></div>' +
      '<div class="btn-row"><button class="btn btn-ink" id="tt-parse">解析课表</button><button class="btn btn-ghost btn-sm" id="tt-bad">载入"无法识别的表格"样例</button><span class="muted">解析失败会引导手动录入，不会静默写入。</span></div><div id="tt-preview"></div></div>' +
      '<div class="panel"><h2>手动录入课程</h2><div class="field-row">' +
      '<div class="field"><label>课程名</label><input id="mn-title"></div>' +
      '<div class="field"><label>星期</label><select id="mn-day">' + [1, 2, 3, 4, 5, 6, 7].map(function (d) { return '<option value="' + d + '">' + E.dayName(d) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label>起节</label><input id="mn-p1" type="number" min="1" max="' + map.length + '" value="1"></div>' +
      '<div class="field"><label>止节</label><input id="mn-p2" type="number" min="1" max="' + map.length + '" value="2"></div>' +
      '<div class="field"><label>起周</label><input id="mn-w1" type="number" min="1" value="1"></div>' +
      '<div class="field"><label>止周</label><input id="mn-w2" type="number" min="1" value="' + ((p && p.semesterWeeks) || 16) + '"></div>' +
      '<div class="field"><label>地点</label><input id="mn-loc"></div></div>' +
      '<div class="btn-row"><button class="btn" id="mn-add">写入课程</button></div></div>' +
      '<div class="cols"><div class="panel"><h2>本周课表 <span class="count">第 ' + U.esc(week == null ? '—' : week) + ' 周</span></h2><div id="tt-grid"></div></div>' +
      '<div class="panel"><h2>冲突预警 <span class="count" id="cf-count"></span></h2><div id="tt-conflicts"></div><h2 style="margin-top:14px">≥90 分钟整块空窗</h2><div id="tt-free"></div></div></div>' +
      '<div class="panel"><h2>考试 / 死线 / 申请 <span class="count">' + S.state.events.filter(function (e) { return e.type !== 'course'; }).length + '</span></h2>' +
      '<div class="field-row"><div class="field"><label>标题</label><input id="ev-title"></div>' +
      '<div class="field"><label>类型</label><select id="ev-type"><option value="exam">考试</option><option value="deadline">作业死线</option><option value="application">申请截止</option></select></div>' +
      '<div class="field"><label>日期</label><input id="ev-date" placeholder="YYYY-MM-DD"></div><div class="field"><label>时间(HH:MM)</label><input id="ev-time" placeholder="09:00"></div>' +
      '<div class="field"><label>时长(分)</label><input id="ev-dur" type="number" value="120"></div><div class="field"><label>材料准备(h)</label><input id="ev-prep" type="number" value="0"></div></div>' +
      '<div class="btn-row"><button class="btn" id="ev-add">添加事件</button></div><div id="ev-list" style="margin-top:12px"></div></div>';

    root.querySelector('#tt-bad').onclick = function () { root.querySelector('#tt-text').value = D.dirtyInputs.badTable.text; U.toast('已载入脏表格样例'); };
    root.querySelector('#tt-parse').onclick = function () {
      var btn = this; if (btn.disabled) return;
      var text = root.querySelector('#tt-text').value.trim(); if (!text) { U.toast('请先粘贴课表', 'err'); return; }
      btn.disabled = true; btn.textContent = '解析中…';
      var restore = function () { btn.disabled = false; btn.textContent = '解析课表'; };
      var prev = root.querySelector('#tt-preview');
      var local = P.parseTimetable(text);
      var parityNote = /单周|双周|单双周/.test(text);
      var show = function (items, errors, unparsed, label) {
        restore();
        var html = U.banner('ok', '解析来源：' + U.esc(label)) +
          (parityNote ? U.banner('warn', '检测到单双周描述：<b>按全学期每周计入</b>（本应用只做标准周课表，不推导单双周）。如需精确请拆分手动录入。') : '') +
          (errors.length ? U.banner('error', '<b>' + errors.length + ' 行校验失败</b>：<br>' + errors.map(function (e) { return U.esc(e.line) + ' → ' + U.esc(e.reason); }).join('<br>') + '<br>请修正后重新解析，或用下方手动录入。') : '') +
          (unparsed.length ? U.banner('warn', unparsed.length + ' 行无法识别（表头/框线等），已跳过。') : '') +
          (items.length ? '<table class="ledger-table"><tr><th>星期</th><th>节次</th><th>周次</th><th>课程</th><th>地点</th></tr>' + items.map(function (it) { return '<tr><td>' + U.esc(E.dayName(it.day)) + '</td><td class="n">' + U.esc(it.p1) + '–' + U.esc(it.p2) + '</td><td class="n">' + U.esc(it.w1) + '–' + U.esc(it.w2) + (it.weekWarn ? '（默认·待确认）' : '') + '</td><td>' + U.esc(it.title) + '</td><td>' + U.esc(it.location || '—') + '</td></tr>'; }).join('') + '</table><div class="btn-row"><button class="btn btn-ink" id="tt-ok">确认写入 ' + items.length + ' 门课</button><button class="btn btn-ghost" id="tt-no">放弃</button></div>' : U.empty('没有可写入的课程。解析失败请用手动录入。'));
        prev.innerHTML = html;
        var ok = prev.querySelector('#tt-ok'); if (ok) ok.onclick = function () {
          if (S.mutate(function (st) { items.forEach(function (it) { S.addEvent({ type: 'course', title: it.title, day: it.day, p1: it.p1, p2: it.p2, w1: it.w1, w2: it.w2, location: it.location }); }); })) U.toast('已写入 ' + items.length + ' 门课', 'ok');
          prev.innerHTML = ''; root.querySelector('#tt-text').value = ''; UC.views.schedule.render(root); U.bindSource(root);
        };
        var no = prev.querySelector('#tt-no'); if (no) no.onclick = function () { prev.innerHTML = ''; };
      };
      if (UC.model.enabled()) {
        prev.innerHTML = U.banner('info', '解析中…');
        UC.model.call('timetable', text, UC.model.sanitize(p)).then(function (res) {
          if (!res.fallback && Array.isArray(res.data) && !P.validateTimetableJSON(res.data).length) show(res.data, [], [], '模型解析 + 程序校验' + (res.truncated ? '（输入超6000字已截断）' : ''));
          else show(local.items, local.errors, local.unparsed, '本地解析' + (res.fallback ? '（' + res.reason + '）' : '（模型输出未通过校验）'));
        });
      } else show(local.items, local.errors, local.unparsed, '本地解析（未启用模型）');
    };
    root.querySelector('#mn-add').onclick = function () {
      var g = function (id) { return root.querySelector('#mn-' + id).value; };
      var it = { title: g('title').trim(), day: +g('day'), p1: +g('p1'), p2: +g('p2'), w1: +g('w1'), w2: +g('w2'), location: g('loc').trim() };
      var errs = P.validateTimetableJSON([it]);
      if (!it.title || errs.length) { U.toast('录入非法：' + (errs.join('；') || '缺课程名'), 'err'); return; }
      if (S.mutate(function (st) { S.addEvent(Object.assign({ type: 'course' }, it)); })) U.toast('课程已写入', 'ok'); UC.views.schedule.render(root);
    };
    root.querySelector('#ev-add').onclick = function () {
      var g = function (id) { return root.querySelector('#ev-' + id).value.trim(); };
      var date = g('date'); if (!S.parseDate(date)) { U.toast('日期非法（YYYY-MM-DD，且须真实存在）', 'err'); return; }
      var time = g('time');
      if (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) { U.toast('时间非法，须 HH:MM（00:00–23:59）', 'err'); return; }
      if (!g('title')) { U.toast('缺标题', 'err'); return; }
      var dur = +g('dur'), prep = +g('prep');
      if (!(dur >= 1 && dur <= 1440) || !(prep >= 0 && prep <= 100)) { U.toast('时长/准备小时数值非法', 'err'); return; }
      S.commit(function (st) { S.addEvent({ type: g('type'), title: g('title'), date: date, time: time || null, durationMin: dur, prepHours: prep }); }, '事件已添加');
      UC.views.schedule.render(root);
    };

    var grid = root.querySelector('#tt-grid');
    var courses = S.state.events.filter(function (e) { return E.courseActive(e, week); });
    var gh = '<div class="tt-grid"><div class="tt-cell tt-head">节</div>' + [1, 2, 3, 4, 5, 6, 7].map(function (d) { return '<div class="tt-cell tt-head">' + E.dayName(d) + '</div>'; }).join('');
    for (var per = 1; per <= map.length; per++) {
      gh += '<div class="tt-cell tt-head">' + per + '</div>';
      for (var d = 1; d <= 7; d++) {
        var occ = courses.filter(function (c) { return c.day === d && c.p1 <= per && per <= c.p2; });
        var cls = occ.length > 1 ? 'tt-conflict' : (occ.length === 1 ? 'tt-course' : '');
        gh += '<div class="tt-cell ' + cls + '" title="' + U.esc(occ.map(function (o) { return o.title; }).join(' / ')) + '">' + (occ.length ? U.esc(occ[0].title.slice(0, 6)) + (occ.length > 1 ? '·冲突' : '') : '') + '</div>';
      }
    }
    grid.innerHTML = gh + '</div>';

    var conf = E.conflicts(week);
    root.querySelector('#cf-count').textContent = conf.length;
    root.querySelector('#tt-conflicts').innerHTML = conf.length ? conf.map(function (c) { return U.banner('error', '<b>' + U.esc(c.a) + '</b> × <b>' + U.esc(c.b) + '</b><br>' + U.esc(c.detail)); }).join('') : U.banner('ok', '当前周次无时间冲突。');
    var freeHtml = '';
    for (var dd = 1; dd <= 7; dd++) { var fb = E.freeBlocks(dd, week, 90); if (fb.length) freeHtml += '<div style="margin:4px 0"><b style="font-size:12.5px">' + E.dayName(dd) + '</b> ' + fb.map(function (g) { return '<span class="free-block">' + U.esc(g.start) + '–' + U.esc(g.end) + ' · ' + U.esc(g.minutes) + '分钟</span>'; }).join('') + '</div>'; }
    root.querySelector('#tt-free').innerHTML = freeHtml || U.empty('本周无≥90分钟整块空窗。');

    var evs = S.state.events.filter(function (e) { return e.type !== 'course'; }).sort(function (a, b) { return (a.date || '') < (b.date || '') ? -1 : 1; });
    var evHost = root.querySelector('#ev-list'); evHost.innerHTML = '';
    if (!evs.length) { evHost.innerHTML = U.empty('暂无考试/死线/申请事件。'); }
    else {
      var tbl = U.el('table', 'ledger-table');
      var headRow = U.el('tr'); ['标题', '类型', '日期', '倒计时', '准备', ''].forEach(function (h) { headRow.appendChild(U.el('th', null, h)); }); tbl.appendChild(headRow);
      var TYPE = { exam: '考试', deadline: '死线', application: '申请' };
      evs.forEach(function (e) {
        var d = S.parseDate(e.date), diff = d ? Math.ceil((d - new Date()) / 86400000) : null;
        var cd = diff == null ? '—' : (diff < 0 ? '已过' : diff + ' 天');
        var tr = U.el('tr');
        [U.el('td', null, e.title), U.el('td', null, TYPE[e.type] || e.type), U.el('td', 'n', e.date + (e.time ? ' ' + e.time : '')), U.el('td', 'n', cd), U.el('td', 'n', e.prepHours ? e.prepHours + 'h' : '—')].forEach(function (c) { tr.appendChild(c); });
        var delTd = U.el('td'); var delBtn = U.el('button', 'btn btn-sm btn-ghost', '删');
        delBtn.onclick = function () { S.commit(function (st) { S.remove(st.events, e.id); }, '已删除'); UC.views.schedule.render(root); };
        delTd.appendChild(delBtn); tr.appendChild(delTd); tbl.appendChild(tr);
      });
      evHost.appendChild(tbl);
    }
    U.bindSource(root);
  }
};