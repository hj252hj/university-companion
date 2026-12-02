/* 大学陪伴 · 确定性计算引擎：全部数字由本地代码算出，模型不参与计算 */
window.UC = window.UC || {};
UC.engine = (function () {
  var S = UC.store, D = UC.data;
  function st() { return S.state; }
  function toMin(t) { var m = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(t || ''); return m ? (+m[1]) * 60 + (+m[2]) : null; }
  function fmtMin(m) { m = Math.max(0, Math.min(1439, Math.round(m))); return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + (m % 60)).slice(-2); }
  function pm() { return (st().settings && st().settings.periodMap) || D.periodMapDefault; }
  function dayName(d) { return ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][d === 7 ? 0 : d]; }
  function nonNeg(v, fallback) { v = +v; return (isFinite(v) && v >= 0) ? v : (fallback == null ? 0 : fallback); }

  function currentWeek(profile, today) {
    if (!profile || !profile.semesterStart) return null;
    var start = S.parseDate(profile.semesterStart); if (!start) return null;
    today = today || new Date();
    var days = Math.floor((today - start) / 86400000);
    if (days < 0) return 0;
    return Math.min(profile.semesterWeeks || 18, Math.floor(days / 7) + 1);
  }
  function weekOfDate(profile, dateStr) {
    if (!profile || !profile.semesterStart) return null;
    var start = S.parseDate(profile.semesterStart), d = S.parseDate(dateStr);
    if (!start || !d) return null;
    var days = Math.floor((d - start) / 86400000);
    if (days < 0) return 0;
    return Math.floor(days / 7) + 1;
  }
  function weeksRemaining(profile, today) {
    if (!profile || !profile.semesterStart) return null;
    var start = S.parseDate(profile.semesterStart); if (!start) return null;
    today = today || new Date();
    var end = new Date(start.getTime() + (profile.semesterWeeks || 18) * 7 * 86400000);
    return Math.max(0, Math.ceil((end - today) / (7 * 86400000)));
  }
  function courseActive(ev, week) { return ev.type === 'course' && week !== 0 && (!week || (ev.w1 <= week && week <= ev.w2)); }
  /* 跨午夜节次（23:00–01:00）按跨天计算 */
  function courseMinutes(ev, map) {
    map = map || pm();
    var a = map[ev.p1 - 1], b = map[ev.p2 - 1];
    if (!a || !b) return 0;
    var s = toMin(a.s), e = toMin(b.e);
    if (s == null || e == null) return 0;
    if (e < s) e += 1440;
    return Math.max(0, e - s);
  }
  /* 课程时段区间合并再求和，避免重叠重复计 */
  function weeklyCourseHours(week) {
    var map = pm(), byDay = {};
    st().events.forEach(function (ev) {
      if (!courseActive(ev, week)) return;
      var a = map[ev.p1 - 1], b = map[ev.p2 - 1]; if (!a || !b) return;
      var s = toMin(a.s), e = toMin(b.e); if (s == null || e == null) return;
      if (e < s) e += 1440;
      (byDay[ev.day] = byDay[ev.day] || []).push([s, e]);
    });
    var total = 0;
    Object.keys(byDay).forEach(function (d) {
      var iv = byDay[d].sort(function (x, y) { return x[0] - y[0]; }), merged = [];
      iv.forEach(function (x) {
        if (merged.length && x[0] <= merged[merged.length - 1][1]) merged[merged.length - 1][1] = Math.max(merged[merged.length - 1][1], x[1]);
        else merged.push(x.slice());
      });
      merged.forEach(function (x) { total += x[1] - x[0]; });
    });
    return total / 60;
  }

  function freeBlocks(day, week, minMin) {
    var map = pm();
    if (!map || !map.length) return [];
    minMin = minMin || 90;
    var dayStart = toMin(map[0].s), dayEnd = toMin(map[map.length - 1].e);
    if (dayStart == null || dayEnd == null) return [];
    var occ = [];
    st().events.forEach(function (ev) {
      if (courseActive(ev, week) && ev.day === day) {
        var a = map[ev.p1 - 1], b = map[ev.p2 - 1];
        if (a && b) { var s = toMin(a.s), e = toMin(b.e); if (e < s) e += 1440; occ.push([s, e]); }
      }
    });
    occ.sort(function (x, y) { return x[0] - y[0]; });
    var merged = [];
    occ.forEach(function (iv) {
      if (merged.length && iv[0] <= merged[merged.length - 1][1]) merged[merged.length - 1][1] = Math.max(merged[merged.length - 1][1], iv[1]);
      else merged.push(iv.slice());
    });
    var gaps = [], cur = dayStart;
    merged.forEach(function (iv) { if (iv[0] - cur >= minMin) gaps.push([cur, iv[0]]); cur = Math.max(cur, iv[1]); });
    if (dayEnd - cur >= minMin) gaps.push([cur, dayEnd]);
    return gaps.map(function (g) { return { start: fmtMin(g[0]), end: fmtMin(g[1]), minutes: g[1] - g[0] }; });
  }

  /* 冲突：课程×课程（同星期/节次重叠/周次相交）；事件×课程（按事件日期所在周次）；事件×事件（同日时段重叠） */
  function conflicts(week) {
    var map = pm(), evs = st().events, out = [], p = st().profile;
    var courses = evs.filter(function (e) { return e.type === 'course'; });
    var activeCourses = courses.filter(function (c) { return courseActive(c, week); });
    for (var i = 0; i < activeCourses.length; i++) for (var j = i + 1; j < activeCourses.length; j++) {
      var a = activeCourses[i], b = activeCourses[j];
      if (a.day !== b.day) continue;
      if (a.p1 <= b.p2 && b.p1 <= a.p2 && a.w1 <= b.w2 && b.w1 <= a.w2) {
        out.push({ kind: 'course', a: a.title, b: b.title, day: a.day, detail: dayName(a.day) + ' 第' + Math.max(a.p1, b.p1) + '–' + Math.min(a.p2, b.p2) + '节', ids: [a.id, b.id] });
      }
    }
    var dated = evs.filter(function (e) { return e.type !== 'course' && e.date; });
    dated.forEach(function (ev) {
      var d = S.parseDate(ev.date); if (!d) return;
      var wd = d.getDay() === 0 ? 7 : d.getDay();
      var ew = weekOfDate(p, ev.date);
      if (!p) return; /* 无档案跳过事件×课程比对 */
      var t0 = toMin(ev.time || '00:00'); if (t0 == null) t0 = 0;
      var t1 = t0 + (ev.durationMin || 60);
      courses.forEach(function (c) {
        if (c.day !== wd) return;
        if (ew != null && !courseActive(c, ew)) return;
        var a = map[c.p1 - 1], b = map[c.p2 - 1]; if (!a || !b) return;
        var cs = toMin(a.s), ce = toMin(b.e); if (ce < cs) ce += 1440;
        if (t0 < ce && cs < t1) out.push({ kind: 'event-course', a: ev.title, b: c.title, day: wd, detail: ev.date + ' ' + (ev.time || '') + ' 与 ' + dayName(wd) + ' 第' + c.p1 + '–' + c.p2 + '节' + (ew != null ? '（第' + ew + '周）' : ''), ids: [ev.id, c.id] });
      });
      /* 材料准备提前量入冲突：截止前一日 19:00 起 prepHours 与课程比对 */
      if (ev.prepHours > 0 && p) {
        var pd = new Date(d.getTime() - 86400000), pwd = pd.getDay() === 0 ? 7 : pd.getDay(), pw = weekOfDate(p, S.todayStr(pd));
        var ps = 19 * 60, pe = ps + ev.prepHours * 60;
        courses.forEach(function (c) {
          if (c.day !== pwd || (pw != null && !courseActive(c, pw))) return;
          var a = map[c.p1 - 1], b = map[c.p2 - 1]; if (!a || !b) return;
          var cs = toMin(a.s), ce = toMin(b.e); if (ce < cs) ce += 1440;
          if (ps < ce && cs < pe) out.push({ kind: 'prep', a: '材料准备·' + ev.title, b: c.title, day: pwd, detail: S.todayStr(pd) + ' 19:00 起 ' + ev.prepHours + 'h 与 ' + dayName(pwd) + ' 第' + c.p1 + '–' + c.p2 + '节重叠', ids: [ev.id, c.id] });
        });
      }
    });
    for (var x = 0; x < dated.length; x++) for (var y = x + 1; y < dated.length; y++) {
      var e1 = dated[x], e2 = dated[y];
      if (e1.date !== e2.date) continue;
      var s1 = toMin(e1.time || '00:00') || 0, e1e = s1 + (e1.durationMin || 60);
      var s2 = toMin(e2.time || '00:00') || 0, e2e = s2 + (e2.durationMin || 60);
      if (s1 < e2e && s2 < e1e) out.push({ kind: 'event-event', a: e1.title, b: e2.title, day: 0, detail: e1.date + ' ' + (e1.time || '') + ' 与 ' + (e2.time || '') + ' 时段重叠', ids: [e1.id, e2.id] });
    }
    return out;
  }

  function budget(today, extraWeekly) {
    var p = st().profile;
    if (!p) return null;
    extraWeekly = nonNeg(extraWeekly, 0); /* 新任务每周摊薄量，方案须预留 */
    var week = currentWeek(p, today);
    var total = 168;
    var sleep = nonNeg(p.sleepHours, 7) * 7;
    var course = weeklyCourseHours(week);
    var fixed = (p.fixedTasks || []).reduce(function (s, f) { return s + nonNeg(f.hoursPerWeek); }, 0);
    var life = nonNeg(p.lifeHours, 21);
    var available = Math.max(0, total - sleep - course - fixed - life);
    var planned = (p.targets || []).reduce(function (s, t) { return s + nonNeg(t.hoursPerWeek); }, 0);
    var util = available > 0 ? planned / available : (planned > 0 ? 999 : 0);
    var state = util > 1 ? '超载' : (util > 0.8 ? '接近上限' : '充足');
    var effAvail = Math.max(0, available - extraWeekly); /* 方案目标容量=可用−摊薄 */
    var adjustments = [];
    if (state === '超载' || extraWeekly > 0 && planned + extraWeekly > available) {
      var scale = planned > 0 ? effAvail / planned : 0;
      adjustments.push({ id: 'reduce', name: '降投入', desc: '各目标按 ' + Math.round(scale * 100) + '% 压缩至合计 ' + effAvail.toFixed(1) + 'h/周' + (extraWeekly ? '（已预留新任务 ' + extraWeekly.toFixed(1) + 'h/周）' : ''), targets: (p.targets || []).map(function (t) { return { id: t.id, name: t.name, from: t.hoursPerWeek, to: Math.floor(nonNeg(t.hoursPerWeek) * scale * 10) / 10 }; }) });
      var sorted = (p.targets || []).slice().sort(function (a, b) { return (b.priority || 9) - (a.priority || 9); });
      var drop = [], sum = planned;
      for (var i = 0; i < sorted.length && sum + extraWeekly > available; i++) { drop.push(sorted[i]); sum -= nonNeg(sorted[i].hoursPerWeek); }
      adjustments.push({ id: 'defer', name: '暂缓目标', desc: '暂缓优先级最低的 ' + drop.length + ' 项（' + drop.map(function (d) { return d.name; }).join('、') + '），释放 ' + (planned - sum).toFixed(1) + 'h/周' + (extraWeekly ? '，留足新任务容量' : ''), drop: drop.map(function (d) { return d.id; }) });
      var wr = weeksRemaining(p, today) || 1;
      if (effAvail <= 0) {
        adjustments.push({ id: 'extend', name: '延长周期（不可用）', desc: '当前可用 ' + available.toFixed(1) + 'h/周' + (extraWeekly ? '，扣除新任务摊薄后为 0' : '') + '，无法仅靠延长周期解决，请先释放时间或暂缓目标', extraWeeks: 0, weeklyTo: 0, disabled: true });
      } else {
        var totalNeed = planned * wr, needWeeks = Math.ceil(totalNeed / effAvail);
        adjustments.push({ id: 'extend', name: '延长周期（摊薄每周投入）', desc: '总投入 ' + totalNeed.toFixed(0) + 'h 摊到 ' + needWeeks + ' 周（比本学期剩余 ' + wr + ' 周多 ' + Math.max(0, needWeeks - wr) + ' 周），每周投入降至 ' + effAvail.toFixed(1) + 'h', extraWeeks: Math.max(0, needWeeks - wr), weeklyTo: effAvail });
      }
    }
    return { total: total, sleep: sleep, course: course, fixed: fixed, life: life, available: available, planned: planned, util: util, state: state, week: week, adjustments: adjustments, remaining: Math.max(0, available - planned), extraWeekly: extraWeekly, effAvail: effAvail };
  }

  /* 方案应用统一入口（预算页与任务页共用） */
  function applyAdjustment(id, b) {
    var p = st().profile; if (!p) return;
    var a = (b.adjustments || []).find(function (x) { return x.id === id; }); if (!a || a.disabled) return;
    if (id === 'reduce') a.targets.forEach(function (t) { var tg = p.targets.find(function (x) { return x.id === t.id; }); if (tg) tg.hoursPerWeek = t.to; });
    if (id === 'defer') p.targets = p.targets.filter(function (t) { return a.drop.indexOf(t.id) < 0; });
    if (id === 'extend') { var sc = b.planned > 0 ? (a.weeklyTo || 0) / b.planned : 0; p.targets.forEach(function (t) { t.hoursPerWeek = Math.floor(nonNeg(t.hoursPerWeek) * sc * 10) / 10; }); p.extendWeeks = a.extraWeeks; }
  }

  function nearestDeadline(today) {
    today = today || new Date(); var t0 = today.getTime(), best = null;
    var todayStr0 = S.todayStr(today);
    var todayExpired = []; /* 今天过点的死线单列，不消失 */
    function consider(title, dateStr, timeStr, kind) {
      var d = S.parseDate(dateStr); if (!d) return;
      if (timeStr) { var m = toMin(timeStr); if (m != null) d.setHours(Math.floor(m / 60), m % 60); else d.setHours(23, 59); } else d.setHours(23, 59);
      var diff = d.getTime() - t0;
      if (diff < 0) { if (dateStr === todayStr0) todayExpired.push({ title: title, date: dateStr, time: timeStr || null, kind: kind }); return; }
      if (!best || diff < best.diff) best = { title: title, date: dateStr, time: timeStr || null, kind: kind, diff: diff, days: Math.floor(diff / 86400000), hours: Math.floor(diff / 3600000) };
    }
    st().events.forEach(function (e) { if (e.date && e.type !== 'course') consider(e.title, e.date, e.time, e.type); });
    st().tasks.forEach(function (t) { if (t.status !== 'done' && t.due) consider(t.title, t.due, null, 'task'); });
    st().rules.forEach(function (r) { if (r.deadline) consider('规则截止：' + r.item, r.deadline, r.deadlineTime || null, 'rule'); });
    if (best) best.todayExpired = todayExpired;
    else if (todayExpired.length) best = { none: true, todayExpired: todayExpired }; /* 无未来死线时也返回今日已过期 */
    return best;
  }

  function creditProgress(p) {
    p = p || st().profile; if (!p) return null;
    var req = p.creditsRequired || {}, earn = p.creditsEarned || {}, rows = [], tr = 0, te = 0, tg = 0;
    Object.keys(req).forEach(function (k) {
      var r = nonNeg(req[k]), e = nonNeg(earn[k]);
      var gap = Math.max(0, r - e);
      var core = /必修|核心|基础|实践/.test(k);
      var light = gap <= 0 ? 'green' : (core || gap >= 6 ? 'red' : 'yellow');
      rows.push({ cat: k, required: r, earned: e, gap: gap, light: light }); tr += r; te += e; tg += gap;
    });
    return { rows: rows, totalRequired: tr, totalEarned: te, totalGap: tg }; /* 缺口=各类别缺口之和 */
  }

  function gpaPoint(score, scale) {
    score = +score; if (isNaN(score)) return 0;
    score = Math.max(0, Math.min(100, score)); /* clamp 到 0–100 */
    if (score < 60) return 0;
    if (scale === 'pku4') return Math.max(0, Math.min(4, 4 - 3 * Math.pow(100 - score, 2) / 1600));
    if (scale === 'five') return Math.max(0, Math.min(5, (score - 50) / 10));
    return Math.min(4, Math.max(0, (score - 60) / 10 + 1));
  }
  function weightedGpa(courses, scale) {
    var sc = 0, sp = 0;
    (courses || []).forEach(function (c) { var cr = nonNeg(c.credit); sc += cr; sp += gpaPoint(c.score, scale) * cr; });
    return sc > 0 ? sp / sc : 0;
  }
  function scoreForPoint(target, scale) {
    for (var s = 60; s <= 100; s += 0.5) if (gpaPoint(s, scale) >= target - 1e-9) return s;
    return null;
  }
  function whatIf(courses, scale, line) {
    var gpa = weightedGpa(courses, scale), totalCredit = (courses || []).reduce(function (s, c) { return s + nonNeg(c.credit); }, 0);
    var rows = (courses || []).map(function (c) {
      var cr = nonNeg(c.credit), cur = gpaPoint(c.score, scale);
      var reach = Math.min(100, (+c.score || 0) + 5);
      var up = gpaPoint(reach, scale);
      var delta5 = totalCredit > 0 && cr > 0 ? (up - cur) * cr / totalCredit : 0;
      var aloneTarget = null;
      if (line != null && gpa < line && totalCredit > 0 && cr > 0) {
        var needPoint = cur + (line - gpa) * totalCredit / cr;
        aloneTarget = scoreForPoint(needPoint, scale);
      }
      return { name: c.name, credit: cr, score: +c.score, point: cur, delta5: delta5, reach: reach, aloneTarget: aloneTarget };
    }).sort(function (a, b) { return b.delta5 - a.delta5; });
    return { gpa: gpa, totalCredit: totalCredit, rows: rows, gap: line != null ? Math.max(0, line - gpa) : null, scale: scale };
  }
  function comprehensive(p) {
    p = p || st().profile;
    if (!p || !p.comprehensive || !p.comprehensive.pasted || !p.comprehensive.weights) return null;
    var w = p.comprehensive.weights, sc = p.comprehensive.scores || {}, wsum = 0, total = 0, parts = [];
    Object.keys(w).forEach(function (k) { wsum += nonNeg(w[k]); });
    Object.keys(w).forEach(function (k) {
      var wt = nonNeg(w[k]), v = nonNeg(sc[k]);
      var contrib = wsum > 0 ? (wt / wsum) * v : 0;
      total += contrib; parts.push({ name: k, weight: wt, score: v, contrib: contrib });
    });
    return { total: total, parts: parts, weightSum: wsum, weightOff: Math.abs(wsum - 100) > 0.01 };
  }

  /* 考试周：过期排除；今天考试单独标；排期向考试日摊布（每科日均量优先，不从今天堆满）；欠额给警告 */
  function examPlan(subjects, dailyHours, today) {
    today = today || new Date(); today = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    var excluded = [], todayExam = [];
    var subs = (subjects || []).map(function (s) {
      var d = S.parseDate(s.date);
      var invalid = !d;
      var days = d ? Math.ceil((d - today) / 86400000) : 0;
      return { name: s.name, date: s.date, days: days, mastery: Math.max(1, Math.min(5, +s.mastery || 3)), need: 0, perDay: 0, left: 0, past: d ? days < 0 : false, invalid: invalid, isToday: d ? days === 0 : false };
    });
    subs = subs.filter(function (s) {
      if (s.invalid) { excluded.push(s.name + '（日期非法）'); return false; }
      if (s.past) { excluded.push(s.name + '（已过期）'); return false; }
      if (s.isToday) { todayExam.push(s.name); return false; } /* 今天考试：不排复习也不标过期 */
      return true;
    });
    subs.forEach(function (s) { s.need = (6 - s.mastery) * 4; s.perDay = s.need / s.days; s.left = s.need; });
    subs.sort(function (a, b) { return a.days - b.days || a.mastery - b.mastery; });
    if (!subs.length) return { days: [], subjects: [], excluded: excluded, todayExam: todayExam, horizon: 0, warnings: [] };
    var horizon = Math.max.apply(null, subs.map(function (s) { return s.days; }));
    var daily = nonNeg(dailyHours, 4);
    var days = [];
    for (var d = 0; d < horizon; d++) {
      var active = subs.filter(function (s) { return s.days > d && s.left > 0.05; });
      if (!active.length) continue;
      var date = new Date(today.getTime() + d * 86400000);
      var blocks = [], hoursLeft = daily;
      /* 先按每科日均量分配（向考试日摊布），再补给最近考试科 */
      active.sort(function (a, b) { return a.days - b.days || a.mastery - b.mastery; });
      active.forEach(function (s) {
        var share = Math.min(s.left, Math.max(0.5, Math.round(s.perDay * 2) / 2), hoursLeft);
        share = Math.round(share * 2) / 2;
        if (share > 0) { blocks.push({ subject: s.name, hours: share, examDate: s.date, priority: (6 - s.mastery) * 2 + Math.max(0, 10 - s.days) }); s.left -= share; hoursLeft -= share; }
      });
      /* 临近考试（≤3天）且当日还有余量则追加 */
      active.forEach(function (s) {
        if (hoursLeft <= 0 || s.left <= 0.05 || s.days - d > 3) return;
        var extra = Math.min(s.left, hoursLeft);
        extra = Math.round(extra * 2) / 2;
        if (extra > 0) { var blk = blocks.find(function (b) { return b.subject === s.name; }); if (blk) blk.hours += extra; s.left -= extra; hoursLeft -= extra; }
      });
      if (blocks.length) days.push({ date: S.todayStr(date), blocks: blocks });
    }
    var warnings = [];
    var resultSubs = subs.map(function (s) {
      var allocated = s.need - s.left;
      if (s.left > 0.05) warnings.push(s.name + ' 还差 ' + s.left.toFixed(1) + 'h 未排入；需每日约 ' + (s.left / Math.max(1, s.days)).toFixed(1) + 'h 或提前开始');
      return { name: s.name, date: s.date, need: s.need, allocated: allocated, days: s.days };
    });
    return { days: days, subjects: resultSubs, excluded: excluded, todayExam: todayExam, horizon: horizon, warnings: warnings };
  }

  function decisionScore(criteria, weights, options) {
    var wsum = criteria.reduce(function (s, c) { return s + nonNeg(weights[c.id]); }, 0) || 1;
    return (options || []).map(function (o) {
      var total = 0, contrib = [];
      criteria.forEach(function (c) {
        var w = nonNeg(weights[c.id]) / wsum, raw = Math.max(1, Math.min(5, +((o.scores || {})[c.id] || 3)));
        var eff = c.negative ? (6 - raw) : raw, part = w * eff;
        total += part; contrib.push({ id: c.id, name: c.name, weight: w, raw: raw, eff: eff, part: part });
      });
      return { name: o.name, total: total, contrib: contrib };
    }).sort(function (a, b) { return b.total - a.total; });
  }

  /* 任务生成：滤除已过周次；总耗时纳入容量闸门 */
  function generateTasks(today) {
    today = today || new Date();
    var todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate()); /* 当天00:00，今天截止也算未过期 */
    var b = budget(today);
    var p = st().profile; if (!p) return { blocked: true, reason: '尚未建档', adjustments: [] };
    var out = [], existing = {};
    st().tasks.forEach(function (t) { existing[t.title] = true; });
    function push(t) { if (!existing[t.title]) { existing[t.title] = true; out.push(t); } }
    var start = S.parseDate(p.semesterStart);
    function weekDate(w) { return start ? S.todayStr(new Date(start.getTime() + (w - 1) * 7 * 86400000)) : null; }
    (D.checklists[p.grade] || []).forEach(function (item) {
      if (item.goal && item.goal !== p.goal) return;
      var due = weekDate(item.dueWeek);
      if (due && S.parseDate(due) && S.parseDate(due) < todayStart) return; /* 滤除已过周次 */
      push({ title: item.title, kind: item.goal === p.goal ? 'must' : item.kind, estHours: item.estHours, due: due, prereqs: [], sourceNote: '学期清单静态模板（编者整理，非校规）' });
    });
    st().rules.forEach(function (r) {
      if (r.status === 'pending') push({ title: '向' + (r.confirmWith || '主管部门') + '确认：' + r.item, kind: 'generated', estHours: 0.5, due: null, prereqs: [], ruleId: r.id, sourceNote: '规则待确认' });
      if (r.status === 'conflict') push({ title: '确认最新版：' + r.item + '（两版不一致）', kind: 'generated', estHours: 0.5, due: null, prereqs: [], ruleId: r.id, sourceNote: '规则冲突' });
      if (r.status === 'confirmed' && r.deadline && (r.materials || []).length) {
        var dl = S.parseDate(r.deadline);
        if (dl && dl >= todayStart) {
          var matDue = new Date(dl.getTime() - 2 * 86400000);
          if (matDue < todayStart) matDue = todayStart; /* 材料任务 due 不早于今天 */
          push({ title: '准备材料：' + r.item, kind: 'generated', estHours: Math.max(1, Math.round(r.materials.length * 0.75)), due: S.todayStr(matDue), prereqs: [], ruleId: r.id, sourceNote: '本校规则材料清单' });
        }
      }
    });
    st().events.forEach(function (ev) {
      var d = S.parseDate(ev.date); if (!d || d < todayStart) return; /* 今天截止的事件仍生成 */
      if (ev.type === 'exam') push({ title: '复习：' + ev.title, kind: 'generated', estHours: 8, due: S.todayStr(new Date(d.getTime() - 2 * 86400000)), prereqs: [], sourceNote: '考试事件' });
      if ((ev.type === 'application' || ev.type === 'deadline') && ev.prepHours) push({ title: '准备：' + ev.title, kind: 'generated', estHours: ev.prepHours, due: S.todayStr(new Date(d.getTime() - 86400000)), prereqs: [], ruleId: ev.ruleId || null, sourceNote: '材料准备提前量 ' + ev.prepHours + 'h' });
    });
    /* 容量闸门：现有计划 + 新任务摊到剩余周；方案含摊薄量 */
    var wr2 = Math.max(1, weeksRemaining(p, today) || 1);
    var newHours = out.reduce(function (s, t) { return s + nonNeg(t.estHours); }, 0);
    var weeklyAdd = newHours / wr2;
    var b2 = budget(today, weeklyAdd);
    if (b2 && (b2.planned + weeklyAdd > b2.available + 1e-9)) {
      return { blocked: true, reason: '时间容量不足：现有计划 ' + b2.planned.toFixed(1) + 'h/周 + 新任务摊薄 ' + weeklyAdd.toFixed(1) + 'h/周 > 可用 ' + b2.available.toFixed(1) + 'h/周', adjustments: b2.adjustments, newHours: newHours, weeklyAdd: weeklyAdd, budget: b2 };
    }
    return { blocked: false, tasks: out, budget: b2, weeklyAdd: weeklyAdd };
  }

  /* 租房扫描：否定判断（不收取/全额退还等不标风险） */
  var NEG = /不收取|全额退还|全额无息退还|据实结算|不得加收|无息退还|按期退还/;
  function rentalScan(text) {
    var sentences = (text || '').split(/[。；;\n]+/).map(function (s) { return s.trim(); }).filter(Boolean);
    var hits = [];
    D.rentalCards.forEach(function (card) {
      card.triggers.forEach(function (tr) {
        var isRe = tr.indexOf('regex:') === 0, re = null;
        if (isRe) { try { re = new RegExp(tr.slice(6)); } catch (e) { re = null; } }
        sentences.forEach(function (sen) {
          if (NEG.test(sen)) return; /* 否定/保障表述不标风险 */
          var match = isRe ? (re && re.test(sen)) : sen.indexOf(tr) >= 0;
          if (match && !hits.some(function (h) { return h.cardId === card.id && h.sentence === sen; })) hits.push({ cardId: card.id, cardName: card.name, trigger: tr, sentence: sen });
        });
      });
    });
    return hits;
  }

  function eligibility(rule, p) {
    return (rule.conditions || []).map(function (c) {
      var verdict = '待确认', reason = '需向' + (rule.confirmWith || '主管部门') + '核实';
      if (/无不及格|无挂科/.test(c)) {
        var cs = (p && p.gpaCourses) || [];
        if (cs.length) { var fail = cs.some(function (x) { return +x.score < 60; }); verdict = fail ? '不满足' : '满足'; reason = fail ? '存在预估<60分课程' : '已录课程预估均≥60（以正式成绩为准）'; }
      } else if (/排名|前\d+%/.test(c)) { verdict = '待确认'; reason = '档案未录专业排名，需教务系统查询'; }
      else if (/无处分/.test(c)) { verdict = '待确认'; reason = '档案未录处分状态，需学工系统核实'; }
      else if (/四级|CET4|425/.test(c)) { verdict = '待确认'; reason = '档案未录CET4成绩'; }
      return { text: c, verdict: verdict, reason: reason };
    });
  }

  /* 机会匹配：用剩余时间（可用−已计划）；超载不显示可容纳 */
  function opportunityMatch(opp, p, b) {
    var score = 0, reasons = [];
    if (p && opp.grades.indexOf(p.grade) >= 0) { score += 40; reasons.push('适合' + p.grade + '年级'); } else reasons.push('年级不符');
    if (p && p.goal && opp.tags.some(function (t) { return p.goal.indexOf(t) >= 0 || t.indexOf(p.goal) >= 0; })) { score += 25; reasons.push('与目标「' + p.goal + '」相关'); }
    var remaining = b ? Math.max(0, b.available - b.planned) : null;
    if (b && b.state === '超载') reasons.push('当前超载，剩余 0h，不可容纳');
    else if (remaining != null && remaining >= opp.hoursPerWeek) { score += 25; reasons.push('剩余 ' + remaining.toFixed(1) + 'h/周 可容纳 ' + opp.hoursPerWeek + 'h/周'); }
    else if (remaining != null) reasons.push('需 ' + opp.hoursPerWeek + 'h/周，剩余 ' + remaining.toFixed(1) + 'h/周 不足');
    var wr = p ? weeksRemaining(p) : null;
    if (wr != null && opp.prepWeeks <= wr + 8) { score += 10; reasons.push('准备周期 ' + opp.prepWeeks + ' 周可排入'); } else if (wr != null) reasons.push('准备周期 ' + opp.prepWeeks + ' 周，本学期剩余 ' + wr + ' 周不足');
    return { score: score, reasons: reasons };
  }

  function countdownText(dl) {
    if (!dl) return '无近期死线';
    if (dl.days <= 0) return dl.hours + ' 小时';
    return dl.days + ' 天';
  }

  return {
    toMin: toMin, fmtMin: fmtMin, pm: pm, dayName: dayName, nonNeg: nonNeg,
    currentWeek: currentWeek, weekOfDate: weekOfDate, weeksRemaining: weeksRemaining,
    courseMinutes: courseMinutes, weeklyCourseHours: weeklyCourseHours, freeBlocks: freeBlocks, conflicts: conflicts,
    budget: budget, applyAdjustment: applyAdjustment, nearestDeadline: nearestDeadline, countdownText: countdownText, creditProgress: creditProgress,
    gpaPoint: gpaPoint, weightedGpa: weightedGpa, whatIf: whatIf, comprehensive: comprehensive,
    examPlan: examPlan, decisionScore: decisionScore, generateTasks: generateTasks, rentalScan: rentalScan,
    eligibility: eligibility, opportunityMatch: opportunityMatch, courseActive: courseActive
  };
})();