/* 大学陪伴 · 确定性计算引擎：全部数字由本地代码算出，模型不参与计算 */
window.UC = window.UC || {};
UC.engine = (function () {
  var S = UC.store, D = UC.data;
  function st() { return S.state; }
  function toMin(t) { var m = /^(\d{1,2}):(\d{2})$/.exec(t || ''); return m ? (+m[1]) * 60 + (+m[2]) : null; }
  function pm() { return (st().settings && st().settings.periodMap) || D.periodMapDefault; }
  function dayName(d) { return ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][d === 7 ? 0 : d]; }

  function currentWeek(profile, today) {
    if (!profile || !profile.semesterStart) return null;
    var start = S.parseDate(profile.semesterStart); today = today || new Date();
    var days = Math.floor((today - start) / 86400000);
    if (days < 0) return 0;
    return Math.min(profile.semesterWeeks || 18, Math.floor(days / 7) + 1);
  }
  function weeksRemaining(profile, today) {
    if (!profile || !profile.semesterStart) return null;
    var start = S.parseDate(profile.semesterStart); today = today || new Date();
    var end = new Date(start.getTime() + (profile.semesterWeeks || 18) * 7 * 86400000);
    return Math.max(0, Math.ceil((end - today) / (7 * 86400000)));
  }
  function courseActive(ev, week) { return ev.type === 'course' && (!week || (ev.w1 <= week && week <= ev.w2)); }
  function courseMinutes(ev, map) {
    map = map || pm();
    var a = map[ev.p1 - 1], b = map[ev.p2 - 1];
    if (!a || !b) return 0;
    return Math.max(0, toMin(b.e) - toMin(a.s));
  }
  function weeklyCourseHours(week) {
    var map = pm(), total = 0;
    st().events.forEach(function (ev) { if (courseActive(ev, week)) total += courseMinutes(ev, map); });
    return total / 60;
  }

  /* ≥90 分钟整块空窗 */
  function freeBlocks(day, week, minMin) {
    minMin = minMin || 90; var map = pm();
    var dayStart = toMin(map[0].s), dayEnd = toMin(map[map.length - 1].e);
    var occ = [];
    st().events.forEach(function (ev) {
      if (courseActive(ev, week) && ev.day === day) {
        var a = map[ev.p1 - 1], b = map[ev.p2 - 1];
        if (a && b) occ.push([toMin(a.s), toMin(b.e)]);
      }
    });
    occ.sort(function (x, y) { return x[0] - y[0]; });
    var merged = [];
    occ.forEach(function (iv) {
      if (merged.length && iv[0] <= merged[merged.length - 1][1]) merged[merged.length - 1][1] = Math.max(merged[merged.length - 1][1], iv[1]);
      else merged.push(iv.slice());
    });
    var gaps = [], cur = dayStart;
    merged.forEach(function (iv) { if (iv[0] - cur >= minMin) gaps.push({ start: cur, end: iv[0], minutes: iv[0] - cur }); cur = Math.max(cur, iv[1]); });
    if (dayEnd - cur >= minMin) gaps.push({ start: cur, end: dayEnd, minutes: dayEnd - cur });
    return gaps.map(function (g) { return { start: fmtMin(g.start), end: fmtMin(g.end), minutes: g.minutes }; });
  }
  function fmtMin(m) { return Math.floor(m / 60) + ':' + ('0' + (m % 60)).slice(-2); }

  /* 冲突：课程×课程（同星期、节次重叠、周次相交）；单次事件×课程 */
  function conflicts(week) {
    var map = pm(), evs = st().events, out = [];
    var courses = evs.filter(function (e) { return courseActive(e, week); });
    for (var i = 0; i < courses.length; i++) for (var j = i + 1; j < courses.length; j++) {
      var a = courses[i], b = courses[j];
      if (a.day !== b.day) continue;
      if (a.p1 <= b.p2 && b.p1 <= a.p2 && a.w1 <= b.w2 && b.w1 <= a.w2) {
        out.push({ kind: 'course', a: a.title, b: b.title, day: a.day, detail: dayName(a.day) + ' 第' + Math.max(a.p1, b.p1) + '–' + Math.min(a.p2, b.p2) + '节', ids: [a.id, b.id] });
      }
    }
    evs.forEach(function (ev) {
      if (ev.type === 'course' || !ev.date) return;
      var d = S.parseDate(ev.date); if (!d) return;
      var wd = d.getDay() === 0 ? 7 : d.getDay();
      var t0 = toMin(ev.time || '00:00'), t1 = t0 + (ev.durationMin || 60);
      courses.forEach(function (c) {
        if (c.day !== wd) return;
        var a = map[c.p1 - 1], b = map[c.p2 - 1]; if (!a || !b) return;
        if (t0 < toMin(b.e) && toMin(a.s) < t1) out.push({ kind: 'event', a: ev.title, b: c.title, day: wd, detail: ev.date + ' ' + (ev.time || '') + ' 与 ' + dayName(wd) + ' 第' + c.p1 + '–' + c.p2 + '节', ids: [ev.id, c.id] });
      });
    });
    return out;
  }

  /* 时间预算三态 */
  function budget(today) {
    var p = st().profile;
    if (!p) return null;
    var week = currentWeek(p, today);
    var total = 168, sleep = (p.sleepHours || 7) * 7, course = weeklyCourseHours(week),
      fixed = (p.fixedTasks || []).reduce(function (s, f) { return s + (+f.hoursPerWeek || 0); }, 0),
      life = p.lifeHours == null ? 21 : +p.lifeHours;
    var available = Math.max(0, total - sleep - course - fixed - life);
    var planned = (p.targets || []).reduce(function (s, t) { return s + (+t.hoursPerWeek || 0); }, 0);
    var util = available > 0 ? planned / available : (planned > 0 ? Infinity : 0);
    var state = util > 1 ? '超载' : (util > 0.8 ? '接近上限' : '充足');
    var adjustments = [];
    if (state === '超载') {
      var scale = available / planned;
      adjustments.push({ id: 'reduce', name: '降投入', desc: '各目标按 ' + Math.round(scale * 100) + '% 压缩至合计 ' + available.toFixed(1) + 'h/周', targets: (p.targets || []).map(function (t) { return { name: t.name, from: t.hoursPerWeek, to: Math.round(t.hoursPerWeek * scale * 10) / 10 }; }) });
      var sorted = (p.targets || []).slice().sort(function (a, b) { return (b.priority || 9) - (a.priority || 9); });
      var drop = [], sum = planned;
      for (var i = 0; i < sorted.length && sum > available; i++) { drop.push(sorted[i]); sum -= sorted[i].hoursPerWeek; }
      adjustments.push({ id: 'defer', name: '暂缓目标', desc: '暂缓优先级最低的 ' + drop.length + ' 项（' + drop.map(function (d) { return d.name; }).join('、') + '），释放 ' + (planned - sum).toFixed(1) + 'h/周', drop: drop.map(function (d) { return d.name; }) });
      var wr = weeksRemaining(p, today) || 1;
      var totalNeed = planned * wr, needWeeks = available > 0 ? Math.ceil(totalNeed / available) : Infinity;
      adjustments.push({ id: 'extend', name: '延长周期', desc: '总投入 ' + totalNeed.toFixed(0) + 'h 需 ' + needWeeks + ' 周完成，比本学期剩余 ' + wr + ' 周多 ' + Math.max(0, needWeeks - wr) + ' 周（跨学期或假期补）', extraWeeks: Math.max(0, needWeeks - wr) });
    }
    return { total: total, sleep: sleep, course: course, fixed: fixed, life: life, available: available, planned: planned, util: util, state: state, week: week, adjustments: adjustments };
  }

  function nearestDeadline(today) {
    today = today || new Date(); var t0 = today.getTime(), best = null;
    function consider(title, dateStr, timeStr, kind) {
      var d = S.parseDate(dateStr); if (!d) return;
      if (timeStr) { var m = toMin(timeStr); d.setHours(Math.floor(m / 60), m % 60); } else d.setHours(23, 59);
      var diff = d.getTime() - t0; if (diff < 0) return;
      if (!best || diff < best.diff) best = { title: title, date: dateStr, time: timeStr || null, kind: kind, diff: diff, days: Math.floor(diff / 86400000), hours: Math.floor(diff / 3600000) };
    }
    st().events.forEach(function (e) { if (e.date && e.type !== 'course') consider(e.title, e.date, e.time, e.type); });
    st().tasks.forEach(function (t) { if (t.status !== 'done' && t.due) consider(t.title, t.due, null, 'task'); });
    st().rules.forEach(function (r) { if (r.deadline) consider('规则截止：' + r.item, r.deadline, null, 'rule'); });
    return best;
  }

  function creditProgress(p) {
    p = p || st().profile; if (!p) return null;
    var req = p.creditsRequired || {}, earn = p.creditsEarned || {}, rows = [], tr = 0, te = 0;
    Object.keys(req).forEach(function (k) {
      var r = +req[k] || 0, e = +earn[k] || 0, gap = Math.max(0, r - e);
      var core = /必修|核心|基础|实践/.test(k);
      var light = gap <= 0 ? 'green' : (core || gap >= 6 ? 'red' : 'yellow');
      rows.push({ cat: k, required: r, earned: e, gap: gap, light: light }); tr += r; te += e;
    });
    return { rows: rows, totalRequired: tr, totalEarned: te, totalGap: Math.max(0, tr - te) };
  }

  function gpaPoint(score, scale) {
    score = +score; if (isNaN(score) || score < 60) return 0;
    if (scale === 'pku4') return Math.max(0, Math.min(4, 4 - 3 * Math.pow(100 - score, 2) / 1600));
    if (scale === 'five') return Math.max(0, (score - 50) / 10);
    return Math.min(4, Math.max(0, (score - 60) / 10 + 1));
  }
  function weightedGpa(courses, scale) {
    var sc = 0, sp = 0;
    (courses || []).forEach(function (c) { var cr = +c.credit || 0; sc += cr; sp += gpaPoint(c.score, scale) * cr; });
    return sc > 0 ? sp / sc : 0;
  }
  function scoreForPoint(target, scale) {
    for (var s = 60; s <= 100; s += 0.5) if (gpaPoint(s, scale) >= target - 1e-9) return s;
    return null;
  }
  function whatIf(courses, scale, line) {
    var gpa = weightedGpa(courses, scale), totalCredit = (courses || []).reduce(function (s, c) { return s + (+c.credit || 0); }, 0);
    var rows = (courses || []).map(function (c) {
      var cur = gpaPoint(c.score, scale), up = gpaPoint(Math.min(100, +c.score + 5), scale);
      var delta5 = totalCredit > 0 ? (up - cur) * (+c.credit || 0) / totalCredit : 0;
      var aloneTarget = null;
      if (line != null && gpa < line && totalCredit > 0) {
        var needPoint = cur + (line - gpa) * totalCredit / (+c.credit || 1);
        aloneTarget = scoreForPoint(needPoint, scale);
      }
      return { name: c.name, credit: +c.credit || 0, score: +c.score, point: cur, delta5: delta5, aloneTarget: aloneTarget };
    }).sort(function (a, b) { return b.delta5 - a.delta5; });
    return { gpa: gpa, totalCredit: totalCredit, rows: rows, gap: line != null ? Math.max(0, line - gpa) : null, scale: scale };
  }
  function comprehensive(p) {
    p = p || st().profile;
    if (!p || !p.comprehensive || !p.comprehensive.pasted || !p.comprehensive.weights) return null;
    var w = p.comprehensive.weights, sc = p.comprehensive.scores || {}, sum = 0, wsum = 0, parts = [];
    Object.keys(w).forEach(function (k) { var wt = +w[k] || 0, v = +sc[k] || 0; sum += wt * v; wsum += wt; parts.push({ name: k, weight: wt, score: v, contrib: wt * v }); });
    return { total: wsum > 0 ? sum / wsum : 0, parts: parts, weightSum: wsum };
  }

  /* 考试周作战室 */
  function examPlan(subjects, dailyHours, today) {
    today = today || new Date(); today = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    var subs = (subjects || []).map(function (s) {
      var d = S.parseDate(s.date); var days = d ? Math.max(1, Math.ceil((d - today) / 86400000)) : 7;
      var need = (6 - (+s.mastery || 3)) * 4;
      return { name: s.name, date: s.date, days: days, mastery: +s.mastery || 3, need: need, perDay: need / days, left: need };
    }).sort(function (a, b) { return a.days - b.days || a.mastery - b.mastery; });
    if (!subs.length) return { days: [], subjects: [] };
    var horizon = Math.max.apply(null, subs.map(function (s) { return s.days; }));
    var days = [];
    for (var d = 1; d <= horizon; d++) {
      var active = subs.filter(function (s) { return s.days >= d && s.left > 0.05; });
      if (!active.length) continue;
      var wsum = active.reduce(function (a, s) { return a + s.perDay; }, 0);
      var date = new Date(today.getTime() + d * 86400000);
      var blocks = [], hoursLeft = +dailyHours || 4;
      active.sort(function (a, b) { return a.days - b.days || a.mastery - b.mastery; }).forEach(function (s) {
        var share = Math.min(s.left, hoursLeft * (s.perDay / wsum));
        share = Math.round(share * 2) / 2;
        if (share > 0) { blocks.push({ subject: s.name, hours: share, examDate: s.date, priority: (6 - s.mastery) * 2 + Math.max(0, 10 - s.days) }); s.left -= share; hoursLeft -= share; }
      });
      if (blocks.length) days.push({ date: S.todayStr(date), blocks: blocks });
    }
    return { days: days, subjects: subs.map(function (s) { return { name: s.name, date: s.date, need: s.need, allocated: s.need - s.left, days: s.days }; }), horizon: horizon };
  }

  /* 决策表：负向准则取 6-score；权重归一 */
  function decisionScore(criteria, weights, options) {
    var wsum = criteria.reduce(function (s, c) { return s + (+weights[c.id] || 0); }, 0) || 1;
    return (options || []).map(function (o) {
      var total = 0, contrib = [];
      criteria.forEach(function (c) {
        var w = (+weights[c.id] || 0) / wsum, raw = +((o.scores || {})[c.id] || 3);
        var eff = c.negative ? (6 - raw) : raw, part = w * eff;
        total += part; contrib.push({ id: c.id, name: c.name, weight: w, raw: raw, eff: eff, part: part });
      });
      return { name: o.name, total: total, contrib: contrib };
    }).sort(function (a, b) { return b.total - a.total; });
  }

  /* 任务生成（容量闸门：超载拒绝） */
  function generateTasks(today) {
    var b = budget(today);
    if (b && b.state === '超载') return { blocked: true, reason: '时间预算超载（' + b.planned.toFixed(1) + 'h 计划 / ' + b.available.toFixed(1) + 'h 可用）', adjustments: b.adjustments };
    var p = st().profile; if (!p) return { blocked: true, reason: '尚未建档', adjustments: [] };
    var out = [], existing = {};
    st().tasks.forEach(function (t) { existing[t.title] = true; });
    function push(t) { if (!existing[t.title]) { existing[t.title] = true; out.push(t); } }
    var start = S.parseDate(p.semesterStart);
    function weekDate(w) { return start ? S.todayStr(new Date(start.getTime() + (w - 1) * 7 * 86400000)) : null; }
    (D.checklists[p.grade] || []).forEach(function (item) {
      if (item.goal && item.goal !== p.goal) return;
      push({ title: item.title, kind: item.goal === p.goal ? 'must' : item.kind, estHours: item.estHours, due: weekDate(item.dueWeek), prereqs: [], sourceNote: '学期清单静态模板（编者整理，非校规）' });
    });
    st().rules.forEach(function (r) {
      if (r.status === 'pending') push({ title: '向' + (r.confirmWith || '主管部门') + '确认：' + r.item, kind: 'generated', estHours: 0.5, due: null, prereqs: [], ruleId: r.id, sourceNote: '规则待确认' });
      if (r.status === 'conflict') push({ title: '确认最新版：' + r.item + '（两版不一致）', kind: 'generated', estHours: 0.5, due: null, prereqs: [], ruleId: r.id, sourceNote: '规则冲突' });
      if (r.status === 'confirmed' && r.deadline && (r.materials || []).length) {
        var dl = S.parseDate(r.deadline);
        push({ title: '准备材料：' + r.item, kind: 'generated', estHours: Math.max(1, Math.round(r.materials.length * 0.75)), due: dl ? S.todayStr(new Date(dl.getTime() - 2 * 86400000)) : null, prereqs: [], ruleId: r.id, sourceNote: '本校规则材料清单' });
      }
    });
    st().events.forEach(function (ev) {
      var d = S.parseDate(ev.date); if (!d) return;
      if (ev.type === 'exam') push({ title: '复习：' + ev.title, kind: 'generated', estHours: 8, due: S.todayStr(new Date(d.getTime() - 2 * 86400000)), prereqs: [], sourceNote: '考试事件' });
      if ((ev.type === 'application' || ev.type === 'deadline') && ev.prepHours) push({ title: '准备：' + ev.title, kind: 'generated', estHours: ev.prepHours, due: S.todayStr(new Date(d.getTime() - 86400000)), prereqs: [], ruleId: ev.ruleId || null, sourceNote: '材料准备提前量 ' + ev.prepHours + 'h' });
    });
    return { blocked: false, tasks: out, budget: b };
  }

  /* 租房条款扫描 */
  function rentalScan(text) {
    var sentences = (text || '').split(/[。；;\n]+/).map(function (s) { return s.trim(); }).filter(Boolean);
    var hits = [];
    D.rentalCards.forEach(function (card) {
      card.triggers.forEach(function (tr) {
        var isRe = tr.indexOf('regex:') === 0, re = null;
        if (isRe) { try { re = new RegExp(tr.slice(6)); } catch (e) { re = null; } }
        sentences.forEach(function (sen) {
          var match = isRe ? (re && re.test(sen)) : sen.indexOf(tr) >= 0;
          if (match && !hits.some(function (h) { return h.cardId === card.id && h.sentence === sen; })) hits.push({ cardId: card.id, cardName: card.name, trigger: tr, sentence: sen });
        });
      });
    });
    return hits;
  }

  /* 奖学金资格判断（按档案筛） */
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

  /* 机会匹配 */
  function opportunityMatch(opp, p, b) {
    var score = 0, reasons = [];
    if (p && opp.grades.indexOf(p.grade) >= 0) { score += 40; reasons.push('适合' + p.grade + '年级'); } else reasons.push('年级不符');
    if (p && p.goal && opp.tags.some(function (t) { return p.goal.indexOf(t) >= 0 || t.indexOf(p.goal) >= 0; })) { score += 25; reasons.push('与目标「' + p.goal + '」相关'); }
    if (b && b.available >= opp.hoursPerWeek) { score += 25; reasons.push('时间预算可容纳 ' + opp.hoursPerWeek + 'h/周'); } else if (b) reasons.push('需 ' + opp.hoursPerWeek + 'h/周，超出当前可用');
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
    toMin: toMin, fmtMin: fmtMin, pm: pm, dayName: dayName, currentWeek: currentWeek, weeksRemaining: weeksRemaining,
    courseMinutes: courseMinutes, weeklyCourseHours: weeklyCourseHours, freeBlocks: freeBlocks, conflicts: conflicts,
    budget: budget, nearestDeadline: nearestDeadline, countdownText: countdownText, creditProgress: creditProgress,
    gpaPoint: gpaPoint, weightedGpa: weightedGpa, whatIf: whatIf, comprehensive: comprehensive,
    examPlan: examPlan, decisionScore: decisionScore, generateTasks: generateTasks, rentalScan: rentalScan,
    eligibility: eligibility, opportunityMatch: opportunityMatch, courseActive: courseActive
  };
})();