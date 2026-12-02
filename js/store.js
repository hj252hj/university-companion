/* 大学陪伴 · 存储层：localStorage 持久化 + 五类对象 + 演示档案 */
window.UC = window.UC || {};
UC.store = (function () {
  var KEY = 'uc_state_v1';
  var state = null;

  function uid(p) { return (p || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7); }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function todayStr(d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseDate(s) { if (!s) return null; var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s); if (!m) return null; return new Date(+m[1], +m[2] - 1, +m[3]); }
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

  function load() {
    var raw = null, err = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { err = String(e); }
    if (raw) {
      try {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.version === 1) { state = mergeNational(parsed); }
        else { state = defaultState(); err = '版本不匹配，已重建'; }
      } catch (e) { state = defaultState(); err = '解析失败：' + e; }
    } else { state = defaultState(); }
    state.settings = state.settings || defaultState().settings;
    return { state: state, error: err };
  }

  function save() {
    state.meta.lastSave = new Date().toISOString();
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { if (UC.ui) UC.ui.toast('保存失败：' + e, 'err'); return false; }
    if (UC.app && UC.app.refresh) UC.app.refresh();
    return true;
  }

  /* 持久化自检：写入→读回→比对→清理 */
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

  function mutate(fn) { fn(state); save(); }

  function loadDemo() {
    var d = clone(UC.data.demo);
    state.profile = d.profile;
    state.events = d.events;
    state.tasks = d.tasks;
    state.rules = d.rules;
    d.sources.forEach(function (s) { if (!state.sources.some(function (x) { return x.id === s.id; })) state.sources.push(s); });
    mergeNational(state);
    state.meta.demoLoaded = true;
    save();
  }

  function clearAll() {
    try { localStorage.removeItem(KEY); } catch (e) {}
    state = defaultState();
    save();
  }

  function exportJSON() { return JSON.stringify(state, null, 2); }
  function importJSON(text) {
    var parsed = JSON.parse(text);
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.events)) throw new Error('不是有效的大学陪伴备份（version=1）');
    state = mergeNational(parsed); save();
  }

  function getSource(id) {
    if (!id) return null;
    return state.sources.find(function (s) { return s.id === id; }) ||
      UC.data.nationalSources.find(function (s) { return s.id === id; }) || null;
  }
  function getRule(id) { return state.rules.find(function (r) { return r.id === id; }) || null; }
  function addSource(s) { if (!s.id) s.id = uid('src'); if (!state.sources.some(function (x) { return x.id === s.id; })) state.sources.push(s); return s; }
  function addRule(r) { if (!r.id) r.id = uid('rule'); r.createdAt = r.createdAt || todayStr(); state.rules.push(r); return r; }
  function addEvent(e) { if (!e.id) e.id = uid('ev'); state.events.push(e); return e; }
  function addTask(t) { if (!t.id) t.id = uid('tk'); t.createdAt = t.createdAt || todayStr(); t.status = t.status || 'todo'; state.tasks.push(t); return t; }
  function remove(arr, id) { var i = arr.findIndex(function (x) { return x.id === id; }); if (i >= 0) arr.splice(i, 1); }

  return {
    KEY: KEY, get state() { return state; }, uid: uid, todayStr: todayStr, parseDate: parseDate, clone: clone,
    load: load, save: save, mutate: mutate, persistenceCheck: persistenceCheck,
    loadDemo: loadDemo, clearAll: clearAll, exportJSON: exportJSON, importJSON: importJSON,
    getSource: getSource, getRule: getRule, addSource: addSource, addRule: addRule, addEvent: addEvent, addTask: addTask, remove: remove
  };
})();