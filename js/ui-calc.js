/* 大学陪伴 · 可解释计算器（P0）：学分进度红黄灯 + GPA/综测 what-if（三套公开算法）+ 公式与依据可见 */
window.UC = window.UC || {};
UC.views.calc = {
  name: '计算器', group: '算得清', pri: 'P0', render: function (root) {
    var S = UC.store, E = UC.engine, U = UC.ui, D = UC.data, P = UC.parse, p = S.state.profile;
    if (!p) { root.innerHTML = U.head('可解释计算器', '先建档。') + U.empty('尚未建档。请载入体验档案或手动建档。'); return; }
    p.gpaCourses = p.gpaCourses || []; p.creditsRequired = p.creditsRequired || {}; p.creditsEarned = p.creditsEarned || {};
    var scale = p.gpaScale || 'standard4';
    root.innerHTML = U.head('可解释计算器', '全部计算本地代码完成。页面显示公式、输入项与依据。') +
      '<div class="panel"><h2>① 学分进度</h2><p class="muted">录入培养方案各类学分要求与已修，缺口红黄灯预警。红=必修/核心缺口或≥6分；黄=选修缺口；绿=已满足。</p><div id="cr-table"></div>' +
      '<div class="field-row" style="margin-top:8px"><div class="field"><label>新类别</label><input id="cr-cat"></div><div class="field"><label>要求学分</label><input id="cr-req" type="number" value="2"></div><div class="field"><label>已修学分</label><input id="cr-earn" type="number" value="0"></div></div><div class="btn-row"><button class="btn btn-sm" id="cr-add">添加类别</button>' + creditBasisBtn() + '</div></div>' +
      '<div class="panel"><h2>② GPA / 综测 what-if 沙盘</h2>' +
      '<div class="field-row"><div class="field"><label>绩点算法</label><select id="gp-scale">' + Object.keys(D.gpaScales).map(function (k) { return '<option value="' + k + '"' + (scale === k ? ' selected' : '') + '>' + D.gpaScales[k].name + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label>奖学金线</label><input id="gp-sch" type="number" step="0.01" value="' + U.esc(p.scholarshipLine || 3.5) + '"></div>' +
      '<div class="field"><label>保研线</label><input id="gp-by" type="number" step="0.01" value="' + U.esc(p.baoyanLine || 3.7) + '"></div></div>' +
      '<div class="formula" id="gp-formula"></div>' +
      '<div style="display:flex;align-items:center;gap:18px;flex-wrap:wrap"><div><div class="muted">加权绩点</div><div class="big-result" id="gp-result">—</div></div><div id="gp-lines" class="muted"></div>' +
      '<button class="btn btn-sm btn-ghost" id="gp-basis">依据文件</button></div>' +
      '<h2 style="margin-top:14px">课程与预估分（拖动滑块实时算）</h2><div id="gp-courses"></div>' +
      '<div class="field-row" style="margin-top:8px"><div class="field"><label>课程名</label><input id="gc-name"></div><div class="field"><label>学分</label><input id="gc-credit" type="number" step="0.5" value="3"></div><div class="field"><label>预估分</label><input id="gc-score" type="number" value="80"></div></div><div class="btn-row"><button class="btn btn-sm" id="gc-add">添加课程</button></div>' +
      '<h2 style="margin-top:14px">提分性价比排序（+5 分对总绩点的拉动）</h2><div id="gp-rank"></div></div>' +
      '<div class="panel"><h2>③ 综测（只在粘贴本校细则后按其规则算）</h2><div id="zh-area"></div></div>';

    /* 学分表 */
    function renderCredits() {
      var cp = E.creditProgress(p);
      root.querySelector('#cr-table').innerHTML = '<table class="ledger-table"><tr><th>类别</th><th class="n">要求</th><th class="n">已修</th><th class="n">缺口</th><th>灯</th><th></th></tr>' +
        cp.rows.map(function (r) { return '<tr><td>' + U.esc(r.cat) + '</td><td class="n"><input type="number" style="width:64px" data-crreq="' + U.esc(r.cat) + '" value="' + r.required + '"></td><td class="n"><input type="number" style="width:64px" data-crearn="' + U.esc(r.cat) + '" value="' + r.earned + '"></td><td class="n">' + r.gap + '</td><td><span class="light light-' + r.light + '"></span>' + { red: '红', yellow: '黄', green: '绿' }[r.light] + '</td><td><button class="btn btn-sm btn-ghost" data-crdel="' + U.esc(r.cat) + '">删</button></td></tr>'; }).join('') +
        '<tr><td><b>合计</b></td><td class="n"><b>' + cp.totalRequired + '</b></td><td class="n"><b>' + cp.totalEarned + '</b></td><td class="n"><b>' + cp.totalGap + '</b></td><td colspan="2"></td></tr></table>';
      root.querySelectorAll('[data-crreq]').forEach(function (i) {
        i.onchange = function () {
          var key = i.getAttribute('data-crreq'), old = p.creditsRequired[key];
          if (!(+i.value >= 0)) { i.value = old; U.toast('要求学分不能为负数，已恢复原值', 'err'); return; }
          S.mutate(function () { p.creditsRequired[key] = +i.value; }); renderCredits();
        };
      });
      root.querySelectorAll('[data-crearn]').forEach(function (i) {
        i.onchange = function () {
          var key = i.getAttribute('data-crearn'), old = p.creditsEarned[key];
          if (!(+i.value >= 0)) { i.value = old; U.toast('已修学分不能为负数，已恢复原值', 'err'); return; }
          S.mutate(function () { p.creditsEarned[key] = +i.value; }); renderCredits();
        };
      });
      root.querySelectorAll('[data-crdel]').forEach(function (b) { b.onclick = function () { var c = b.getAttribute('data-crdel'); S.mutate(function () { delete p.creditsRequired[c]; delete p.creditsEarned[c]; }); renderCredits(); }; });
    }
    /* 学分依据：指向用户自己的培养方案来源；无来源时禁用并说明 */
    function creditBasisBtn() {
      var hasDemo = !!S.getSource('src-demo-plan');
      if (hasDemo) return U.sourceBtn('src-demo-plan');
      var userPlan = S.state.sources.find(function (s) { return s.kind === 'school'; });
      if (userPlan) return U.sourceBtn(userPlan.id);
      return '<button class="btn btn-sm btn-ghost" disabled title="尚未粘贴本校培养方案，请先去校规识别器粘贴">依据文件（未提供）</button>';
    }
    renderCredits();
    root.querySelector('#cr-add').onclick = function () {
      var c = root.querySelector('#cr-cat').value.trim(); if (!c) return;
      var req = +root.querySelector('#cr-req').value, earn = +root.querySelector('#cr-earn').value;
      if (!(req >= 0) || !(earn >= 0)) { U.toast('学分不能为负数，未添加', 'err'); return; }
      S.mutate(function () { p.creditsRequired[c] = req; p.creditsEarned[c] = earn; }); renderCredits();
    };

    /* GPA */
    function renderCourses() {
      root.querySelector('#gp-courses').innerHTML = p.gpaCourses.map(function (c, i) {
        return '<div class="gpa-course"><span>' + U.esc(c.name) + ' <span class="muted">' + U.esc(c.credit) + '学分</span></span><span class="val" data-gpv="' + i + '">' + U.esc(c.score) + '</span><input type="range" min="0" max="100" value="' + U.esc(c.score) + '" data-gps="' + i + '"><button class="btn btn-sm btn-ghost" data-gcd="' + i + '">删</button></div>';
      }).join('') || U.empty('暂无课程。');
      root.querySelectorAll('[data-gps]').forEach(function (r) {
        r.oninput = function () { var i = +r.getAttribute('data-gps'); p.gpaCourses[i].score = +r.value; root.querySelector('[data-gpv="' + i + '"]').textContent = r.value; S.save(); updateGpa(); };
      });
      root.querySelectorAll('[data-gcd]').forEach(function (b) { b.onclick = function () { S.mutate(function () { p.gpaCourses.splice(+b.getAttribute('data-gcd'), 1); }); renderCourses(); updateGpa(); }; });
    }
    function updateGpa() {
      scale = root.querySelector('#gp-scale').value;
      var sch = +root.querySelector('#gp-sch').value, by = +root.querySelector('#gp-by').value;
      var wi = E.whatIf(p.gpaCourses, scale, sch);
      root.querySelector('#gp-formula').textContent = D.gpaScales[scale].formula + '　|　加权绩点 = Σ(绩点×学分)/Σ学分　|　' + D.gpaScales[scale].note;
      root.querySelector('#gp-result').textContent = wi.gpa.toFixed(3);
      root.querySelector('#gp-lines').innerHTML = '距奖学金线 ' + sch + '：差 <b>' + Math.max(0, sch - wi.gpa).toFixed(3) + '</b><br>距保研线 ' + by + '：差 <b>' + Math.max(0, by - wi.gpa).toFixed(3) + '</b>';
      root.querySelector('#gp-rank').innerHTML = wi.rows.length ? '<table class="ledger-table"><tr><th>课程</th><th class="n">学分</th><th class="n">当前绩点</th><th class="n">+5分拉动</th><th class="n">独力达奖学金线需</th></tr>' +
        wi.rows.map(function (r) { return '<tr><td>' + U.esc(r.name) + '</td><td class="n">' + U.esc(r.credit) + '</td><td class="n">' + r.point.toFixed(2) + '</td><td class="n">+' + r.delta5.toFixed(4) + '（至' + U.esc(r.reach) + '分）</td><td class="n">' + (r.credit <= 0 ? '—（0学分）' : (r.aloneTarget == null ? (wi.gap > 0 ? '不可达(&gt;100)' : '已达标') : U.esc(r.aloneTarget) + '分')) + '</td></tr>'; }).join('') + '</table>' : U.empty('添加课程后计算。');
    }
    renderCourses(); updateGpa();
    root.querySelector('#gp-scale').onchange = function () { S.mutate(function () { p.gpaScale = scale = root.querySelector('#gp-scale').value; }); updateGpa(); };
    root.querySelector('#gp-sch').onchange = function () {
      var input = root.querySelector('#gp-sch'), old = p.scholarshipLine;
      if (!S.inRange('scholarshipLine', +input.value)) { input.value = old; U.toast('奖学金线须 0–5，已恢复原值', 'err'); return; }
      S.mutate(function () { p.scholarshipLine = +input.value; }); updateGpa();
    };
    root.querySelector('#gp-by').onchange = function () {
      var input = root.querySelector('#gp-by'), old = p.baoyanLine;
      if (!S.inRange('baoyanLine', +input.value)) { input.value = old; U.toast('保研线须 0–5，已恢复原值', 'err'); return; }
      S.mutate(function () { p.baoyanLine = +input.value; }); updateGpa();
    };
    root.querySelector('#gc-add').onclick = function () {
      var n = root.querySelector('#gc-name').value.trim(); if (!n) { U.toast('缺课程名', 'err'); return; }
      var cr = +root.querySelector('#gc-credit').value, sc = +root.querySelector('#gc-score').value;
      if (!(cr >= 0 && cr <= 30)) { U.toast('学分须 0–30', 'err'); return; }
      if (!(sc >= 0 && sc <= 100)) { U.toast('分数须 0–100', 'err'); return; }
      S.mutate(function () { p.gpaCourses.push({ name: n, credit: cr, score: sc }); }); renderCourses(); updateGpa();
    };
    root.querySelector('#gp-basis').onclick = function () {
      var userSources = S.state.sources.filter(function (s) { return s.kind === 'school'; });
      U.modal({
        title: '绩点算法依据', body: '<p>内置三套<b>公开常见算法</b>，非任何学校官方固定公式：</p>' + Object.keys(D.gpaScales).map(function (k) { return '<div class="formula">' + D.gpaScales[k].name + '：' + D.gpaScales[k].formula + '<br><span class="muted">' + D.gpaScales[k].note + '</span></div>'; }).join('') +
          '<p><b>你的培养方案/本校依据</b>（学分要求与算法口径以这些用户提供的文件为准）：</p>' +
          (userSources.length ? userSources.map(function (s) { return '<div class="checkline">' + U.esc(s.title) + ' ' + U.sourceBtn(s.id) + '</div>'; }).join('') : '<p class="muted">尚未粘贴本校培养方案。去「校规识别器」粘贴后此处回链。</p>') +
          '<p class="muted">综测不内置任何学校固定公式，只在粘贴本校细则后按其权重计算。所有数字由本地代码算出。</p>'
      });
      U.bindSource(document.getElementById('modal-root'));
    };

    /* 综测 */
    var zh = root.querySelector('#zh-area');
    function renderZh() {
      var c = p.comprehensive || {};
      if (!c.pasted || !c.weights) {
        zh.innerHTML = U.banner('warn', '未粘贴本校综测细则。<b>不内置任何学校固定公式</b>；粘贴后按你学校的权重计算。') +
          '<div class="field"><textarea id="zh-text" placeholder="粘贴本校综测细则，例如：\n智育占70%，德育占15%，体育占10%，能力占5%"></textarea></div><div class="btn-row"><button class="btn btn-ink" id="zh-parse">抽取权重</button></div><div id="zh-prev"></div>';
        zh.querySelector('#zh-parse').onclick = function () {
          var res = P.parseComprehensive(zh.querySelector('#zh-text').value);
          if (!res.ok) { zh.querySelector('#zh-prev').innerHTML = U.banner('error', '未能抽取≥2项权重百分比。请确认细则含"XX占NN%"表述，或手动录入。'); return; }
          zh.querySelector('#zh-prev').innerHTML = U.banner('ok', '抽取到权重（请核对）：') + '<div class="taglist">' + Object.keys(res.weights).map(function (k) { return '<span class="tag">' + U.esc(k) + ' ' + res.weights[k] + '%</span>'; }).join('') + '</div><div class="btn-row"><button class="btn btn-ink" id="zh-ok">确认按此细则计算</button></div>';
          zh.querySelector('#zh-ok').onclick = function () { S.mutate(function () { p.comprehensive = { pasted: true, weights: res.weights, scores: {}, sourceText: zh.querySelector('#zh-text').value.slice(0, 1000) }; }); renderZh(); };
        };
      } else {
        var comp = E.comprehensive(p);
        zh.innerHTML = (comp.weightOff ? U.banner('warn', '<b>权重合计 ' + comp.weightSum + '% ≠ 100%</b>，已按归一化（wt/合计）计算，请核对细则原文。') : U.banner('ok', '已按你粘贴的本校细则计算（权重合计 ' + comp.weightSum + '%）。')) +
          '<table class="ledger-table"><tr><th>项目</th><th class="n">权重%</th><th class="n">得分</th><th class="n">加权贡献</th></tr>' +
          comp.parts.map(function (pt) { return '<tr><td>' + U.esc(pt.name) + '</td><td class="n">' + pt.weight + '</td><td class="n"><input type="number" style="width:70px" data-zhs="' + U.esc(pt.name) + '" value="' + ((p.comprehensive.scores || {})[pt.name] || 0) + '"></td><td class="n">' + pt.contrib.toFixed(2) + '</td></tr>'; }).join('') +
          '<tr><td><b>综测总分</b></td><td colspan="2"></td><td class="n"><b>' + comp.total.toFixed(2) + '</b></td></tr></table>' +
          '<div class="btn-row"><button class="btn btn-sm btn-ghost" id="zh-reset">重新粘贴细则</button></div>';
        zh.querySelectorAll('[data-zhs]').forEach(function (i) {
          i.onchange = function () {
            var key = i.getAttribute('data-zhs'), old = (p.comprehensive.scores || {})[key] || 0;
            if (!S.inRange('comprehensive', +i.value)) { i.value = old; U.toast('综测得分须 0–200，已恢复原值', 'err'); return; }
            S.mutate(function () { p.comprehensive.scores[key] = +i.value; }); renderZh();
          };
        });
        zh.querySelector('#zh-reset').onclick = function () { S.mutate(function () { p.comprehensive = { pasted: false, weights: null, scores: null }; }); renderZh(); };
      }
    }
    renderZh();
    U.bindSource(root);
  }
};