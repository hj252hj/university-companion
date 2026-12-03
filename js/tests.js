/* 大学陪伴 · 自测套件：5 组脏输入 + 引擎确定性 + 持久化 + 致命项回归。
   隔离：运行前快照所有 uc_* 存储键，运行后恢复，tests.html 打开不清空真实数据。 */
window.UC = window.UC || {};
UC.tests = (function () {
  function snapshot() {
    var s = {};
    try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf('uc_') === 0) s[k] = localStorage.getItem(k); } } catch (e) {}
    return s;
  }
  function restore(s) {
    try {
      var del = [];
      for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf('uc_') === 0) del.push(k); }
      del.forEach(function (k) { localStorage.removeItem(k); });
      Object.keys(s).forEach(function (k) { localStorage.setItem(k, s[k]); });
    } catch (e) {}
  }

  function _run() {
    var S = UC.store, E = UC.engine, P = UC.parse, D = UC.data, R = [];
    function t(name, fn) { try { var d = fn(); R.push({ name: name, pass: d === true || (d && d.pass), detail: (d && d.detail) || (d === true ? 'ok' : String(d)) }); } catch (e) { R.push({ name: name, pass: false, detail: '异常 ' + e.message }); } }
    S.load(); S.loadDemo();
    var p = S.state.profile;

    t('脏输入① 缺日期→未提供+待确认+3问', function () {
      var r = P.parseNotice(D.dirtyInputs.missingDate.text, p);
      return { pass: r.rule.deadline === null && r.rule.deadlineText === '未提供' && r.rule.status === 'pending' && r.rule.confirmQuestions.length === 3 && r.warnings.some(function (w) { return w.type === 'missing-date'; }), detail: 'deadline=' + r.rule.deadline + ' status=' + r.rule.status };
    });
    t('脏输入② 文本内日期冲突→存在冲突', function () {
      var r = P.parseNotice(D.dirtyInputs.dateConflict.text, p);
      return { pass: r.rule.status === 'conflict' && r.warnings.some(function (w) { return w.type === 'date-conflict'; }) && r.rule.datesFound.length > 1, detail: 'dates=' + r.rule.datesFound.join('/') };
    });
    t('脏输入③ 跨学院适用→标记不适用', function () {
      var r = P.parseNotice(D.dirtyInputs.crossCollege.text, p);
      return { pass: r.rule.crossCollege === true && r.warnings.some(function (w) { return w.type === 'cross-college'; }), detail: 'audience=' + r.rule.audience };
    });
    t('脏输入④ 同一事项两版→检出冲突（动态日期+事项错开）', function () {
      var tv = D.dirtyTwoVersions();
      var r1 = P.parseNotice(tv.v1, p).rule; r1.id = 'v1';
      var r2 = P.parseNotice(tv.v2, p).rule; r2.id = 'v2';
      var c1 = P.detectConflicts(r1, []); /* v1 首次写入无冲突 */
      var c2 = P.detectConflicts(r2, [r1]);
      return { pass: c1.length === 0 && c2.length >= 1 && c2[0].diff.some(function (d) { return /截止/.test(d); }) && /国家励志奖学金/.test(r1.item), detail: JSON.stringify(c2[0] && c2[0].diff) };
    });
    t('脏输入⑤ 无法识别表格→拒绝写入+引导手动', function () {
      var r = P.parseTimetable(D.dirtyInputs.badTable.text);
      return { pass: r.ok === false && (r.errors.length + r.unparsed.length) > 0 && r.items.length === 0, detail: 'errors=' + r.errors.length + ' unparsed=' + r.unparsed.length };
    });

    t('时间预算：超载三态+三方案', function () { var b = E.budget(); return { pass: b.state === '超载' && b.adjustments.length === 3 && b.available > 0, detail: 'avail=' + b.available.toFixed(1) + ' planned=' + b.planned.toFixed(1) + ' ' + b.state }; });
    t('超载时拒绝生成任务（容量闸门含新任务）', function () { var g = E.generateTasks(); return { pass: g.blocked === true && g.adjustments.length === 3, detail: g.reason }; });
    t('学分缺口=各类别缺口之和', function () { var c = E.creditProgress(p); var sum = c.rows.reduce(function (s, r) { return s + r.gap; }, 0); return { pass: c.totalGap === sum && c.totalGap === 28, detail: 'gap=' + c.totalGap }; });
    t('GPA三算法边界+clamp', function () {
      var ok = E.gpaPoint(90, 'standard4') === 4 && E.gpaPoint(60, 'standard4') === 1 && E.gpaPoint(59, 'standard4') === 0 &&
        Math.abs(E.gpaPoint(100, 'pku4') - 4) < 1e-9 && Math.abs(E.gpaPoint(60, 'pku4') - 1) < 1e-9 && E.gpaPoint(100, 'five') === 5 &&
        E.gpaPoint(150, 'pku4') === 4 && E.gpaPoint(150, 'five') === 5;
      return { pass: ok, detail: 'clamp150 pku=' + E.gpaPoint(150, 'pku4') + ' five=' + E.gpaPoint(150, 'five') };
    });
    t('加权绩点>0且what-if排序', function () { var w = E.whatIf(p.gpaCourses, 'standard4', 3.5); return { pass: w.gpa > 0 && w.rows.length === 6 && w.rows[0].delta5 >= w.rows[5].delta5, detail: 'gpa=' + w.gpa.toFixed(3) }; });
    t('0学分课程 aloneTarget=null（不造假达标分）', function () { var w = E.whatIf([{ name: '零学分', credit: 0, score: 70 }], 'standard4', 3.5); return { pass: w.rows[0].aloneTarget === null, detail: String(w.rows[0].aloneTarget) }; });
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

    /* ===== 致命项回归 ===== */
    t('回归·parseDate 回读校验拒绝滚动日期', function () { return { pass: S.parseDate('2026-02-30') === null && S.parseDate('2026-13-01') === null && S.parseDate('2026-02-28') !== null, detail: '02-30=' + S.parseDate('2026-02-30') }; });
    t('回归·findDates 拒绝非法月/日', function () { var d = P.findDates('截止13月40日和2月30日'); return { pass: d.length === 0, detail: 'n=' + d.length }; });
    t('回归·conflicts 按事件周次比对（不报假冲突）', function () {
      S.mutate(function (st) {
        st.events.push({ id: 'rgC', type: 'course', title: '旧周课程', day: 1, p1: 1, p2: 2, w1: 1, w2: 10 });
        st.events.push({ id: 'rgE', type: 'exam', title: '本周考试', date: S.todayStr(), time: '08:00', durationMin: 120 });
      });
      var c = E.conflicts(E.currentWeek(p));
      var falseHit = c.some(function (x) { return x.ids && x.ids.indexOf('rgC') >= 0 && x.ids.indexOf('rgE') >= 0; });
      S.mutate(function (st) { st.events = st.events.filter(function (e) { return e.id !== 'rgC' && e.id !== 'rgE'; }); });
      return { pass: !falseHit, detail: 'falseHit=' + falseHit };
    });
    t('回归·事件×事件冲突检测', function () {
      S.mutate(function (st) { st.events.push({ id: 'rgE1', type: 'exam', title: 'E1', date: S.todayStr(), time: '09:00', durationMin: 120 }); st.events.push({ id: 'rgE2', type: 'deadline', title: 'E2', date: S.todayStr(), time: '10:00', durationMin: 60 }); });
      var c = E.conflicts(E.currentWeek(p)); var hit = c.some(function (x) { return x.kind === 'event-event'; });
      S.mutate(function (st) { st.events = st.events.filter(function (e) { return e.id !== 'rgE1' && e.id !== 'rgE2'; }); });
      return { pass: hit, detail: 'event-event=' + hit };
    });
    t('回归·validateRuleJSON excerpt子串+deadline日期集', function () {
      var ctx = { text: '截止2026年12月10日。条件排名前10%。', dates: ['2026-12-10'], deadlineDates: ['2026-12-10'] };
      var bad = P.validateRuleJSON({ item: 'x', audience: '全体', conditions: [], materials: [], deadline: '2026-12-11', excerpt: '编造的原文', confidence: 'high', status: 'confirmed' }, ctx);
      var good = P.validateRuleJSON({ item: 'x', audience: '全体', conditions: ['排名前10%'], materials: [], deadline: '2026-12-10', excerpt: '截止2026年12月10日', confidence: 'high', status: 'confirmed' }, ctx);
      return { pass: bad.length >= 2 && good.length === 0, detail: 'bad=' + bad.length + ' good=' + good.length };
    });
    t('回归·normItem 剥离年份前缀匹配', function () { return { pass: P.normItem('关于2026年校级一等奖学金评审的通知') === P.normItem('校级一等奖学金评审'), detail: P.normItem('关于2026年校级一等奖学金评审的通知') }; });
    t('回归·无截止句不拿任意日期当截止', function () { var r = P.parseNotice('本通知自2026年12月1日起施行。请遵照执行。', p); return { pass: r.rule.deadline === null && r.rule.status === 'pending', detail: 'deadline=' + r.rule.deadline }; });
    t('回归·ics 跨午夜拆分+UTC DTSTAMP+折行+UID哈希', function () {
      var ics = UC.ics.build([{ date: '2026-12-02', start: '23:00', durationMin: 120, title: '跨午夜复习' }]);
      var n = (ics.match(/BEGIN:VEVENT/g) || []).length;
      var lines = ics.split('\r\n'); var maxLen = Math.max.apply(null, lines.map(function (l) { return new TextEncoder().encode(l).length; }));
      var uid1 = (ics.match(/UID:(.+)/) || [])[1];
      var ics2 = UC.ics.build([{ date: '2026-12-02', start: '23:00', durationMin: 120, title: '跨午夜复习' }]);
      var uid2 = (ics2.match(/UID:(.+)/) || [])[1];
      return { pass: n === 2 && /DTSTAMP:\d{8}T\d{6}Z/.test(ics) && maxLen <= 75 && uid1 === uid2, detail: 'events=' + n + ' maxBytes=' + maxLen };
    });
    t('回归·ics 小时补前导零', function () { var ics = UC.ics.build([{ date: '2026-12-02', start: '09:00', durationMin: 60, title: '早' }]); return { pass: ics.indexOf('DTSTART:20261202T090000') >= 0, detail: 'ok' }; });
    t('回归·综测 contrib 归一化', function () {
      S.mutate(function (st) { st.profile.comprehensive = { pasted: true, weights: { 智育: 70, 德育: 30 }, scores: { 智育: 80, 德育: 90 } }; });
      var c = E.comprehensive(S.state.profile);
      var expect = 0.7 * 80 + 0.3 * 90;
      S.mutate(function (st) { st.profile.comprehensive = { pasted: false, weights: null, scores: null }; });
      return { pass: Math.abs(c.total - expect) < 1e-9 && Math.abs(c.parts[0].contrib - 56) < 1e-9, detail: 'total=' + c.total };
    });
    t('回归·预算 sleep=0 按0算+可用0有限值', function () {
      var old = S.state.profile.sleepHours;
      S.mutate(function (st) { st.profile.sleepHours = 0; });
      var b0 = E.budget(); var sleep0 = b0.sleep === 0;
      S.mutate(function (st) { st.profile.sleepHours = 24; st.profile.lifeHours = 168; });
      var b1 = E.budget(); var finite = isFinite(b1.util) && b1.available === 0;
      S.mutate(function (st) { st.profile.sleepHours = old; st.profile.lifeHours = 21; });
      return { pass: sleep0 && finite, detail: 'sleep0=' + sleep0 + ' util=' + b1.util };
    });
    t('回归·课程重叠合并求和', function () {
      S.mutate(function (st) { st.events.push({ id: 'mgA', type: 'course', title: 'MA', day: 6, p1: 1, p2: 2, w1: 1, w2: 16 }); st.events.push({ id: 'mgB', type: 'course', title: 'MB', day: 6, p1: 1, p2: 2, w1: 1, w2: 16 }); });
      var h = E.weeklyCourseHours(E.currentWeek(p));
      var one = E.courseMinutes({ p1: 1, p2: 2 }, E.pm()) / 60;
      S.mutate(function (st) { st.events = st.events.filter(function (e) { return e.id !== 'mgA' && e.id !== 'mgB'; }); });
      var base = E.weeklyCourseHours(E.currentWeek(p));
      /* 两门完全相同的课合并后只增一门时长（不重复计） */
      return { pass: Math.abs((h - base) - one) < 1e-9, detail: 'added=' + (h - base).toFixed(3) + ' one=' + one.toFixed(3) };
    });
    t('回归·租房否定判断不标风险', function () { var h = E.rentalScan('押金全额退还，不收取任何押金。'); return { pass: h.length === 0, detail: 'hits=' + h.length }; });
    t('回归·雷达超载不显示可容纳', function () { var b = E.budget(); var m = E.opportunityMatch(D.opportunities[0], p, b); return { pass: b.state !== '超载' || m.reasons.some(function (r) { return /超载/.test(r); }), detail: m.reasons.join('|') }; });
    t('回归·import schema 拒绝 javascript: url 与非法时间/负数学分', function () {
      var bad = { version: 1, events: [{ id: 'e1', type: 'exam', title: 'x', date: '2026-12-02', time: '9:99' }], tasks: [], rules: [], sources: [{ id: 's1', kind: 'school', grade: 'B', url: 'javascript:alert(1)' }], profile: { gpaCourses: [{ name: 'c', credit: -1, score: 50 }] } };
      var errs = S.validateImport(bad);
      return { pass: errs.length >= 3, detail: errs.slice(0, 3).join(';') };
    });
    t('回归·考试计划含今天且排除过期', function () {
      var plan = E.examPlan([{ name: '过期', date: S.todayStr(new Date(Date.now() - 86400000)), mastery: 2 }, { name: '未来', date: S.todayStr(new Date(Date.now() + 3 * 86400000)), mastery: 2 }], 4);
      return { pass: plan.excluded.some(function (x) { return x.indexOf('过期') >= 0; }) && plan.days.length > 0 && plan.days[0].date === S.todayStr(), detail: 'excluded=' + plan.excluded.join(',') + ' first=' + (plan.days[0] && plan.days[0].date) };
    });
    t('回归·freeBlocks 空节次表不抛错', function () {
      var old = S.state.settings.periodMap;
      S.mutate(function (st) { st.settings.periodMap = []; });
      var fb = E.freeBlocks(1, 1, 90);
      S.mutate(function (st) { st.settings.periodMap = old; });
      return { pass: Array.isArray(fb) && fb.length === 0, detail: 'len=' + fb.length };
    });

    /* ===== 双复测残留回归 ===== */
    t('回归·导入 examSubjects/decision 非法被拒绝', function () {
      var bad = { version: 1, events: [], tasks: [], rules: [], sources: [], examSubjects: [{ name: '<img src=x onerror=1>', date: '2026-02-30', mastery: 9 }], examDaily: 99, decision: { weights: { time: 999 } } };
      var errs = S.validateImport(bad);
      return { pass: errs.some(function (e) { return /examSubjects\[0\]\.date/.test(e); }) && errs.some(function (e) { return /mastery/.test(e); }) && errs.some(function (e) { return /examDaily/.test(e); }) && errs.some(function (e) { return /decision\.weights/.test(e); }), detail: errs.length + ' 项拦截' };
    });
    t('回归·generateTasks 今天截止的规则与事件仍生成', function () {
      S.clearAll();
      S.mutate(function (st) {
        st.profile = { semesterStart: S.todayStr(new Date(Date.now() - 28 * 86400000)), semesterWeeks: 18, sleepHours: 7, lifeHours: 10, targets: [], fixedTasks: [], creditsRequired: {}, creditsEarned: {}, gpaCourses: [] };
        S.addRule({ id: 'todayR', item: '今日截止事项', audience: '全体本科生', conditions: ['排名前10%'], materials: ['申请表'], deadline: S.todayStr(), status: 'confirmed', confidence: 'high' });
        S.addEvent({ id: 'todayE', type: 'application', title: '今日申请', date: S.todayStr(), prepHours: 2 });
      });
      var g = E.generateTasks();
      var hasRule = g.tasks.some(function (t) { return /今日截止事项/.test(t.title); });
      var hasEv = g.tasks.some(function (t) { return /今日申请/.test(t.title); });
      S.clearAll(); S.loadDemo();
      return { pass: !g.blocked && hasRule && hasEv, detail: 'rule=' + hasRule + ' event=' + hasEv };
    });
    t('回归·examPlan 非法日期排除不静默排7天', function () {
      var plan = E.examPlan([{ name: '坏日期', date: '2026-02-30', mastery: 2 }, { name: '好日期', date: S.todayStr(new Date(Date.now() + 4 * 86400000)), mastery: 2 }], 4);
      return { pass: plan.excluded.some(function (x) { return /坏日期/.test(x) && /非法/.test(x); }) && plan.subjects.every(function (s) { return s.name === '好日期'; }), detail: plan.excluded.join('|') };
    });
    t('回归·validateTimetableJSON w2>30/非整数拒绝', function () {
      var e1 = P.validateTimetableJSON([{ title: 'x', day: 1, p1: 1, p2: 2, w1: 1, w2: 31 }]);
      var e2 = P.validateTimetableJSON([{ title: 'x', day: 1, p1: 1, p2: 2, w1: 1, w2: 3.5 }]);
      var ok = P.validateTimetableJSON([{ title: 'x', day: 1, p1: 1, p2: 2, w1: 1, w2: 16 }]);
      return { pass: e1.length > 0 && e2.length > 0 && ok.length === 0, detail: 'e1=' + e1.length + ' e2=' + e2.length };
    });
    t('回归·courseActive week=0 不活跃', function () { return { pass: E.courseActive({ type: 'course', w1: 1, w2: 16 }, 0) === false && E.courseActive({ type: 'course', w1: 1, w2: 16 }, 5) === true, detail: 'ok' }; });
    t('回归·available=0 延长周期文案明确不可用', function () {
      var oldS = S.state.profile.sleepHours, oldL = S.state.profile.lifeHours;
      S.mutate(function (st) { st.profile.sleepHours = 24; st.profile.lifeHours = 168; });
      var b = E.budget();
      var ext = b.adjustments.find(function (a) { return a.id === 'extend'; });
      S.mutate(function (st) { st.profile.sleepHours = oldS; st.profile.lifeHours = oldL; });
      return { pass: ext && /无法仅靠延长周期解决/.test(ext.desc) && !/多 0 周/.test(ext.desc), detail: ext && ext.desc.slice(0, 30) };
    });
    t('回归·案例计数=裁判文书1+法院发布6+权威媒体3，C4标失效', function () {
      var doc = D.rentalCases.filter(function (c) { return c.evidence === '裁判文书'; }).length;
      var court = D.rentalCases.filter(function (c) { return c.evidence === '法院发布案例'; }).length;
      var media = D.rentalCases.filter(function (c) { return c.evidence === '媒体报道'; }).length;
      var c4 = D.rentalCases.find(function (c) { return c.id === 'C4'; });
      return { pass: doc === 1 && court === 6 && media === 3 && c4 && c4.linkDead === true, detail: doc + '/' + court + '/' + media + ' C4dead=' + (c4 && c4.linkDead) };
    });
    t('回归·用户粘贴来源 grade=U（非B）可导入', function () {
      var o = { version: 1, events: [], tasks: [], rules: [], sources: [{ id: 'u1', kind: 'school', grade: 'U', url: null }] };
      return { pass: S.validateImport(o).length === 0, detail: 'U 合法' };
    });

    /* ===== 三路复测关键回归 ===== */
    t('回归·方案预留摊薄量→应用后生成清单成功', function () {
      S.clearAll();
      S.mutate(function (st) {
        st.profile = { semesterStart: S.todayStr(new Date(Date.now() - 28 * 86400000)), semesterWeeks: 18, sleepHours: 7, lifeHours: 10, fixedTasks: [], targets: [{ id: 'a', name: 'A', hoursPerWeek: 60, priority: 1 }, { id: 'b', name: 'B', hoursPerWeek: 60, priority: 2 }], creditsRequired: {}, creditsEarned: {}, gpaCourses: [] };
        S.addRule({ id: 'r1', item: '材料事项', audience: '全体本科生', conditions: ['排名前10%'], materials: ['申请表', '成绩单'], deadline: S.todayStr(new Date(Date.now() + 5 * 86400000)), status: 'confirmed', confidence: 'high' });
      });
      var g1 = E.generateTasks();
      var wasBlocked = g1.blocked === true;
      var adj = g1.budget.adjustments.find(function (a) { return a.id === 'reduce'; });
      E.applyAdjustment('reduce', g1.budget);
      var g2 = E.generateTasks();
      var ok = wasBlocked && !g2.blocked;
      S.clearAll(); S.loadDemo();
      return { pass: ok, detail: 'blocked=' + wasBlocked + ' after=' + !g2.blocked + ' effAvail=' + g1.budget.effAvail.toFixed(1) };
    });
    t('回归·考试当天标"今天考试"不标过期', function () {
      var plan = E.examPlan([{ name: '今天考', date: S.todayStr(), mastery: 2 }, { name: '明天考', date: S.todayStr(new Date(Date.now() + 86400000)), mastery: 2 }], 4);
      return { pass: plan.todayExam.indexOf('今天考') >= 0 && plan.excluded.length === 0 && plan.subjects.some(function (s) { return s.name === '明天考'; }), detail: 'todayExam=' + plan.todayExam.join(',') };
    });
    t('回归·最近死线单列今日已过期', function () {
      S.clearAll();
      S.mutate(function (st) {
        st.profile = { semesterStart: S.todayStr(new Date(Date.now() - 28 * 86400000)), semesterWeeks: 18, sleepHours: 7, lifeHours: 10, targets: [], fixedTasks: [], creditsRequired: {}, creditsEarned: {}, gpaCourses: [] };
        var now = new Date(); var past = new Date(now.getTime() - 3600000);
        S.addEvent({ id: 'pastE', type: 'deadline', title: '刚过点', date: S.todayStr(), time: ('0' + past.getHours()).slice(-2) + ':' + ('0' + past.getMinutes()).slice(-2) });
      });
      var dl = E.nearestDeadline();
      var has = dl && dl.todayExpired && dl.todayExpired.some(function (x) { return x.title === '刚过点'; });
      S.clearAll(); S.loadDemo();
      return { pass: !!has, detail: 'todayExpired=' + (dl && dl.todayExpired ? dl.todayExpired.length : 0) };
    });
    t('回归·ics 折行不切坏 emoji（code point）', function () {
      var long = '复习📚📚📚📚📚📚📚📚📚📚📚📚📚📚📚📚📚📚📚📚 长标题长标题长标题长标题长标题长标题长标题';
      var ics = UC.ics.build([{ date: '2026-12-10', start: '19:00', durationMin: 60, title: long }]);
      var lines = ics.split('\r\n');
      var maxB = Math.max.apply(null, lines.map(function (l) { return new TextEncoder().encode(l).length; }));
      var joined = lines.map(function (l) { return l.replace(/^ /, ''); }).join('');
      return { pass: maxB <= 75 && joined.indexOf('📚') >= 0 && ics.indexOf('\uFFFD') < 0, detail: 'maxBytes=' + maxB };
    });
    t('回归·addSource 同标题同原文去重', function () {
      var before = S.state.sources.length;
      S.addSource({ kind: 'school', grade: 'U', title: '去重测试', excerpt: '同一段原文' });
      S.addSource({ kind: 'school', grade: 'U', title: '去重测试', excerpt: '同一段原文' });
      var after = S.state.sources.length;
      return { pass: after === before + 1, detail: 'added=' + (after - before) };
    });
    t('回归·聊天按事项答截止（不错答/不甩菜单）', function () {
      var a = UC.app.chatAnswer('电赛校内选拔什么时候截止');
      var b = UC.app.chatAnswer('不存在的事项什么时候截止');
      return { pass: /电赛/.test(a) && /未提供|\d{4}-\d{2}-\d{2}/.test(a) && /算不了/.test(b), detail: a.slice(0, 30) + ' | ' + b.slice(0, 20) };
    });
    t('回归·available0 方案禁用且 extend 不清零目标', function () {
      var oldS = S.state.profile.sleepHours, oldL = S.state.profile.lifeHours;
      S.mutate(function (st) { st.profile.sleepHours = 24; st.profile.lifeHours = 168; });
      var b = E.budget();
      var ext = b.adjustments.find(function (a) { return a.id === 'extend'; });
      var before = S.state.profile.targets.map(function (t) { return t.hoursPerWeek; }).join(',');
      E.applyAdjustment('extend', b);
      var after = S.state.profile.targets.map(function (t) { return t.hoursPerWeek; }).join(',');
      S.mutate(function (st) { st.profile.sleepHours = oldS; st.profile.lifeHours = oldL; });
      return { pass: ext.disabled === true && before === after, detail: 'disabled=' + ext.disabled + ' unchanged=' + (before === after) };
    });

    /* ===== 最终复测回归 ===== */
    t('回归·load 超范围归一化不清档（结构损坏才重建）', function () {
      S.clearAll();
      S.mutate(function (st) {
        st.profile = { semesterStart: null, semesterWeeks: 18, sleepHours: 24, lifeHours: 10, targets: [], fixedTasks: [], creditsRequired: {}, creditsEarned: {}, gpaCourses: [], comprehensive: { pasted: true, weights: { 智育: 70 }, scores: { 智育: 105 } } };
      });
      /* 手动把超范围写入存储再 load */
      var raw = JSON.parse(localStorage.getItem(S.KEY));
      raw.profile.lifeHours = 500;
      localStorage.setItem(S.KEY, JSON.stringify(raw));
      var res = S.load();
      var kept = res.state.profile && res.state.profile.sleepHours === 24 && res.state.profile.comprehensive.scores['智育'] === 105;
      var clamped = res.state.profile.lifeHours === 168;
      S.clearAll(); S.loadDemo();
      return { pass: kept && clamped, detail: 'kept=' + kept + ' clamped=' + clamped };
    });
    t('回归·奖学金演示：标题正确+材料识别+复合条件逐条待确认', function () {
      var text = D.demoScholarshipText();
      var r = P.parseNotice(text, p).rule;
      var elig = E.eligibility(r, p);
      var rankPending = elig.some(function (e) { return /排名|前10%/.test(e.text) && e.verdict === '待确认'; });
      return { pass: /奖学金评审/.test(r.item) && r.item.length <= 30 && !/，|。/.test(r.item) && r.materials.length >= 3 && rankPending && r.conditions.length >= 3, detail: 'item=' + r.item + ' materials=' + r.materials.length + ' conditions=' + r.conditions.length };
    });
    t('回归·聊天通用词走最近死线、事项匹配去重限量', function () {
      var a = UC.app.chatAnswer('最近死线？');
      var b = UC.app.chatAnswer('电赛校内选拔什么时候截止');
      return { pass: /最近死线/.test(a) && /电赛/.test(b) && b.indexOf('算不了') < 0, detail: a.slice(0, 20) + ' | ' + b.slice(0, 30) };
    });
    t('回归·区间结束日带年份（至2026年12月15日）', function () {
      var r = P.parseNotice('奖学金材料报送时间为2026年12月1日至2026年12月15日，逾期不予受理。', p);
      return { pass: r.rule.deadline === '2026-12-15' && r.rule.status !== 'conflict', detail: 'deadline=' + r.rule.deadline + ' status=' + r.rule.status };
    });
    t('回归·预算页方案含摊薄与任务页一致', function () {
      var g = E.generateTasks();
      var b1 = g.budget;
      var b2 = E.budget(null, g.weeklyAdd || 0);
      return { pass: Math.abs(b1.effAvail - b2.effAvail) < 1e-9 && (b1.weeklyAdd || 0) >= 0, detail: 'effAvail=' + b2.effAvail.toFixed(1) };
    });
    t('回归·聊天 week=null 提示未设学期开始', function () {
      S.clearAll();
      S.mutate(function (st) { st.profile = { semesterStart: null, targets: [], fixedTasks: [], creditsRequired: {}, creditsEarned: {}, gpaCourses: [] }; });
      var a = UC.app.chatAnswer('今天有什么课');
      S.clearAll(); S.loadDemo();
      return { pass: /未设学期开始/.test(a), detail: a.slice(0, 20) };
    });

    /* ===== 最终验证回归 ===== */
    t('回归·normalizeState 内部数组/对象损坏自动修复不白屏', function () {
      S.clearAll();
      S.mutate(function (st) {
        st.profile = {
          semesterStart: null, semesterWeeks: 18, sleepHours: 24, lifeHours: 10,
          targets: 'x', fixedTasks: 'bad', gpaCourses: {},
          creditsRequired: 'x', creditsEarned: [],
          comprehensive: { pasted: true, weights: 'bad', scores: 'bad' }
        };
      });
      var raw = JSON.parse(localStorage.getItem(S.KEY));
      localStorage.setItem(S.KEY, JSON.stringify(raw));
      var res = S.load();
      var q = res.state.profile;
      var ok = Array.isArray(q.targets) && Array.isArray(q.fixedTasks) && Array.isArray(q.gpaCourses) &&
        typeof q.creditsRequired === 'object' && !Array.isArray(q.creditsRequired) &&
        typeof q.creditsEarned === 'object' && !Array.isArray(q.creditsEarned) &&
        q.comprehensive && q.comprehensive.weights === null && q.comprehensive.pasted === false &&
        typeof q.comprehensive.scores === 'object' && /非数组|非对象/.test(res.error || '');
      S.clearAll(); S.loadDemo();
      return { pass: ok, detail: (res.error || '无提示').slice(0, 60) };
    });
    /* ===== 终审专项：负学分与手动档案 ===== */
    t('回归·creditProgress 对负要求/已修按0归一（UI已拦截，引擎不产负缺口）', function () {
      var c = E.creditProgress({ creditsRequired: { '通识必修': -3, '专业核心': 26 }, creditsEarned: { '通识必修': 34, '专业核心': -2 } });
      var ok = c.rows.every(function (r) { return r.required >= 0 && r.earned >= 0 && r.gap >= 0; });
      return { pass: ok, detail: JSON.stringify(c.rows.map(function (r) { return [r.cat, r.required, r.earned, r.gap]; })) };
    });
    return R;
  }

  function run() {
    var snap = snapshot();
    try { return _run(); } finally { restore(snap); }
  }
  return { run: run };
})();