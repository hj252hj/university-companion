/* 大学陪伴 · 任务闭环与阶段检查清单（P0）：静态模板+个性化；绑定规则/容量/死线；完成/延期/调整 */
window.UC = window.UC || {};
UC.views.tasks = {
  name: '任务闭环', group: '算得清', pri: 'P0', render: function (root) {
    var S = UC.store, E = UC.engine, U = UC.ui, p = S.state.profile;
    var filter = 'all';
    root.innerHTML = U.head('任务闭环与阶段检查清单', '建档生成本学期必做/建议做清单（静态权威模板 + 个性化微调）。路线图绑定本校规则、时间容量与目标死线，输出含预计耗时、前置条件、来源与完成状态的任务，不输出空泛建议。') +
      '<div class="panel"><h2>生成本学期清单</h2><div class="btn-row"><button class="btn btn-ink" id="tk-gen">生成清单（容量闸门）</button><span class="muted">超载时拒绝生成，先调整时间预算。</span></div><div id="tk-genprev"></div></div>' +
      '<div class="panel"><h2>任务 <span class="count" id="tk-count"></span></h2><div class="btn-row" id="tk-filters"></div><div id="tk-list"></div></div>';

    root.querySelector('#tk-gen').onclick = function () {
      var res = E.generateTasks(), prev = root.querySelector('#tk-genprev');
      if (res.blocked) {
        prev.innerHTML = U.banner('error', '<b>已拒绝生成</b>：' + U.esc(res.reason) + (res.adjustments && res.adjustments.length ? '<br>三个调整方案：' + res.adjustments.map(function (a) { return U.esc(a.name) + '（' + U.esc(a.desc) + '）'; }).join('；') : '')) + '<div class="btn-row"><button class="btn btn-seal btn-sm" id="tk-gobudget">去时间预算调整</button></div>';
        prev.querySelector('#tk-gobudget').onclick = function () { U.switchView('budget'); };
        return;
      }
      if (!res.tasks.length) { prev.innerHTML = U.banner('ok', '没有新任务可生成（清单已齐）。'); return; }
      prev.innerHTML = U.banner('ok', '可生成 ' + res.tasks.length + ' 项（已去重）。勾选后加入：') +
        '<table class="ledger-table"><tr><th></th><th>任务</th><th>类</th><th class="n">预计h</th><th>截止</th><th>来源</th></tr>' +
        res.tasks.map(function (t, i) { return '<tr><td><input type="checkbox" checked data-geni="' + i + '"></td><td>' + U.esc(t.title) + '</td><td>' + U.esc({ must: '必做', suggest: '建议', generated: '生成' }[t.kind] || t.kind) + '</td><td class="n">' + U.esc(t.estHours) + '</td><td class="n">' + U.esc(t.due || '未提供') + '</td><td class="muted">' + U.esc(t.sourceNote || (t.ruleId ? '绑定规则' : '—')) + '</td></tr>'; }).join('') +
        '</table><div class="btn-row"><button class="btn btn-ink" id="tk-addsel">加入选中</button></div>';
      prev.querySelector('#tk-addsel').onclick = function () {
        var sel = []; prev.querySelectorAll('[data-geni]').forEach(function (c) { if (c.checked) sel.push(res.tasks[+c.getAttribute('data-geni')]); });
        S.mutate(function (st) { sel.forEach(function (t) { S.addTask(Object.assign({}, t)); }); });
        prev.innerHTML = ''; U.toast('已加入 ' + sel.length + ' 项任务', 'ok'); renderList();
      };
    };

    var filters = [['all', '全部'], ['todo', '待办'], ['done', '已完成'], ['deferred', '延期']];
    root.querySelector('#tk-filters').innerHTML = filters.map(function (f) { return '<button class="btn btn-sm' + (f[0] === 'all' ? ' btn-ink' : ' btn-ghost') + '" data-f="' + f[0] + '">' + f[1] + '</button>'; }).join('');
    root.querySelectorAll('[data-f]').forEach(function (b) {
      b.onclick = function () { filter = b.getAttribute('data-f'); root.querySelectorAll('[data-f]').forEach(function (x) { x.className = 'btn btn-sm ' + (x === b ? 'btn-ink' : 'btn-ghost'); }); renderList(); };
    });

    function renderList() {
      var all = S.state.tasks, done = all.filter(function (t) { return t.status === 'done'; }).length;
      root.querySelector('#tk-count').textContent = done + ' / ' + all.length + ' 完成';
      var list = all.filter(function (t) { return filter === 'all' || t.status === filter; });
      var el = root.querySelector('#tk-list');
      if (!list.length) { el.innerHTML = U.empty('该筛选下暂无任务。点上方"生成清单"。'); return; }
      el.innerHTML = list.map(function (t) {
        var r = t.ruleId ? S.getRule(t.ruleId) : null;
        return '<div class="task kind-' + U.esc(t.kind) + (t.status === 'done' ? ' done' : '') + '"><div style="flex:1"><div class="task-title">' + U.esc(t.title) + '</div>' +
          '<div class="task-meta"><span>' + U.esc({ must: '必做', suggest: '建议', generated: '生成' }[t.kind] || t.kind) + '</span><span>截止 ' + U.esc(t.due || '未提供') + '</span><span>预计 ' + U.esc(t.estHours) + 'h</span><span>状态 ' + U.esc({ todo: '待办', done: '完成', deferred: '延期' }[t.status] || t.status) + '</span>' +
          (r ? '<button class="btn btn-sm btn-ghost" data-source="' + U.esc(r.sourceId) + '" style="padding:0 6px">规则依据</button>' : '') +
          (t.sourceNote ? '<span class="muted">' + U.esc(t.sourceNote) + '</span>' : '') + '</div></div>' +
          '<div class="task-actions">' + (t.status !== 'done' ? '<button class="btn btn-sm" data-done="' + U.esc(t.id) + '">完成</button>' : '') +
          '<button class="btn btn-sm btn-ghost" data-defer="' + U.esc(t.id) + '">延期</button><button class="btn btn-sm btn-ghost" data-edit="' + U.esc(t.id) + '">调整</button><button class="btn btn-sm btn-ghost" data-del="' + U.esc(t.id) + '">删</button></div></div>';
      }).join('');
      U.bindSource(el);
      el.querySelectorAll('[data-done]').forEach(function (b) { b.onclick = function () { S.mutate(function (st) { var t = st.tasks.find(function (x) { return x.id === b.getAttribute('data-done'); }); t.status = 'done'; t.completedAt = S.todayStr(); }); U.toast('已完成', 'ok'); renderList(); }; });
      el.querySelectorAll('[data-del]').forEach(function (b) { b.onclick = function () { S.mutate(function (st) { S.remove(st.tasks, b.getAttribute('data-del')); }); renderList(); }; });
      el.querySelectorAll('[data-defer]').forEach(function (b) {
        b.onclick = function () {
          var id = b.getAttribute('data-defer');
          var m = U.modal({ title: '延期任务', body: '<div class="field"><label>新截止日期（YYYY-MM-DD，留空=未提供）</label><input id="df-date" placeholder="YYYY-MM-DD"></div>', actions: [{ label: '取消', cls: 'btn-ghost' }, { label: '延期', cls: 'btn-ink', onClick: function (ov) { var v = ov.querySelector('#df-date').value.trim(); if (v && !/^\d{4}-\d{2}-\d{2}$/.test(v)) { U.toast('日期格式非法', 'err'); return; } S.mutate(function (st) { var t = st.tasks.find(function (x) { return x.id === id; }); t.status = 'deferred'; t.due = v || null; }); renderList(); } }] });
        }
      });
      el.querySelectorAll('[data-edit]').forEach(function (b) {
        b.onclick = function () {
          var id = b.getAttribute('data-edit'), t = S.state.tasks.find(function (x) { return x.id === id; });
          var m = U.modal({ title: '调整任务', body: '<div class="field"><label>标题</label><input id="ed-title" value="' + U.esc(t.title) + '"></div><div class="field-row"><div class="field"><label>预计小时</label><input id="ed-est" type="number" value="' + t.estHours + '"></div><div class="field"><label>截止</label><input id="ed-due" value="' + U.esc(t.due || '') + '" placeholder="未提供"></div></div>', actions: [{ label: '取消', cls: 'btn-ghost' }, { label: '保存', cls: 'btn-ink', onClick: function (ov) { var due = ov.querySelector('#ed-due').value.trim(); if (due && !/^\d{4}-\d{2}-\d{2}$/.test(due)) { U.toast('日期格式非法', 'err'); return; } S.mutate(function (st) { var x = st.tasks.find(function (y) { return y.id === id; }); x.title = ov.querySelector('#ed-title').value.trim() || x.title; x.estHours = +ov.querySelector('#ed-est').value || x.estHours; x.due = due || null; if (x.status === 'deferred') x.status = 'todo'; }); renderList(); } }] });
        }
      });
    }
    renderList();
  }
};