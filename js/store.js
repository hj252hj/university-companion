/* 大学陪伴 · 存储层：localStorage 持久化 + 五类对象 + 演示档案
   安全：parseDate 回读校验；导入完整 schema 校验；版本不匹配先备份再重建；导出剔除 API key。 */
window.UC = window.UC || {};
UC.store = (function () {
  var KEY = 'uc_state_v1';
  var CACHE_KEY = 'uc_model_cache', USAGE_KEY = 'uc_model_usage';
  var state = null;

  function uid(p) { return (p || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7); }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function todayStr(d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function daysInMonth(y, m) { return new Date(y, m, 0).getDate(); }
  /* 回读校验：解析出的年月日必须与输入一致，否则非法（拒绝 2026-02-30 之类滚动补猜） */
  function parseDate(s) {
    if (typeof s !== 'string') return null;
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
    if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3];
    if (mo < 1 || mo > 12 || d < 1 || d > daysInMonth(y, mo)) return null;
    var dt = new Date(y, mo - 1, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
    return dt;
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function defaultState() {
    return {
      version: 1,
      profile: null,
      events: [], tasks: [], rules: [],
      sources: clone(UC.data.nationalSources),
      settings: { periodMap: clone(UC.data.periodMapDefault), apiKey: '', model: 'qwen-plus', useModel: false, dailyCap: 30 },
      meta: { createdAt: todayStr(), demoLoaded: false, lastSave: null }
    };
  }
  function mergeNational(st) {
    UC.data.nationalSources.forEach(function (ns) {
      if (!st.sources.some(function (s) { return s.id === ns.id; })) st.sources.push(clone(ns));
    });
    return st;
  }

  /* 归一化：字段超范围做 clamp/置 null，不清档；返回修正说明 */
  function normalizeState(st) {
    var notes = [];
    function clampNum(obj, key, rangeName) {
      if (!obj || obj[key] == null) return;
      var v = +obj[key], r = RANGES[rangeName];
      if (!r) return;
      if (isNaN(v)) { delete obj[key]; notes.push(key + ' 非数值已移除'); return; }
      var c = Math.max(r[0], Math.min(r[1], v));
      if (c !== v) { obj[key] = c; notes.push(key + ' ' + v + '→' + c); }
    }
    var p = st.profile;
    if (p) {
      if (p.semesterStart === '') p.semesterStart = null;
      ['sleepHours', 'lifeHours', 'semesterWeeks', 'grade', 'scholarshipLine', 'baoyanLine'].forEach(function (k) { clampNum(p, k, k); });
      /* 内部结构守卫：数组/对象损坏时重置为空结构并记录，不整档清空 */
      ['targets', 'fixedTasks', 'gpaCourses'].forEach(function (k) {
        if (p[k] != null && !Array.isArray(p[k])) { p[k] = []; notes.push('profile.' + k + ' 非数组，已重置为空数组'); }
      });
      ['creditsRequired', 'creditsEarned'].forEach(function (k) {
        if (p[k] != null && (typeof p[k] !== 'object' || Array.isArray(p[k]))) { p[k] = {}; notes.push('profile.' + k + ' 非对象，已重置为空对象'); }
      });
      if (p.comprehensive != null && (typeof p.comprehensive !== 'object' || Array.isArray(p.comprehensive))) {
        p.comprehensive = { pasted: false, weights: null, scores: null }; notes.push('profile.comprehensive 非对象，已重置');
      }
      (Array.isArray(p.targets) ? p.targets : []).forEach(function (t) { clampNum(t, 'hoursPerWeek', 'hoursPerWeek'); });
      (Array.isArray(p.fixedTasks) ? p.fixedTasks : []).forEach(function (t) { clampNum(t, 'hoursPerWeek', 'hoursPerWeek'); });
      (Array.isArray(p.gpaCourses) ? p.gpaCourses : []).forEach(function (c) { clampNum(c, 'credit', 'credit'); clampNum(c, 'score', 'score'); });
      if (p.comprehensive) {
        if (p.comprehensive.weights != null && (typeof p.comprehensive.weights !== 'object' || Array.isArray(p.comprehensive.weights))) { p.comprehensive.weights = null; p.comprehensive.pasted = false; notes.push('comprehensive.weights 非对象，已重置'); }
        if (p.comprehensive.scores != null && (typeof p.comprehensive.scores !== 'object' || Array.isArray(p.comprehensive.scores))) { p.comprehensive.scores = {}; notes.push('comprehensive.scores 非对象，已重置为空对象'); }
        if (p.comprehensive.weights) Object.keys(p.comprehensive.weights).forEach(function (k) { clampNum(p.comprehensive.weights, k, 'comprehensive'); });
        if (p.comprehensive.scores) Object.keys(p.comprehensive.scores).forEach(function (k) { clampNum(p.comprehensive.scores, k, 'comprehensive'); });
      }
    }
    if (st.settings) clampNum(st.settings, 'dailyCap', 'dailyCap');
    return notes;
  }

  function backupRaw(raw, reason) {
    try { localStorage.setItem('uc_state_backup_' + Date.now(), raw); } catch (e) {}
    return reason;
  }

  function load() {
    var raw = null, err = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { err = String(e); }
    if (raw) {
      try {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.version === 1 && Array.isArray(parsed.events) && Array.isArray(parsed.tasks) && Array.isArray(parsed.rules) && Array.isArray(parsed.sources)) {
          state = mergeNational(parsed);
          var fixes = normalizeState(state); /* 超范围归一化，不整档清空 */
          if (fixes.length) err = '已归一化修正超范围字段：' + fixes.slice(0, 5).join('；');
        } else {
          err = backupRaw(raw, '结构损坏（版本/类型/JSON），已备份旧数据（uc_state_backup_*）并重建');
          state = defaultState();
        }
      } catch (e) {
        err = backupRaw(raw, '解析失败，已备份旧数据并重建：' + e);
        state = defaultState();
      }
    } else { state = defaultState(); }
    state.settings = Object.assign(defaultState().settings, state.settings || {});
    if (state.settings.dailyCap == null || isNaN(+state.settings.dailyCap)) state.settings.dailyCap = 30; else state.settings.dailyCap = +state.settings.dailyCap; /* 0 保留不吞 */
    state.meta = state.meta || defaultState().meta;
    return { state: state, error: err };
  }

  function save() {
    state.meta.lastSave = new Date().toISOString();
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { if (UC.ui) UC.ui.toast('保存失败：' + e + '（本地存储不可用，建议走 ZIP 路线）', 'err'); return false; }
    if (UC.app && UC.app.refresh) UC.app.refresh();
    return true;
  }

  function persistenceCheck() {
    var k = 'uc_probe_' + Date.now(), v = 'persist-' + Math.random().toString(36).slice(2);
    try {
      localStorage.setItem(k, v);
      var back = localStorage.getItem(k);
      localStorage.removeItem(k);
      var main = localStorage.getItem(KEY);
      return { ok: back === v, roundtrip: back === v, mainStored: !!main, error: back === v ? null : '读回不一致' };
    } catch (e) { return { ok: false, roundtrip: false, mainStored: false, error: String(e) }; }
  }

  function mutate(fn) { fn(state); return save(); }
  /* 统一提交入口：修改→保存→成功才提示；失败仅 save 内部报错 */
  function commit(fn, okMsg) {
    var ok = mutate(fn);
    if (ok && okMsg && UC.ui) UC.ui.toast(okMsg, 'ok');
    return ok;
  }

  function loadDemo() {
    var d = UC.data.buildDemo ? UC.data.buildDemo() : clone(UC.data.demo);
    state.profile = d.profile;
    state.events = d.events;
    state.tasks = d.tasks;
    state.rules = d.rules;
    /* 清理旧的个人化状态与自定义来源，仅保留国家来源+演示来源 */
    state.decision = null; state.examSubjects = null; state.examDaily = null;
    state.sources = clone(UC.data.nationalSources);
    d.sources.forEach(function (s) { state.sources.push(s); });
    state.meta.demoLoaded = true;
    return save();
  }

  function clearAll() {
    try { localStorage.removeItem(KEY); localStorage.removeItem(CACHE_KEY); localStorage.removeItem(USAGE_KEY); } catch (e) {}
    state = defaultState();
    return save();
  }

  /* 导出剔除 API key */
  function exportJSON() {
    var copy = clone(state);
    if (copy.settings) copy.settings.apiKey = '';
    return JSON.stringify(copy, null, 2);
  }

  /* 导入完整 schema 校验 */
  /* 数值合法范围单一事实源：UI 保存与 validateImport 共用 */
  var RANGES = {
    sleepHours: [0, 24], lifeHours: [0, 168], semesterWeeks: [1, 30], grade: [1, 4],
    hoursPerWeek: [0, 168], scholarshipLine: [0, 5], baoyanLine: [0, 5],
    credit: [0, 30], score: [0, 100], comprehensive: [0, 200], /* 综测加分可超100 */
    dailyCap: [0, 1000], examDaily: [0.5, 24], mastery: [1, 5], estHours: [0, 1000], weight: [0, 100]
  };
  function inRange(name, v) { var r = RANGES[name]; return r ? num(v, r[0], r[1]) : true; }
  function isDate(s) { return s === null || s === '' || parseDate(s) !== null; } /* 空串归一化为 null */
  function isTime(s) { return s === null || /^([01]\d|2[0-3]):[0-5]\d$/.test(s); }
  function num(v, min, max) { return typeof v === 'number' && isFinite(v) && v >= min && (max == null || v <= max); }
  function str(v) { return typeof v === 'string'; }
  function idOk(v) { return str(v) && /^[A-Za-z0-9_\-:.]{1,64}$/.test(v); }
  function validateImport(o) {
    var errs = [];
    if (!o || typeof o !== 'object') return ['不是对象'];
    if (o.version !== 1) errs.push('version 必须为 1');
    if (!Array.isArray(o.events) || !Array.isArray(o.tasks) || !Array.isArray(o.rules) || !Array.isArray(o.sources)) errs.push('events/tasks/rules/sources 必须为数组');
    if (o.profile !== null && o.profile !== undefined) {
      var p = o.profile;
      if (typeof p !== 'object') errs.push('profile 类型非法');
      else {
        if (p.grade != null && !num(p.grade, 1, 4)) errs.push('grade 应 1–4');
        if (p.semesterStart != null && !isDate(p.semesterStart)) errs.push('semesterStart 非法日期');
        if (p.semesterWeeks != null && !inRange('semesterWeeks', p.semesterWeeks)) errs.push('semesterWeeks 应 1–30');
        if (p.sleepHours != null && !inRange('sleepHours', p.sleepHours)) errs.push('sleepHours 应 0–24');
        if (p.lifeHours != null && !inRange('lifeHours', p.lifeHours)) errs.push('lifeHours 应 0–168');
        if (p.targets != null && !Array.isArray(p.targets)) errs.push('targets 应为数组');
        if (p.fixedTasks != null && !Array.isArray(p.fixedTasks)) errs.push('fixedTasks 应为数组');
        if (p.gpaCourses != null && !Array.isArray(p.gpaCourses)) errs.push('gpaCourses 应为数组');
        (Array.isArray(p.targets) ? p.targets : []).forEach(function (t, i) { if (!idOk(t.id)) errs.push('targets[' + i + '].id 非法'); if (!inRange('hoursPerWeek', t.hoursPerWeek)) errs.push('targets[' + i + '].hoursPerWeek 应 0–168'); });
        (Array.isArray(p.fixedTasks) ? p.fixedTasks : []).forEach(function (t, i) { if (!inRange('hoursPerWeek', t.hoursPerWeek)) errs.push('fixedTasks[' + i + '].hoursPerWeek 应 0–168'); });
        if (p.gpaScale && ['standard4', 'pku4', 'five'].indexOf(p.gpaScale) < 0) errs.push('gpaScale 非法');
        if (p.scholarshipLine != null && !inRange('scholarshipLine', p.scholarshipLine)) errs.push('scholarshipLine 应 0–5');
        if (p.baoyanLine != null && !inRange('baoyanLine', p.baoyanLine)) errs.push('baoyanLine 应 0–5');
        ['school', 'college', 'major', 'goal'].forEach(function (k) { if (p[k] != null && typeof p[k] !== 'string') errs.push('profile.' + k + ' 应为字符串'); });
        if (p.comprehensive != null && typeof p.comprehensive === 'object') {
          if (p.comprehensive.weights != null && typeof p.comprehensive.weights === 'object') Object.keys(p.comprehensive.weights).forEach(function (k) { if (!inRange('comprehensive', p.comprehensive.weights[k])) errs.push('comprehensive.weights.' + k + ' 应 0–200'); });
          if (p.comprehensive.scores != null && typeof p.comprehensive.scores === 'object') Object.keys(p.comprehensive.scores).forEach(function (k) { if (!inRange('comprehensive', p.comprehensive.scores[k])) errs.push('comprehensive.scores.' + k + ' 应 0–200'); });
        }
        (Array.isArray(p.gpaCourses) ? p.gpaCourses : []).forEach(function (c, i) { if (!inRange('credit', c.credit)) errs.push('gpaCourses[' + i + '].credit 应 0–30'); if (!inRange('score', c.score)) errs.push('gpaCourses[' + i + '].score 应 0–100'); });
      }
    }
    (o.events || []).forEach(function (e, i) {
      if (!idOk(e.id)) errs.push('events[' + i + '].id 非法');
      if (['course', 'exam', 'deadline', 'application'].indexOf(e.type) < 0) errs.push('events[' + i + '].type 非法');
      if (!str(e.title)) errs.push('events[' + i + '].title 应为字符串');
      if (e.type === 'course') {
        if (!num(e.day, 1, 7) || !num(e.p1, 1, 14) || !num(e.p2, 1, 14) || e.p1 > e.p2) errs.push('events[' + i + '] 课程星期/节次非法');
        if (!num(e.w1, 1, 60) || !num(e.w2, 1, 60) || e.w1 > e.w2) errs.push('events[' + i + '] 周次非法');
      } else {
        if (!isDate(e.date)) errs.push('events[' + i + '].date 非法');
        if (e.time != null && !isTime(e.time)) errs.push('events[' + i + '].time 应 HH:MM');
      }
    });
    (o.tasks || []).forEach(function (t, i) {
      if (!idOk(t.id)) errs.push('tasks[' + i + '].id 非法');
      if (['todo', 'done', 'deferred'].indexOf(t.status) < 0) errs.push('tasks[' + i + '].status 非法');
      if (['must', 'suggest', 'generated'].indexOf(t.kind) < 0) errs.push('tasks[' + i + '].kind 非法');
      if (t.due != null && !isDate(t.due)) errs.push('tasks[' + i + '].due 非法');
      if (!num(t.estHours, 0, 1000)) errs.push('tasks[' + i + '].estHours 应 0–1000');
    });
    (o.rules || []).forEach(function (r, i) {
      if (!idOk(r.id)) errs.push('rules[' + i + '].id 非法');
      if (['confirmed', 'national', 'pending', 'conflict'].indexOf(r.status) < 0) errs.push('rules[' + i + '].status 非法');
      if (['high', 'medium', 'low'].indexOf(r.confidence) < 0) errs.push('rules[' + i + '].confidence 非法');
      if (r.deadline != null && !isDate(r.deadline)) errs.push('rules[' + i + '].deadline 非法');
      if (!Array.isArray(r.conditions) || !Array.isArray(r.materials)) errs.push('rules[' + i + '] conditions/materials 应为数组');
    });
    (o.sources || []).forEach(function (s, i) {
      if (!idOk(s.id)) errs.push('sources[' + i + '].id 非法');
      if (['A', 'B', 'C', 'D', 'U'].indexOf(s.grade) < 0) errs.push('sources[' + i + '].grade 非法');
      if (['national', 'school', 'experience'].indexOf(s.kind) < 0) errs.push('sources[' + i + '].kind 非法');
      if (s.url != null && !/^https?:\/\//.test(s.url)) errs.push('sources[' + i + '].url 仅允许 http/https');
    });
    if (o.settings) {
      if (o.settings.dailyCap != null && !num(o.settings.dailyCap, 0, 1000)) errs.push('settings.dailyCap 应 0–1000');
      if (o.settings.periodMap) {
        if (!Array.isArray(o.settings.periodMap)) errs.push('periodMap 应为数组');
        else o.settings.periodMap.forEach(function (pm, i) { if (!num(pm.p, 1, 14) || pm.p !== i + 1 || !isTime(pm.s) || !isTime(pm.e)) errs.push('periodMap[' + i + '] 非法或顺序不连续'); });
      }
    }
    /* 考试周/决策表等扩展状态：schema 校验，防导入 XSS 向量 */
    if (o.examSubjects != null) {
      if (!Array.isArray(o.examSubjects)) errs.push('examSubjects 应为数组');
      else o.examSubjects.forEach(function (s, i) {
        if (!str(s.name)) errs.push('examSubjects[' + i + '].name 应为字符串');
        if (!isDate(s.date)) errs.push('examSubjects[' + i + '].date 非法');
        if (!num(s.mastery, 1, 5)) errs.push('examSubjects[' + i + '].mastery 应 1–5');
      });
    }
    if (o.examDaily != null && !num(o.examDaily, 0, 24)) errs.push('examDaily 应 0–24');
    if (o.decision != null) {
      if (typeof o.decision !== 'object') errs.push('decision 类型非法');
      else {
        if (o.decision.weights != null) {
          if (typeof o.decision.weights !== 'object') errs.push('decision.weights 类型非法');
          else Object.keys(o.decision.weights).forEach(function (k) { if (!num(o.decision.weights[k], 0, 100)) errs.push('decision.weights.' + k + ' 应 0–100'); });
        }
        if (o.decision.options != null) {
          if (!Array.isArray(o.decision.options)) errs.push('decision.options 应为数组');
          else o.decision.options.forEach(function (opt, i) {
            if (!str(opt.name)) errs.push('decision.options[' + i + '].name 应为字符串');
            if (opt.scores != null && typeof opt.scores === 'object') Object.keys(opt.scores).forEach(function (k) { if (!num(opt.scores[k], 1, 5)) errs.push('decision.options[' + i + '].scores.' + k + ' 应 1–5'); });
          });
        }
      }
    }
    return errs;
  }
  function importJSON(text) {
    var parsed = JSON.parse(text);
    var errs = validateImport(parsed);
    if (errs.length) throw new Error('备份校验失败：' + errs.slice(0, 6).join('；'));
    state = mergeNational(parsed);
    state.settings = Object.assign(defaultState().settings, state.settings || {});
    if (state.settings.dailyCap == null || isNaN(+state.settings.dailyCap)) state.settings.dailyCap = 30; else state.settings.dailyCap = +state.settings.dailyCap;
    state.meta = Object.assign(defaultState().meta, state.meta || {});
    state.settings.apiKey = ''; /* 导入不携带 key */
    /* decision 归一化 */
    if (state.decision) { state.decision.weights = state.decision.weights || {}; state.decision.options = Array.isArray(state.decision.options) ? state.decision.options : []; }
    save();
  }

  function getSource(id) {
    if (!id) return null;
    return state.sources.find(function (s) { return s.id === id; }) ||
      UC.data.nationalSources.find(function (s) { return s.id === id; }) || null;
  }
  function getRule(id) { return state.rules.find(function (r) { return r.id === id; }) || null; }
  function addSource(s) {
    /* 同标题+同原文片段视为同一来源，复用不重复建卡 */
    var dup = state.sources.find(function (x) { return x.title === s.title && (x.excerpt || '') === (s.excerpt || ''); });
    if (dup) return dup;
    if (!s.id) s.id = uid('src');
    if (!state.sources.some(function (x) { return x.id === s.id; })) state.sources.push(s);
    return s;
  }
  function addRule(r) { if (!r.id) r.id = uid('rule'); r.createdAt = r.createdAt || todayStr(); state.rules.push(r); return r; }
  function addEvent(e) { if (!e.id) e.id = uid('ev'); state.events.push(e); return e; }
  function addTask(t) { if (!t.id) t.id = uid('tk'); t.createdAt = t.createdAt || todayStr(); t.status = t.status || 'todo'; state.tasks.push(t); return t; }
  function remove(arr, id) { var i = arr.findIndex(function (x) { return x.id === id; }); if (i >= 0) arr.splice(i, 1); }

  return {
    KEY: KEY, get state() { return state; }, uid: uid, todayStr: todayStr, parseDate: parseDate, daysInMonth: daysInMonth, clone: clone,
    load: load, save: save, mutate: mutate, commit: commit, persistenceCheck: persistenceCheck,
    loadDemo: loadDemo, clearAll: clearAll, exportJSON: exportJSON, importJSON: importJSON, validateImport: validateImport,
    getSource: getSource, getRule: getRule, addSource: addSource, addRule: addRule, addEvent: addEvent, addTask: addTask, remove: remove,
    RANGES: RANGES, inRange: inRange, normalizeState: normalizeState
  };
})();