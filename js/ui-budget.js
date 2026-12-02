/* 大学陪伴 · 时间预算与超载检测（P0 招牌）：可用=168−睡眠−课程−固定−生活；三态；超载拒绝生成计划+三方案
   滑块 oninput 实时重算明细/利用率/三态/调整方案；负数拒绝；sleepHours=0 按 0 算。 */
window.UC = window.UC || {};
UC.views.budget = {
  name: '时间预算', group: '规则与日程', pri: 'P0', render: function (root) {
    var S = UC.store, E = UC.engine, U = UC.ui, p = S.state.profile;
    if (!p) { root.innerHTML = U.head('时间预算与超载检测', '先建档，再录入课表、睡眠、固定事务与各目标预计投入。') + U.empty('尚未建档。请在顶部档案条<b>手动建档</b>或<b>一键载入体验档案</b>。'); return; }
    p.targets = p.targets || []; p.fixedTasks = p.fixedTasks || [];
    root.innerHTML = U.head('时间预算与超载检测', '全部由本地代码计算：总时间 − 课程 − 睡眠 − 固定事务 − 生活必需 = 可用时间。三态输出：充足 / 接近上限 / 超载。超载时拒绝直接生成计划，给三个调整方案。') +
      '<div id="bd-computed"></div>' +
      '<div class="cols"><div class="panel"><h2>各目标预计投入</h2><div id="targets"></div><div class="field-row" style="margin-top:8px"><div class="field"><label>新目标</label><input id="tg-name"></div><div class="field"><label>小时/周</label><input id="tg-hours" type="number" min="0" value="5"></div><div class="field"><label>优先级(1最高)</label><input id="tg-pri" type="number" min="1" value="3"></div></div><div class="btn-row"><button class="btn btn-sm" id="tg-add">添加目标</button></div></div>' +
      '<div class="panel"><h2>睡眠 / 生活 / 固定事务</h2><div class="field-row"><div class="field"><label>睡眠 h/天（可为0）</label><input id="bd-sleep" type="number" min="0" max="24" step="0.5" value="' + U.esc(p.sleepHours == null ? 7 : p.sleepHours) + '"></div><div class="field"><label>生活必需 h/周</label><input id="bd-life" type="number" min="0" max="168" value="' + U.esc(p.lifeHours == null ? 21 : p.lifeHours) + '"></div></div><div class="btn-row"><button class="btn btn-sm" id="bd-save">保存</button></div>' +
      '<h2 style="margin-top:14px">固定事务</h2><div id="fixed"></div><div class="field-row" style="margin-top:8px"><div class="field"><label>名称</label><input id="fx-name"></div><div class="field"><label>小时/周</label><input id="fx-hours" type="number" min="0" value="2"></div></div><div class="btn-row"><button class="btn btn-sm" id="fx-add">添加</button></div></div></div>';

    function updateComputed() {
      var b = E.budget(); if (!b) return;
      var over = b.state === '超载';
      var barCls = over ? 'over' : (b.state === '接近上限' ? 'near' : '');
      var sealCls = over ? 'seal-conflict' : (b.state === '接近上限' ? 'seal-pending' : 'seal-confirmed');
      var html = (over ? '<div class="alarm-band"><span class="seal seal-conflict seal-big stamp-in">超载</span><div class="alarm-text"><h2>时间预算超载</h2><p>计划 ' + b.planned.toFixed(1) + 'h/周 &gt; 可用 ' + b.available.toFixed(1) + 'h/周（利用率 ' + Math.round(Math.min(b.util, 999) * 100) + '%）。任务生成已暂停，请先选择下方一个调整方案。</p></div></div>' : '') +
        '<div class="panel"><h2>预算明细 <span class="count">第 ' + U.esc(b.week == null ? '—' : b.week) + ' 周</span></h2>' +
        '<table class="ledger-table"><tr><th>项目</th><th class="n">小时/周</th><th>说明</th></tr>' +
        row('总时间', 168, '7×24') + row('− 睡眠', b.sleep, (p.sleepHours == null ? 7 : p.sleepHours) + 'h/天 × 7') + row('− 课程', b.course, '当前周次课表时段合并后合计') + row('− 固定事务', b.fixed, (p.fixedTasks || []).map(function (f) { return U.esc(f.name); }).join('、') || '无') + row('− 生活必需', b.life, '吃饭/通勤等') +
        '<tr><td><b>= 可用时间</b></td><td class="n"><b>' + b.available.toFixed(1) + '</b></td><td>本地代码计算</td></tr>' +
        '<tr><td>目标计划合计</td><td class="n">' + b.planned.toFixed(1) + '</td><td>' + (p.targets || []).length + ' 个目标</td></tr>' +
        '<tr><td>剩余可分配</td><td class="n">' + b.remaining.toFixed(1) + '</td><td>可用 − 已计划</td></tr></table>' +
        '<div class="budget-bar ' + barCls + '"><i style="width:' + Math.min(100, b.util * 100) + '%"></i></div>' +
        '<div style="display:flex;align-items:center;gap:12px"><span class="seal ' + sealCls + (over ? ' stamp-in' : '') + '">' + U.esc(b.state) + '</span><span class="muted">利用率 ' + Math.round(Math.min(b.util, 999) * 100) + '%（≤80% 充足，80–100% 接近上限，&gt;100% 超载）</span></div></div>' +
        (over ? '<div class="panel"><h2>三个调整方案（选一即可恢复生成）</h2><div class="cols-3" id="adj">' + b.adjustments.map(function (a) {
          var inner = '<div class="panel" style="margin:0"><h2>' + U.esc(a.name) + '</h2><p class="muted">' + U.esc(a.desc) + '</p>';
          if (a.id === 'reduce') inner += '<table class="ledger-table">' + a.targets.map(function (t) { return '<tr><td>' + U.esc(t.name) + '</td><td class="n">' + U.esc(t.from) + '→' + U.esc(t.to) + 'h</td></tr>'; }).join('') + '</table>';
          if (a.id === 'defer') inner += '<div class="taglist">' + a.drop.map(function (d) { var tg = (p.targets || []).find(function (x) { return x.id === d; }); return '<span class="tag">暂缓·' + U.esc(tg ? tg.name : d) + '</span>'; }).join('') + '</div>';
          inner += '<div class="btn-row"><button class="btn btn-ink btn-sm" data-adj="' + U.esc(a.id) + '">采用此方案</button></div></div>';
          return inner;
        }).join('') + '</div></div>' : '');
      root.querySelector('#bd-computed').innerHTML = html;
      root.querySelectorAll('[data-adj]').forEach(function (btn) {
        btn.onclick = function () {
          var id = btn.getAttribute('data-adj'), a = E.budget().adjustments.find(function (x) { return x.id === id; });
          if (!a) return;
          S.mutate(function (st) {
            if (id === 'reduce') a.targets.forEach(function (t) { var tg = st.profile.targets.find(function (x) { return x.id === t.id; }); if (tg) tg.hoursPerWeek = t.to; });
            if (id === 'defer') st.profile.targets = st.profile.targets.filter(function (t) { return a.drop.indexOf(t.id) < 0; });
            if (id === 'extend') { var sc = b.planned > 0 ? b.available / b.planned : 0; st.profile.targets.forEach(function (t) { t.hoursPerWeek = Math.round(E.nonNeg(t.hoursPerWeek) * sc * 10) / 10; }); st.profile.extendWeeks = a.extraWeeks; }
          });
          U.toast('已采用「' + a.name + '」，预算重算', 'ok'); UC.views.budget.render(root);
        };
      });
    }
    function row(n, v, d) { return '<tr><td>' + n + '</td><td class="n">' + (typeof v === 'number' ? v.toFixed(1) : v) + '</td><td class="muted">' + d + '</td></tr>'; }

    var tg = root.querySelector('#targets');
    tg.innerHTML = (p.targets || []).map(function (t) {
      return '<div class="decision-weight"><span>' + U.esc(t.name) + ' <span class="muted">P' + U.esc(t.priority || 3) + '</span></span><input type="range" min="0" max="50" step="0.5" value="' + U.esc(t.hoursPerWeek) + '" data-tg="' + U.esc(t.id) + '"><span class="n" data-tgv="' + U.esc(t.id) + '">' + U.esc(t.hoursPerWeek) + 'h</span></div>';
    }).join('') || U.empty('暂无目标。');
    tg.querySelectorAll('[data-tg]').forEach(function (r) {
      r.oninput = function () {
        var id = r.getAttribute('data-tg'), v = Math.max(0, +r.value || 0);
        root.querySelector('[data-tgv="' + id + '"]').textContent = v + 'h';
        S.mutate(function (st) { var t = st.profile.targets.find(function (x) { return x.id === id; }); if (t) t.hoursPerWeek = v; });
        updateComputed(); /* 滑块实时重算，不整页重渲染 */
      };
    });
    root.querySelector('#tg-add').onclick = function () {
      var n = root.querySelector('#tg-name').value.trim(); if (!n) { U.toast('缺目标名', 'err'); return; }
      var h = +root.querySelector('#tg-hours').value; if (!(h >= 0 && h <= 168)) { U.toast('小时须 0–168', 'err'); return; }
      S.mutate(function (st) { st.profile.targets.push({ id: S.uid('tg'), name: n, hoursPerWeek: h, priority: Math.max(1, +root.querySelector('#tg-pri').value || 3) }); });
      UC.views.budget.render(root);
    };
    root.querySelector('#bd-save').onclick = function () {
      var sl = +root.querySelector('#bd-sleep').value, lf = +root.querySelector('#bd-life').value;
      if (!(sl >= 0 && sl <= 24) || !(lf >= 0 && lf <= 168)) { U.toast('睡眠须0–24、生活须0–168', 'err'); return; }
      S.mutate(function (st) { st.profile.sleepHours = sl; st.profile.lifeHours = lf; });
      U.toast('已保存', 'ok'); updateComputed();
    };
    var fx = root.querySelector('#fixed');
    fx.innerHTML = (p.fixedTasks || []).map(function (f, i) { return '<div class="checkline"><span>' + U.esc(f.name) + ' · ' + U.esc(f.hoursPerWeek) + 'h/周</span><button class="btn btn-sm btn-ghost" data-fx="' + i + '">移除</button></div>'; }).join('') || '<p class="muted">无固定事务。</p>';
    fx.querySelectorAll('[data-fx]').forEach(function (btn) { btn.onclick = function () { S.mutate(function (st) { st.profile.fixedTasks.splice(+btn.getAttribute('data-fx'), 1); }); UC.views.budget.render(root); }; });
    root.querySelector('#fx-add').onclick = function () {
      var n = root.querySelector('#fx-name').value.trim(); if (!n) return;
      var h = +root.querySelector('#fx-hours').value; if (!(h >= 0 && h <= 168)) { U.toast('小时须 0–168', 'err'); return; }
      S.mutate(function (st) { st.profile.fixedTasks.push({ name: n, hoursPerWeek: h }); }); UC.views.budget.render(root);
    };
    updateComputed();
  }
};