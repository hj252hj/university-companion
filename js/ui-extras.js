/* 大学陪伴 · 专项视图：奖学金自查 / 决策表 / 租房风险 / 考试周 / 机会雷达 / 设置 */
window.UC = window.UC || {};
(function () {
  var S = UC.store, E = UC.engine, U = UC.ui, D = UC.data, P = UC.parse;

  /* ⑥ 奖学金申请自查（P1，单场景） */
  UC.views.scholarship = {
    name: '奖学金自查', group: '专项', pri: 'P1', render: function (root) {
      var p = S.state.profile;
      root.innerHTML = U.head('奖学金申请自查', '只做一个场景。粘贴本校奖学金通知 → 资格判断 → 材料清单 → 经办部门 → 截止时间 → 提交后留证 → 待确认问题，按档案筛掉不适用项。') +
        '<div class="panel"><h2>粘贴本校奖学金通知</h2><div class="field"><textarea id="sc-text" placeholder="粘贴本校奖学金评审通知关键段落"></textarea></div><div class="btn-row"><button class="btn btn-ink" id="sc-parse">生成自查</button><button class="btn btn-ghost btn-sm" id="sc-demo">用演示通知</button></div><div id="sc-out"></div></div>';
      root.querySelector('#sc-demo').onclick = function () { root.querySelector('#sc-text').value = D.demoScholarshipText(); };
      root.querySelector('#sc-parse').onclick = function () {
        var btn = this; if (btn.disabled) return;
        var text = root.querySelector('#sc-text').value.trim(); if (!text) { U.toast('请先粘贴通知', 'err'); return; }
        btn.disabled = true; btn.textContent = '解析中…';
        var restore = function () { btn.disabled = false; btn.textContent = '生成自查'; };
        var out = root.querySelector('#sc-out'); out.innerHTML = U.banner('info', '解析中…');
        var local = P.parseNotice(text, p);
        var build = function (rule, label) {
          restore();
          var elig = E.eligibility(rule, p);
          var gradMismatch = p && /研究生|硕士|博士/.test(rule.audience || '') && p.grade >= 1 && p.grade <= 4;
          var applicable = !rule.crossCollege && !gradMismatch;
          var leave = ['提交回执 / 系统截图', '邮件发送记录', '纸质材料签收', '公示名单截图'];
          /* 来源卡只在"生成自查任务"时落盘，避免孤儿来源 */
          var srcDraft = { kind: 'school', grade: 'U', title: rule.item + '（奖学金·用户粘贴）', org: '用户提供·未核验', url: null, date: null, excerpt: rule.excerpt, note: '用户提供·未核验；发布日期以原件为准' };
          out.innerHTML = U.banner('ok', '解析来源：' + U.esc(label)) +
            (applicable ? '' : U.banner('error', '<b>按档案筛除</b>：' + (gradMismatch ? '适用对象为研究生/硕士/博士，与本科档案不符，不适用。' : '适用对象「' + U.esc(rule.audience) + '」与你的学院「' + U.esc((p && p.college) || '未填') + '」不一致，本项可能不适用，请先确认。'))) +
            '<div class="rule-card st-' + U.esc(rule.status) + '"><div class="rule-head"><h3>' + U.esc(rule.item) + '</h3>' + U.seal(rule.status) + '</div>' +
            '<div class="rule-meta"><span>经办 <b>' + U.esc(rule.confirmWith) + '</b></span><span>截止 <b>' + U.esc(rule.deadline || '未提供') + '</b></span></div>' +
            '<h2 style="font-size:14px;margin:10px 0 4px">资格判断</h2><table class="ledger-table"><tr><th>条件</th><th>判断</th><th>说明</th></tr>' + elig.map(function (e) { return '<tr><td>' + U.esc(e.text) + '</td><td>' + U.esc(e.verdict) + '</td><td class="muted">' + U.esc(e.reason) + '</td></tr>'; }).join('') + '</table>' +
            '<h2 style="font-size:14px;margin:10px 0 4px">材料清单</h2><div>' + (rule.materials.length ? rule.materials.map(function (m) { return '<label class="checkline"><input type="checkbox"> ' + U.esc(m) + '</label>'; }).join('') : '<span class="muted">未识别到材料，请向经办确认。</span>') + '</div>' +
            '<h2 style="font-size:14px;margin:10px 0 4px">提交后留证</h2><div>' + leave.map(function (l) { return '<label class="checkline"><input type="checkbox"> ' + U.esc(l) + '</label>'; }).join('') + '</div>' +
            '<div class="excerpt">' + U.esc(rule.excerpt) + '</div>' +
            '<div class="questions"><b>待确认问题：</b><ol>' + rule.confirmQuestions.map(function (q) { return '<li>' + U.esc(q) + '</li>'; }).join('') + '</ol></div>' +
            '<div class="btn-row"><button class="btn btn-ink btn-sm" id="sc-task"' + (applicable ? '' : ' disabled') + '>生成自查任务</button></div></div>';
          out.querySelector('#sc-task').onclick = function () {
            var title = '奖学金申请自查：' + rule.item;
            if (S.state.tasks.some(function (t) { return t.title === title; })) { U.toast('同名任务已存在，未重复生成', 'err'); return; }
            /* 容量闸门 */
            var b = E.budget(), wr = Math.max(1, E.weeksRemaining(p) || 1), est = Math.max(1, rule.materials.length * 0.75);
            if (b && b.planned + est / wr > b.available + 1e-9) { U.toast('时间容量不足，请先在时间预算调整后再生成', 'err'); return; }
            S.commit(function (st) { var src = S.addSource(srcDraft); S.addTask({ title: title, kind: 'generated', estHours: est, due: rule.deadline, prereqs: [], ruleId: null, sourceNote: '奖学金通知（用户粘贴）', sourceId: src.id }); }, '已生成自查任务');
          };
        };
        if (UC.model.enabled()) UC.model.call('scholarship', text, UC.model.sanitize(p)).then(function (res) {
          var ctx = { text: text, dates: P.findDates(text).map(function (d) { return d.date; }), deadlineDates: local.rule.datesFound || [], allowExcerptNoDeadline: true };
          if (!res.fallback && !P.validateRuleJSON(res.data, ctx).length) {
            var m = Object.assign({}, local.rule);
            ['item', 'audience', 'conditions', 'materials', 'excerpt', 'confidence'].forEach(function (k) { if (res.data[k] !== undefined) m[k] = res.data[k]; });
            if (res.data.deadline !== undefined) { m.deadline = res.data.deadline; m.deadlineText = res.data.deadline || '未提供'; }
            /* 合并后按最终字段重算状态与确认问题：不许已确认+截止未提供，问题不引用不存在的日期 */
            if (m.status === 'confirmed' && (!(m.conditions || []).length || !m.deadline || m.audience === '未明确')) m.status = 'pending';
            if (m.status === 'pending' && m.deadline && (m.conditions || []).length && m.audience !== '未明确' && !local.rule.crossCollege && local.rule.status !== 'conflict') m.status = 'confirmed';
            m.confirmQuestions = P.buildQuestions(m.item, m.confirmWith, m.deadline, m.audience);
            m.crossCollege = local.rule.crossCollege;
            build(m, '模型 + 程序校验' + (res.truncated ? '（输入超6000字已截断）' : ''));
          } else build(local.rule, '本地解析');
        });
        else build(local.rule, '本地解析（未启用模型）');
      };
    }
  };

  /* ⑦ 决策表（P1） */
  var CRIT = [{ id: 'benefit', name: '收益', negative: false }, { id: 'time', name: '时间成本', negative: true }, { id: 'worst', name: '最坏后果', negative: true }, { id: 'reversible', name: '可逆性', negative: false }, { id: 'hardgoal', name: '影响硬性目标', negative: true }];
  UC.views.decision = {
    name: '决策表', group: '专项', pri: 'P1', render: function (root) {
      if (!S.state.decision) S.state.decision = { weights: { benefit: 30, time: 25, worst: 20, reversible: 15, hardgoal: 10 }, options: [{ name: '当班委', scores: { benefit: 4, time: 4, worst: 3, reversible: 4, hardgoal: 3 } }, { name: '不当班委', scores: { benefit: 2, time: 1, worst: 2, reversible: 5, hardgoal: 1 } }] };
      var dec = S.state.decision;
      root.innerHTML = U.head('决策表', '班委/社团/实习等决策做成小型决策表。你填收益、时间成本、最坏后果、可逆性、是否影响硬性目标，权重由你设定，程序加权评分并说明——不替你做决定。') +
        U.banner('info', '负向准则（时间成本/最坏后果/影响硬性目标）打分越高越不利，程序按 6−分 折算。权重自动归一。<b>程序不替你做决定</b>，只把账算清。') +
        '<div class="cols"><div class="panel"><h2>权重（你设定）</h2><div id="dc-w"></div></div><div class="panel"><h2>选项打分（1–5）</h2><div id="dc-o"></div><div class="field-row" style="margin-top:8px"><div class="field"><label>新选项</label><input id="dc-new"></div></div><div class="btn-row"><button class="btn btn-sm" id="dc-add">添加选项</button></div></div></div>' +
        '<div class="panel"><h2>加权评分</h2><div id="dc-r"></div></div>';
      function renderW() {
        root.querySelector('#dc-w').innerHTML = CRIT.map(function (c) { return '<div class="decision-weight"><span>' + U.esc(c.name) + (c.negative ? ' <span class="muted">(负向)</span>' : '') + '</span><input type="range" min="0" max="100" value="' + U.esc(dec.weights[c.id]) + '" data-w="' + U.esc(c.id) + '"><span class="n" data-wv="' + U.esc(c.id) + '">' + U.esc(dec.weights[c.id]) + '</span></div>'; }).join('');
        root.querySelectorAll('[data-w]').forEach(function (r) { r.oninput = function () { dec.weights[r.getAttribute('data-w')] = +r.value; root.querySelector('[data-wv="' + r.getAttribute('data-w') + '"]').textContent = r.value; S.save(); renderR(); }; });
      }
      function renderO() {
        root.querySelector('#dc-o').innerHTML = dec.options.map(function (o, oi) {
          return '<div style="margin-bottom:10px"><b>' + U.esc(o.name) + '</b> <button class="btn btn-sm btn-ghost" data-od="' + oi + '">删</button><div class="field-row">' + CRIT.map(function (c) { return '<div class="field"><label>' + c.name + '</label><select data-os="' + oi + '|' + c.id + '">' + [1, 2, 3, 4, 5].map(function (v) { return '<option value="' + v + '"' + ((o.scores[c.id] || 3) === v ? ' selected' : '') + '>' + v + '</option>'; }).join('') + '</select></div>'; }).join('') + '</div></div>';
        }).join('');
        root.querySelectorAll('[data-os]').forEach(function (s) { s.onchange = function () { var a = s.getAttribute('data-os').split('|'); dec.options[+a[0]].scores[a[1]] = +s.value; S.save(); renderR(); }; });
        root.querySelectorAll('[data-od]').forEach(function (b) { b.onclick = function () { dec.options.splice(+b.getAttribute('data-od'), 1); S.save(); renderO(); renderR(); }; });
      }
      function renderR() {
        var allZero = CRIT.every(function (c) { return (+dec.weights[c.id] || 0) === 0; });
        var res = E.decisionScore(CRIT, dec.weights, dec.options);
        root.querySelector('#dc-r').innerHTML = (allZero ? U.banner('warn', '<b>权重全为 0</b>，加权无意义，请至少给一项权重&gt;0。') : '') + (res.length && !allZero ? res.map(function (o, i) {
          return '<div class="panel" style="margin-bottom:10px"><div style="display:flex;align-items:center;gap:14px"><span class="decision-score">' + o.total.toFixed(2) + '</span><b>' + U.esc(o.name) + '</b>' + (i === 0 ? '<span class="seal seal-confirmed">加权最高</span>' : '') + '</div><div class="taglist">' + o.contrib.map(function (c) { return '<span class="tag">' + U.esc(c.name) + ' w' + (c.weight * 100).toFixed(0) + '% × ' + c.eff + ' = ' + c.part.toFixed(2) + '</span>'; }).join('') + '</div></div>';
        }).join('') + '<p class="muted">分数只是把你设定的权重与打分算清；最终决定权在你。可逆性高、最坏后果可控的选项通常更稳妥。</p>' : (allZero ? '' : U.empty('添加选项后评分。')));
      }
      renderW(); renderO(); renderR();
      root.querySelector('#dc-add').onclick = function () { var n = root.querySelector('#dc-new').value.trim(); if (!n) return; var sc = {}; CRIT.forEach(function (c) { sc[c.id] = 3; }); dec.options.push({ name: n, scores: sc }); S.save(); renderO(); renderR(); };
    }
  };

  /* ⑧ 租房协议风险（P1）：五类规则卡 + 10 案例 */
  UC.views.rental = {
    name: '租房协议', group: '专项', pri: 'P1', render: function (root) {
      var p = S.state.profile, grade = p ? p.grade : 0;
      var EVRANK = { '裁判文书': 0, '法院发布案例': 1, '媒体报道': 2 };
      root.innerHTML = U.head('大学生常签的协议 · 租房', '粘贴条款 → 输出"条款原文—风险点—需确认问题—可查法源—不构成法律意见"。只做五类规则卡：押金、维修、提前解约、转租、房屋权属/抵押提示。案例从库中只保留 10 个出处最可靠的，前端从本地数据渲染，禁止模型编造。') +
        (grade >= 3 ? U.banner('info', '按年级触发：大三/大四 → 实习与校外租房场景已推送。') : '') +
        '<div class="panel"><h2>粘贴租房条款</h2><div class="field"><textarea id="rt-text" placeholder="逐条粘贴租房合同条款"></textarea></div><div class="btn-row"><button class="btn btn-ink" id="rt-scan">逐条风险标注</button><button class="btn btn-ghost btn-sm" id="rt-sample">载入示例条款</button></div><div id="rt-out"></div></div>' +
        '<div class="panel"><h2>五类规则卡（法源自查）</h2><div id="rt-cards"></div></div>' +
        '<div class="panel"><h2>案例参考 <span class="count">10 条·按证据级排序</span></h2><p class="muted">来源分级：A 法律法规/考试机构公告 · B 学校正式通知 · C 政府/司法机关普法与报道 · D 经验材料（仅作"可能遇到的情况"）。本库案例均为 C 级（含裁判文书/法院发布/权威媒体），已剔除全部"待核材料"。</p><div id="rt-cases"></div></div>';
      root.querySelector('#rt-sample').onclick = function () { root.querySelector('#rt-text').value = '押金不予退还，乙方中途退租的剩余租金一律不退。维修费用由乙方承担。甲方有权提前收回房屋，如甲方出售房屋乙方应无条件搬离。乙方同意以租金分期方式向金融机构申请贷款按月归还。在屋内发生一切安全事故概不负责。'; };
      root.querySelector('#rt-scan').onclick = function () {
        var hits = E.rentalScan(root.querySelector('#rt-text').value), out = root.querySelector('#rt-out');
        if (!hits.length) { out.innerHTML = U.banner('warn', '未命中五类风险关键词。请确认粘贴的是合同条款原文。'); return; }
        var byCard = {}; hits.forEach(function (h) { (byCard[h.cardId] = byCard[h.cardId] || []).push(h); });
        var topics = Object.keys(byCard).map(function (id) { return D.rentalCards.find(function (c) { return c.id === id; }).name; });
        var top = D.rentalCases.filter(function (c) { return topics.indexOf(c.topic) >= 0; }).sort(function (a, b) { return EVRANK[a.evidence] - EVRANK[b.evidence]; }).slice(0, 5);
        out.innerHTML = U.banner('ok', '命中 ' + hits.length + ' 处，归入 ' + Object.keys(byCard).length + ' 类。本地标签预筛相关案例 Top ' + top.length + '：') +
          Object.keys(byCard).map(function (id) {
            var card = D.rentalCards.find(function (c) { return c.id === id; });
            return '<div class="rule-card st-conflict"><div class="rule-head"><h3>' + U.esc(card.name) + '类风险</h3><span class="seal seal-conflict">需确认</span></div>' +
              byCard[id].map(function (h) { return '<div class="excerpt">' + U.esc(h.sentence) + '</div>'; }).join('') +
              '<p><b>风险点：</b>' + U.esc(card.risk) + '</p><div class="questions"><b>需确认问题：</b><ol>' + card.questions.map(function (q) { return '<li>' + U.esc(q) + '</li>'; }).join('') + '</ol></div>' +
              '<p class="muted"><b>可查法源：</b>' + card.legal.map(function (l) { return U.esc(l.t) + (l.s ? ' <button class="btn btn-sm btn-ghost" data-source="' + l.s + '" style="padding:0 6px">查</button>' : ''); }).join('；') + '</p>' +
              '<p class="muted"><b>改法建议：</b>' + U.esc(card.suggestion) + '</p><p class="muted">提示：本卡为风险自查，<b>不构成法律意见</b>。</p></div>';
          }).join('') +
          (top.length ? '<h2 style="font-size:14px">相关案例（本地预筛 Top ' + top.length + '）</h2>' + top.map(caseHtml).join('') : '');
        U.bindSource(out);
      };
      root.querySelector('#rt-cards').innerHTML = D.rentalCards.map(function (c) {
        return '<details class="rule-card st-national" style="margin-bottom:8px"><summary><b>' + U.esc(c.name) + '</b> <span class="muted">' + U.esc(c.risk) + '</span></summary><div class="questions"><b>需确认：</b><ol>' + c.questions.map(function (q) { return '<li>' + U.esc(q) + '</li>'; }).join('') + '</ol></div><p class="muted">法源：' + c.legal.map(function (l) { return U.esc(l.t); }).join('；') + '</p><p class="muted">建议：' + U.esc(c.suggestion) + '</p><p class="muted">不构成法律意见。</p></details>';
      }).join('');
      function caseHtml(c) {
        return '<div class="case-card"><h3>' + U.esc(c.title) + '<span class="ev ev-' + c.evidence + '">' + c.evidence + '</span></h3>' +
          '<p style="margin:4px 0;font-size:13px">' + U.esc(c.what) + '</p><p class="muted" style="margin:2px 0">条款：' + U.esc(c.clause) + '</p><p class="muted" style="margin:2px 0">结果：' + U.esc(c.outcome) + '</p><p class="muted" style="margin:2px 0">改法：' + U.esc(c.fix) + '</p>' +
          '<div class="case-src"><span class="grade">[' + U.esc(c.grade) + '级]</span> ' + U.esc(c.org) + ' · ' + U.esc(c.date) + (c.caseNo && c.caseNo !== '原文未披露' ? ' · ' + U.esc(c.caseNo) : '') + '<br>适用法版本：' + U.esc(c.lawVersion) + ' · 最后核验：' + U.esc(c.lastVerified) + '<br>结论边界：' + U.esc(c.boundary) + '<br>' + (c.linkDead ? '<span class="muted">链接失效·未核实（原文曾发布于 ' + U.esc(c.org) + '）</span>' : U.linkHtml(c.url, '原始链接')) + '</div></div>';
      }
      root.querySelector('#rt-cases').innerHTML = D.rentalCases.slice().sort(function (a, b) { return EVRANK[a.evidence] - EVRANK[b.evidence]; }).map(caseHtml).join('');
      U.bindSource(root);
    }
  };

  /* ⑨ 考试周作战室（P1）+ .ics */
  UC.views.exam = {
    name: '考试周', group: '专项', pri: 'P1', render: function (root) {
      /* 与课表考试事件互通：默认从 events 取考试 */
      if (!S.state.examSubjects) S.state.examSubjects = S.state.events.filter(function (e) { return e.type === 'exam'; }).map(function (e) { return { name: e.title, date: e.date, mastery: 3 }; });
      if (!S.state.examSubjects.length) S.state.examSubjects = [{ name: '示例科目', date: S.todayStr(new Date(Date.now() + 7 * 86400000)), mastery: 3 }];
      var subs = S.state.examSubjects, daily = S.state.examDaily || 4, plan = null;
      root.innerHTML = U.head('考试周作战室', '输入考试科目、日期、掌握程度（1生疏–5熟练）、每日可用时间 → 本地算每日复习任务与优先级 → 一键导出 .ics 日历。') +
        '<div class="panel"><h2>科目与每日可用</h2><div class="field" style="max-width:200px"><label>每日可用小时</label><input id="ex-daily" type="number" step="0.5" value="' + daily + '"></div><div id="ex-subs"></div>' +
        '<div class="field-row" style="margin-top:8px"><div class="field"><label>科目</label><input id="ex-name"></div><div class="field"><label>考试日期</label><input id="ex-date" placeholder="YYYY-MM-DD"></div><div class="field"><label>掌握(1–5)</label><input id="ex-mastery" type="number" min="1" max="5" value="3"></div></div>' +
        '<div class="btn-row"><button class="btn btn-sm" id="ex-add">添加科目</button><button class="btn btn-ink" id="ex-plan">生成作战计划</button><button class="btn" id="ex-ics" disabled>导出 .ics</button></div></div>' +
        '<div class="panel"><h2>每日复习任务</h2><div id="ex-out">' + U.empty('填好科目后点"生成作战计划"。') + '</div></div>';
      function renderSubs() {
        var host = root.querySelector('#ex-subs'); host.innerHTML = '';
        if (!subs.length) { host.innerHTML = U.empty('暂无科目。'); return; }
        subs.forEach(function (s, i) {
          var row = U.el('div', 'decision-weight');
          var label = U.el('span'); label.appendChild(U.el('b', null, s.name)); label.appendChild(U.el('span', 'muted', ' ' + s.date));
          var range = U.el('input'); range.type = 'range'; range.min = 1; range.max = 5; range.value = s.mastery;
          var right = U.el('span', 'n'); right.appendChild(U.el('span', null, '掌握' + s.mastery + ' '));
          var del = U.el('button', 'btn btn-sm btn-ghost', '删');
          range.oninput = function () { subs[i].mastery = +range.value; right.firstChild.textContent = '掌握' + range.value + ' '; S.save(); plan = null; root.querySelector('#ex-ics').disabled = true; root.querySelector('#ex-out').innerHTML = U.banner('warn', '掌握度已修改，旧计划失效，请重新生成。'); };
          del.onclick = function () { subs.splice(i, 1); S.save(); renderSubs(); };
          row.appendChild(label); row.appendChild(range); row.appendChild(right); right.appendChild(del); host.appendChild(row);
        });
      }
      renderSubs();
      root.querySelector('#ex-add').onclick = function () { var n = root.querySelector('#ex-name').value.trim(), d = root.querySelector('#ex-date').value.trim(); if (!n || !S.parseDate(d)) { U.toast('需科目名与真实存在的日期（YYYY-MM-DD）', 'err'); return; } subs.push({ name: n, date: d, mastery: Math.max(1, Math.min(5, +root.querySelector('#ex-mastery').value || 3)) }); S.save(); renderSubs(); };
      root.querySelector('#ex-plan').onclick = function () {
        var dv = +root.querySelector('#ex-daily').value;
        if (!(dv >= 0.5 && dv <= 24)) { U.toast('每日可用小时须 0.5–24', 'err'); return; }
        daily = dv; S.state.examDaily = daily; S.save();
        plan = E.examPlan(subs, daily);
        var out = root.querySelector('#ex-out');
        out.innerHTML = '';
        if (plan.todayExam && plan.todayExam.length) out.innerHTML += U.banner('info', '<b>今天考试</b>：' + plan.todayExam.map(U.esc).join('、') + '（不排复习，沉着应考）。');
        if (plan.excluded && plan.excluded.length) out.innerHTML += U.banner('warn', '已排除：' + plan.excluded.map(U.esc).join('、') + '。');
        if (plan.warnings && plan.warnings.length) out.innerHTML += U.banner('warn', '<b>复习量不足</b>：' + plan.warnings.map(U.esc).join('；'));
        if (!plan.days.length) { out.innerHTML += U.banner('warn', '无可排任务（科目日期可能已过或均为今天）。'); return; }
        out.innerHTML += '<table class="ledger-table"><tr><th>日期</th><th>复习块（按优先级）</th><th class="n">合计h</th></tr>' + plan.days.map(function (d) { return '<tr><td class="n">' + U.esc(d.date) + '</td><td>' + d.blocks.map(function (b) { return '<span class="tag">' + U.esc(b.subject) + ' ' + U.esc(b.hours) + 'h</span>'; }).join(' ') + '</td><td class="n">' + d.blocks.reduce(function (s, b) { return s + b.hours; }, 0).toFixed(1) + '</td></tr>'; }).join('') + '</table>' +
          '<h2 style="font-size:14px;margin:12px 0 4px">科目分配</h2><table class="ledger-table"><tr><th>科目</th><th>考试</th><th class="n">需复习h</th><th class="n">已排h</th><th class="n">剩余天数</th></tr>' + plan.subjects.map(function (s) { return '<tr><td>' + U.esc(s.name) + '</td><td class="n">' + U.esc(s.date) + '</td><td class="n">' + s.need.toFixed(1) + '</td><td class="n">' + s.allocated.toFixed(1) + '</td><td class="n">' + U.esc(s.days) + '</td></tr>'; }).join('') + '</table>';
        root.querySelector('#ex-ics').disabled = false;
      };
      root.querySelector('#ex-ics').onclick = function () { if (!plan) return; var evs = UC.ics.fromExamPlan(plan, 19); UC.ics.download('university-companion-exam.ics', UC.ics.build(evs)); U.toast('已导出 ' + evs.length + ' 个复习块到 .ics', 'ok'); };
    }
  };

  /* ⑩ 机会雷达（P2） */
  UC.views.radar = {
    name: '机会雷达', group: '更多', pri: 'P2', render: function (root) {
      var p = S.state.profile, b = p ? E.budget() : null;
      var list = D.opportunities.map(function (o) { return { o: o, m: E.opportunityMatch(o, p, b) }; }).sort(function (a, c) { return c.m.score - a.m.score; });
      root.innerHTML = U.head('机会雷达', '手工精选 15 条机会，按档案与时间预算匹配。不宣称实时全网数据，禁止自动联网抓取。官方时间线只放核过官网的 5 项，带出处与"以官网为准"。') +
        U.banner('info', '匹配分由本地代码算（年级40 + 目标相关25 + 时间可容纳25 + 周期可排10）。更新时间为人工核验日期；未核验项时间线显示"以官网为准"。') +
        '<div id="rd-list">' + list.map(function (x) {
          var o = x.o, m = x.m;
          return '<div class="opp' + (m.score >= 65 ? ' match' : '') + '"><div class="opp-body"><h3>' + U.esc(o.name) + (o.verified ? ' <span class="seal seal-national" style="font-size:10px;transform:none">官网已核验</span>' : '') + '</h3>' +
            '<div class="rule-meta"><span>适合 <b>' + o.grades.map(function (g) { return '大' + '一二三四'[g - 1]; }).join('/') + '</b></span><span>准备 <b>' + U.esc(o.prepWeeks) + '周</b>（编者估计）</span><span>投入 <b>' + U.esc(o.hoursPerWeek) + 'h/周</b>（编者估计）</span><span>更新 <b>' + U.esc(o.updatedAt || '未核验') + '</b></span></div>' +
            '<p class="muted" style="margin:4px 0">条件：' + U.esc(o.conditions) + '</p>' +
            (o.timeline ? '<p class="muted" style="margin:4px 0">时间线：' + U.esc(o.timeline.label) + (o.timeline.start ? '（' + o.timeline.start + ' 至 ' + o.timeline.end + '）' : '') + (o.timeline.exam ? '，考试 ' + o.timeline.exam : '') + ' — ' + U.esc(o.timeline.note) + '</p>' : '<p class="muted" style="margin:4px 0">时间线：以官网为准（未核验当次安排）</p>') +
            '<div class="taglist">' + m.reasons.map(function (r) { return '<span class="tag">' + U.esc(r) + '</span>'; }).join('') + '</div>' +
            '<p class="muted" style="margin:4px 0">官方来源：' + U.esc(o.org) + ' · ' + U.linkHtml(o.url) + '</p></div>' +
            '<div class="opp-fit' + (m.score >= 65 ? '' : ' low') + '">' + m.score + '<br><span style="font-size:10px">匹配</span></div></div>';
        }).join('') + '</div>';
    }
  };

  /* 设置与数据 */
  UC.views.settings = {
    name: '设置与数据', group: '更多', pri: '', render: function (root) {
      var st = S.state, s = st.settings;
      root.innerHTML = U.head('设置与数据', '模型接入、隐私说明、数据导出/导入/清空、节次时间表、持久化自检。') +
        '<div class="panel"><h2>模型接入（阿里云百炼）</h2>' +
        U.banner('info', '<b>本地解析为主，模型为用户自带 key 的可选增强</b>。实际模型：<b>' + U.esc(s.model || 'qwen-plus') + '</b>（DashScope 兼容端点）。Key 只存你浏览器本地，<b>不硬编码进仓库</b>。调用仅发送你粘贴的文本 + 年级/专业/目标脱敏摘要，不传完整档案。强制本地缓存（参数不变不重复调）、20s 超时、单日上限按调用次数计（失败也计）、失败静态兜底。未启用时全部本地解析，演示不依赖联网。QMuse 托管与模型通道可用性以实测回报为准。') +
        '<label class="checkline"><input type="checkbox" id="set-use"' + (s.useModel ? ' checked' : '') + '> 启用模型辅助解析</label>' +
        '<div class="field-row"><div class="field"><label>API Key（百炼）</label><input id="set-key" type="password" value="' + U.esc(s.apiKey || '') + '" placeholder="sk-…（只存本地）"></div>' +
        '<div class="field"><label>模型名</label><input id="set-model" value="' + U.esc(s.model || 'qwen-plus') + '"></div>' +
        '<div class="field"><label>单日调用上限</label><input id="set-cap" type="number" value="' + (s.dailyCap || 30) + '"></div></div>' +
        '<div class="btn-row"><button class="btn btn-ink btn-sm" id="set-save">保存</button><button class="btn btn-ghost btn-sm" id="set-cache">清空模型缓存</button><span class="muted">今日已调用 ' + UC.model.usageToday() + ' / ' + (s.dailyCap || 30) + ' 次 · 模型为用户自带 key 的可选增强，调用费用由使用者自己的百炼额度承担；开发者演示使用百炼免费额度。</span></div></div>' +
        '<div class="panel"><h2>隐私与数据处理（如实说明）</h2><ul class="muted" style="margin:0;padding-left:20px"><li>档案、课表、任务、规则存浏览器 localStorage，关闭重开仍在。</li><li>启用模型时，仅你粘贴的文本与年级/专业/目标摘要会发送到百炼；其余档案字段不出本机。<b>不宣传"完全不上传"</b>。</li><li>未启用模型时，全部解析与计算在本地完成，无任何网络请求。</li><li>本应用不做法律/升学/心理诊断；心理援助请拨打 12356。</li></ul></div>' +
        '<div class="panel"><h2>数据管理</h2><div class="btn-row"><button class="btn" id="set-export">导出备份 JSON</button><button class="btn btn-ghost" id="set-persist">持久化自检</button><button class="btn btn-seal" id="set-clear">一键清空本地数据</button></div>' +
        '<div class="field" style="margin-top:10px"><label>导入备份（粘贴 JSON）</label><textarea id="set-import" style="min-height:80px"></textarea></div><div class="btn-row"><button class="btn btn-sm" id="set-importbtn">导入</button></div><div id="set-persistout"></div></div>' +
        '<div class="panel"><h2>节次时间表（可改）</h2><div class="field"><textarea id="set-pm" style="min-height:120px">' + U.esc(JSON.stringify(s.periodMap)) + '</textarea></div><div class="btn-row"><button class="btn btn-sm" id="set-pmsave">保存节次表</button><span class="muted">格式 [{p,s,e}]，影响课程时长与空窗计算。</span></div></div>' +
        '<div class="panel"><h2>关于</h2><p class="muted">大学陪伴 v1.0.0 · 作者：黄杰（安徽师范大学 电子信息工程）· 支付宝智能体涌现奖 · 生活好帮手赛道。口号：不只是回答问题，更陪你走完大学四年。</p><p class="muted">三条边界：不承诺知道所有学校规定，只承诺有校规后不乱猜并指出缺什么；不做法律/升学/心理诊断；首版不爬取不建大库，档案只存本地。V2.0 路线图见 README。</p></div>';
      root.querySelector('#set-save').onclick = function () {
        var cap = +root.querySelector('#set-cap').value;
        if (!Number.isInteger(cap) || cap < 1 || cap > 1000) { U.toast('单日上限须 1–1000 整数', 'err'); return; }
        S.commit(function (x) { x.settings.useModel = root.querySelector('#set-use').checked; x.settings.apiKey = root.querySelector('#set-key').value.trim(); x.settings.model = root.querySelector('#set-model').value.trim() || 'qwen-plus'; x.settings.dailyCap = cap; }, '设置已保存'); UC.views.settings.render(root);
      };
      root.querySelector('#set-cache').onclick = function () { UC.model.clearCache(); U.toast('模型缓存已清空', 'ok'); };
      root.querySelector('#set-export').onclick = function () { var blob = new Blob([S.exportJSON()], { type: 'application/json' }); var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'university-companion-backup.json'; a.click(); U.toast('已导出备份', 'ok'); };
      root.querySelector('#set-importbtn').onclick = function () { try { S.importJSON(root.querySelector('#set-import').value); U.toast('导入成功', 'ok'); UC.app.refresh(); } catch (e) { U.toast('导入失败：' + e.message, 'err'); } };
      root.querySelector('#set-clear').onclick = function () { U.confirmModal('一键清空', '将删除本机所有档案/课表/任务/规则/来源（含演示数据）与模型缓存/计次，不可恢复。确定？', function () { if (S.clearAll()) U.toast('本地数据已清空', 'ok'); UC.app.refresh(); UC.views.settings.render(root); }, '清空'); };
      root.querySelector('#set-persist').onclick = function () { var r = S.persistenceCheck(); root.querySelector('#set-persistout').innerHTML = r.ok ? U.banner('ok', '持久化自检通过：写入→读回一致' + (r.mainStored ? '，主数据已存 localStorage。' : '。') + ' 关闭重开数据仍在。') : U.banner('error', '持久化自检失败：' + U.esc(r.error) + '。QMuse 等环境若存不住，请切 ZIP 静态产物路线。'); };
      root.querySelector('#set-pmsave').onclick = function () {
        try {
          var arr = JSON.parse(root.querySelector('#set-pm').value);
          if (!Array.isArray(arr) || !arr.length) throw new Error('格式应为非空 [{p,s,e}]');
          var re = /^([01]\d|2[0-3]):[0-5]\d$/;
          arr.forEach(function (x, i) {
            if (!Number.isInteger(x.p) || x.p !== i + 1) throw new Error('节次须从1开始连续递增（第' + (i + 1) + '项 p=' + x.p + '）');
            if (!re.test(x.s) || !re.test(x.e)) throw new Error('第' + (i + 1) + '项时间须 HH:MM（00:00–23:59）');
            if (x.s === x.e) throw new Error('第' + (i + 1) + '项起止时间相同');
          });
          if (S.mutate(function (x) { x.settings.periodMap = arr; })) U.toast('节次表已保存', 'ok');
        } catch (e) { U.toast('节次表非法：' + e.message, 'err'); }
      };
    }
  };
})();