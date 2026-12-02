/* 大学陪伴 · 任务闭环与阶段检查清单（P0）：静态模板+个性化；绑定规则/容量/死线；完成/延期/调整
   列表用 DOM textContent 渲染（用户可控字段不拼 HTML），保存统一走 S.commit。 */
window.UC = window.UC || {};
UC.views.tasks = {
  name: '任务闭环', group: '算得清', pri: 'P0', render: function (root) {
    var S = UC.store, E = UC.engine, U = UC.ui, el = U.el, p = S.state.profile;
    var filter = 'all';
    root.innerHTML = U.head('任务闭环与阶段检查清单', '建档生成本学期必做/建议做清单（静态权威模板 + 个性化微调）。路线图绑定本校规则、时间容量与目标死线，输出含预计耗时、来源与完成状态的任务，不输出空泛建议。') +
      '<div class="panel"><h2>生成本学期清单</h2><div class="btn-row"><button class="btn btn-ink" id="tk-gen">生成清单（容量闸门）</button><span class="muted">容量不足时拒绝生成，先调整时间预算。</span></div><div id="tk-genprev"></div></div>' +
      '<div class="panel"><h2>任务 <span class="count" id="tk-count"></span></h2><div class="btn-row" id="tk-filters"></div><div id="tk-list"></div></div>';

    root.querySelector('#tk-gen').onclick = function () {
      var res = E.generateTasks(), prev = root.querySelector('#tk-genprev');
      if (res.blocked) {
        prev.innerHTML = U.banner('error', '<b>已拒绝生成</b>：' + U.esc(res.reason)) +
          (res.adjustments && res.adjustments.length ? '<p class="muted">任选一个调整方案即可恢复生成（已预留新任务摊薄容量）：</p><div class="btn-row" id="tk-adj"></div>' : '');
        var adjHost = prev.querySelector('#tk-adj');
        if (adjHost) {
          res.adjustments.forEach(function (a) {
            var b = el('button', 'btn btn-sm' + (a.disabled ? ' btn-ghost' : ' btn-seal'), a.name + (a.disabled ? '（不可用）' : ''));
            b.disabled = !!a.disabled; b.title = a.desc;
            b.onclick = function () {
              S.commit(function () { E.applyAdjustment(a.id, res.budget); }, '已采用「' + a.name + '」');
              U.toast('请再点「生成清单」', 'ok');
            };
            adjHost.appendChild(b);
          });
        }
        return;
      }
      if (!res.tasks.length) { prev.innerHTML = U.banner('ok', '没有新任务可生成（清单已齐）。'); return; }
      prev.innerHTML = U.banner('ok', '可生成 ' + res.tasks.length + ' 项（已去重）。勾选后加入：') +
        '<table class="ledger-table"><tr><th></th><th>任务</th><th>类</th><th class="n">预计h</th><th>截止</th><th>来源</th></tr>' +
        res.tasks.map(function (t, i) { return '<tr><td><input type="checkbox" checked data-geni="' + i + '"></td><td>' + U.esc(t.title) + '</td><td>' + U.esc({ must: '必做', suggest: '建议', generated: '生成' }[t.kind] || t.kind) + '</td><td class="n">' + U.esc(t.estHours) + '</td><td class="n">' + U.esc(t.due || '未提供') + '</td><td class="muted">' + U.esc(t.sourceNote || (t.ruleId ? '绑定规则' : '—')) + '</td></tr>'; }).join('') +
        '</table><div class="btn-row"><button class="btn btn-ink" id="tk-addsel">加入选中</button></div>';
      prev.querySelector('#tk-addsel').onclick = function () {
        var sel = []; prev.querySelectorAll('[data-geni]').forEach(function (c) { if (c.checked) sel.push(res.tasks[+c.getAttribute('data-geni')]); });
        S.commit(function (st) { sel.forEach(function (t) { S.addTask(Object.assign({}, t)); }); }, '已加入 ' + sel.length + ' 项任务');
        prev.innerHTML = ''; renderList();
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
      var host = root.querySelector('#tk-list');
      host.innerHTML = '';
      if (!list.length) { host.innerHTML = U.empty('该筛选下暂无任务。点上方"生成清单"。'); return; }
      var KIND = { must: '必做', suggest: '建议', generated: '生成' }, ST = { todo: '待办', done: '完成', deferred: '延期' };
      list.forEach(function (t) {
        var r = t.ruleId ? S.getRule(t.ruleId) : null;
        var card = el('div', 'task kind-' + t.kind + (t.status === 'done' ? ' done' : ''));
        var main = el('div'); main.style.flex = '1';
        main.appendChild(el('div', 'task-title', t.title));
        var meta = el('div', 'task-meta');
        [KIND[t.kind] || t.kind, '截止 ' + (t.due || '未提供'), '预计 ' + t.estHours + 'h', '状态 ' + (ST[t.status] || t.status)].forEach(function (x) { meta.appendChild(el('span', null, x)); });
        if (r) {
          var rb = el('button', 'btn btn-sm btn-ghost', '规则依据'); rb.style.padding = '0 6px';
          rb.setAttribute('data-source', r.sourceId || ''); meta.appendChild(rb);
        }
        var overdue = t.status !== 'done' && t.due && S.parseDate(t.due) && S.parseDate(t.due) < new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());
        if (overdue) { var ovTag = el('span', 'tag', '已逾期'); ovTag.style.color = 'var(--seal)'; meta.appendChild(ovTag); }
        if (t.sourceNote) meta.appendChild(el('span', 'muted', t.sourceNote));
        main.appendChild(meta); card.appendChild(main);
        var actions = el('div', 'task-actions');
        function act(label, fn) { var b = el('button', 'btn btn-sm' + (label === '完成' ? '' : ' btn-ghost'), label); b.onclick = fn; actions.appendChild(b); }
        if (t.status !== 'done') act('完成', function () { S.commit(function (st) { var x = st.tasks.find(function (y) { return y.id === t.id; }); x.status = 'done'; x.completedAt = S.todayStr(); }, '已完成'); renderList(); });
        act('延期', function () {
          U.modal({ title: '延期任务', body: '<div class="field"><label>新截止日期（YYYY-MM-DD，留空=未提供）</label><input id="df-date" placeholder="YYYY-MM-DD"></div>', actions: [{ label: '取消', cls: 'btn-ghost' }, { label: '延期', cls: 'btn-ink', onClick: function (ov) { var v = ov.querySelector('#df-date').value.trim(); if (v && !S.parseDate(v)) { U.toast('日期非法或不存在（YYYY-MM-DD）', 'err'); return; } S.commit(function (st) { var x = st.tasks.find(function (y) { return y.id === t.id; }); x.status = 'deferred'; x.due = v || null; }, '已延期'); renderList(); } }] });
        });
        act('调整', function () {
          U.modal({ title: '调整任务', body: '<div class="field"><label>标题</label><input id="ed-title" value="' + U.esc(t.title) + '"></div><div class="field-row"><div class="field"><label>预计小时</label><input id="ed-est" type="number" min="0" value="' + U.esc(t.estHours) + '"></div><div class="field"><label>截止</label><input id="ed-due" value="' + U.esc(t.due || '') + '" placeholder="未提供"></div></div>', actions: [{ label: '取消', cls: 'btn-ghost' }, { label: '保存', cls: 'btn-ink', onClick: function (ov) { var due = ov.querySelector('#ed-due').value.trim(); if (due && !S.parseDate(due)) { U.toast('日期非法或不存在（YYYY-MM-DD）', 'err'); return; } S.commit(function (st) { var x = st.tasks.find(function (y) { return y.id === t.id; }); x.title = ov.querySelector('#ed-title').value.trim() || x.title; x.estHours = Math.max(0, +ov.querySelector('#ed-est').value || 0); x.due = due || null; if (x.status === 'deferred') x.status = 'todo'; }, '已调整'); renderList(); } }] });
        });
        act('删', function () { S.commit(function (st) { S.remove(st.tasks, t.id); }, '已删除'); renderList(); });
        card.appendChild(actions); host.appendChild(card);
      });
      U.bindSource(host);
    }
    renderList();
  }
};