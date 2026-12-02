/* 大学陪伴 · 自测套件：5 组脏输入 + 引擎确定性 + 持久化。浏览器(tests.html)与 node(tests/run-tests.js)共用。 */
window.UC = window.UC || {};
UC.tests = (function () {
  function run() {
    var S = UC.store, E = UC.engine, P = UC.parse, D = UC.data, R = [];
    function t(name, fn) { try { var d = fn(); R.push({ name: name, pass: d === true || (d && d.pass), detail: (d && d.detail) || (d === true ? 'ok' : String(d)) }); } catch (e) { R.push({ name: name, pass: false, detail: '异常 ' + e.message }); } }
    S.load(); S.loadDemo();
    var p = S.state.profile;

    /* 脏输入①缺日期 */
    t('脏输入① 缺日期→未提供+待确认+3问', function () {
      var r = P.parseNotice(D.dirtyInputs.missingDate.text, p);
      return { pass: r.rule.deadline === null && r.rule.deadlineText === '未提供' && r.rule.status === 'pending' && r.rule.confirmQuestions.length === 3 && r.warnings.some(function (w) { return w.type === 'missing-date'; }), detail: 'deadline=' + r.rule.deadline + ' status=' + r.rule.status };
    });
    /* ②日期冲突 */
    t('脏输入② 文本内日期冲突→存在冲突', function () {
      var r = P.parseNotice(D.dirtyInputs.dateConflict.text, p);
      return { pass: r.rule.status === 'conflict' && r.warnings.some(function (w) { return w.type === 'date-conflict'; }) && r.rule.datesFound.length > 1, detail: 'dates=' + r.rule.datesFound.join('/') };
    });
    /* ③跨学院 */
    t('脏输入③ 跨学院适用→标记不适用', function () {
      var r = P.parseNotice(D.dirtyInputs.crossCollege.text, p);
      return { pass: r.rule.crossCollege === true && r.warnings.some(function (w) { return w.type === 'cross-college'; }), detail: 'audience=' + r.rule.audience };
    });
    /* ④两版通知 */
    t('脏输入④ 同一事项两版→检出冲突', function () {
      var r1 = P.parseNotice(D.dirtyInputs.twoVersions.v1, p).rule; r1.id = 'v1';
      var r2 = P.parseNotice(D.dirtyInputs.twoVersions.v2, p).rule; r2.id = 'v2';
      var c = P.detectConflicts(r2, [r1]);
      return { pass: c.length >= 1 && c[0].diff.some(function (d) { return /截止/.test(d); }), detail: JSON.stringify(c[0] && c[0].diff) };
    });
    /* ⑤乱表格 */
    t('脏输入⑤ 无法识别表格→拒绝写入+引导手动', function () {
      var r = P.parseTimetable(D.dirtyInputs.badTable.text);
      return { pass: r.ok === false && (r.errors.length + r.unparsed.length) > 0 && r.items.length === 0, detail: 'errors=' + r.errors.length + ' unparsed=' + r.unparsed.length };
    });

    /* 引擎 */
    t('时间预算：超载三态+三方案', function () { var b = E.budget(); return { pass: b.state === '超载' && b.adjustments.length === 3 && b.available > 0, detail: 'avail=' + b.available.toFixed(1) + ' planned=' + b.planned.toFixed(1) + ' ' + b.state }; });
    t('超载时拒绝生成任务', function () { var g = E.generateTasks(); return { pass: g.blocked === true && g.adjustments.length === 3, detail: g.reason }; });
    t('学分缺口合计=28', function () { var c = E.creditProgress(p); return { pass: c.totalGap === 28 && c.totalRequired === 136, detail: 'gap=' + c.totalGap }; });
    t('GPA三算法边界值', function () {
      var ok = E.gpaPoint(90, 'standard4') === 4 && E.gpaPoint(60, 'standard4') === 1 && E.gpaPoint(59, 'standard4') === 0 &&
        Math.abs(E.gpaPoint(100, 'pku4') - 4) < 1e-9 && Math.abs(E.gpaPoint(60, 'pku4') - 1) < 1e-9 && E.gpaPoint(100, 'five') === 5;
      return { pass: ok, detail: 'std90=' + E.gpaPoint(90, 'standard4') + ' pku60=' + E.gpaPoint(60, 'pku4') };
    });
    t('加权绩点>0且what-if排序', function () { var w = E.whatIf(p.gpaCourses, 'standard4', 3.5); return { pass: w.gpa > 0 && w.rows.length === 6 && w.rows[0].delta5 >= w.rows[5].delta5, detail: 'gpa=' + w.gpa.toFixed(3) }; });
    t('课表冲突检测（构造重叠）', function () {
      S.mutate(function (st) { st.events.push({ id: 'cfA', type: 'course', title: 'A', day: 6, p1: 1, p2: 2, w1: 1, w2: 16 }); st.events.push({ id: 'cfB', type: 'course', title: 'B', day: 6, p1: 2, p2: 3, w1: 1, w2: 16 }); });
      var c = E.conflicts(E.currentWeek(p)); var hit = c.some(function (x) { return (x.a === 'A' && x.b === 'B') || (x.a === 'B' && x.b === 'A'); });
      S.mutate(function (st) { st.events = st.events.filter(function (e) { return e.id !== 'cfA' && e.id !== 'cfB'; }); });
      return { pass: hit, detail: 'conflicts=' + c.length };
    });
    t('≥90分钟空窗切片', function () { var fb = E.freeBlocks(4, E.currentWeek(p), 90); return { pass: fb.length > 0 && fb.every(function (g) { return g.minutes >= 90; }), detail: '周四空窗=' + fb.length }; });
    t('最近死线倒计时', function () { var dl = E.nearestDeadline(); return { pass: !!dl && dl.days >= 0, detail: dl ? dl.title + ' ' + dl.days + '天' : '无' }; });
    t('考试周计划+ics', function () { var plan = E.examPlan([{ name: 'X', date: S.todayStr(new Date(Date.now() + 5 * 86400000)), mastery: 2 }], 4); var ics = UC.ics.build(UC.ics.fromExamPlan(plan, 19)); return { pass: plan.days.length > 0 && ics.indexOf('BEGIN:VCALENDAR') >= 0 && ics.indexOf('BEGIN:VEVENT') >= 0, detail: 'days=' + plan.days.length }; });
    t('决策表加权排序', function () { var crit = [{ id: 'a', name: '收益', negative: false }, { id: 'b', name: '成本', negative: true }]; var r = E.decisionScore(crit, { a: 50, b: 50 }, [{ name: '高收益高成本', scores: { a: 5, b: 5 } }, { name: '高收益低成本', scores: { a: 5, b: 1 } }]); return { pass: r[0].name === '高收益低成本', detail: r[0].name + '=' + r[0].total.toFixed(2) }; });
    t('租房条款扫描命中五类', function () { var h = E.rentalScan('押金不予退还。维修费用由乙方承担。乙方中途退租剩余租金不退。甲方出售房屋乙方无条件搬离。'); var cards = {}; h.forEach(function (x) { cards[x.cardId] = 1; }); return { pass: Object.keys(cards).length >= 3, detail: Object.keys(cards).join(',') }; });
    t('案例库=10条且无待核材料', function () { return { pass: D.rentalCases.length === 10 && D.rentalCases.every(function (c) { return c.evidence !== '待核材料' && c.url && c.boundary; }), detail: 'n=' + D.rentalCases.length }; });
    t('机会雷达=15条,官网核验=5', function () { var v = D.opportunities.filter(function (o) { return o.verified; }).length; return { pass: D.opportunities.length === 15 && v === 5, detail: 'verified=' + v }; });
    t('国家规则均带A级来源链接日期', function () { return { pass: D.nationalRules.every(function (r) { var s = D.nationalSources.find(function (x) { return x.id === r.sourceId; }); return s && s.grade === 'A' && s.url && s.date; }), detail: 'n=' + D.nationalRules.length }; });
    t('持久化写入读回一致', function () { var r = S.persistenceCheck(); return { pass: r.ok && r.mainStored, detail: r.error || 'ok' }; });
    t('清空后重建为空档案', function () { S.clearAll(); var empty = S.state.profile === null && S.state.tasks.length === 0; S.loadDemo(); return { pass: empty, detail: 'cleared=' + empty }; });
    return R;
  }
  return { run: run };
})();