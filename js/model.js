/* 大学陪伴 · 模型接入：阿里云百炼 DashScope（qwen-plus）
   硬规矩：key 不硬编码（用户本地填入）；只传脱敏摘要；本地缓存；超时覆盖响应体；单日上限按调用次数计（失败也计）；失败静态兜底。
   模型只负责理解输入，输出一律固定 JSON，由 parse.js 程序校验；数字一律本地引擎计算。 */
window.UC = window.UC || {};
UC.model = (function () {
  var S = UC.store;
  var ENDPOINT = 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions';
  var CACHE_KEY = 'uc_model_cache', USAGE_KEY = 'uc_model_usage', TIMEOUT = 20000, CACHE_MAX = 60;

  function settings() { return S.state.settings || {}; }
  /* 双哈希+长度，防碰撞 */
  function hash(str) {
    var h1 = 5381, h2 = 52711;
    for (var i = 0; i < str.length; i++) { var c = str.charCodeAt(i); h1 = ((h1 << 5) + h1 + c) | 0; h2 = ((h2 << 5) + h2 + c) | 0; }
    return (h1 >>> 0).toString(36) + '-' + (h2 >>> 0).toString(36) + '-' + str.length;
  }
  function cacheGet(k) { try { var c = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}'); return c[k] || null; } catch (e) { return null; } }
  function cacheSet(k, v) {
    try {
      var c = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}');
      c[k] = { v: v, ts: Date.now() };
      var keys = Object.keys(c);
      if (keys.length > CACHE_MAX) keys.sort(function (a, b) { return c[a].ts - c[b].ts; }).slice(0, keys.length - CACHE_MAX).forEach(function (x) { delete c[x]; });
      localStorage.setItem(CACHE_KEY, JSON.stringify(c));
    } catch (e) {}
  }
  function usage() {
    try { var u = JSON.parse(localStorage.getItem(USAGE_KEY) || '{}'); if (u.date !== S.todayStr()) u = { date: S.todayStr(), count: 0 }; return u; }
    catch (e) { return { date: S.todayStr(), count: 0 }; }
  }
  function bump() { var u = usage(); u.count++; try { localStorage.setItem(USAGE_KEY, JSON.stringify(u)); } catch (e) {} return u.count; }
  function usageToday() { return usage().count; }
  function clearCache() { try { localStorage.removeItem(CACHE_KEY); } catch (e) {} }

  function sanitize(p) { return p ? { grade: p.grade, major: p.major, goal: p.goal } : {}; }

  var PROMPTS = {
    timetable: '把课表文本转成JSON数组，每项{day:1-7,p1,p2,w1,w2,title,location}。只输出JSON数组，无法确定的字段不要编造。',
    notice: '把学校通知转成JSON对象{item,audience,conditions:[],materials:[],deadline:"YYYY-MM-DD"或null,excerpt,confidence:"high|medium|low",status:"confirmed|pending|conflict",confirmWith}。excerpt必须逐字取自原文；deadline必须出现在原文中，缺失必须为null，禁止补猜。status判定：原文有明确截止+条件+适用人群=confirmed；缺截止或人群=pending；原文自相矛盾=conflict。只输出JSON。',
    scholarship: '把奖学金通知转成JSON对象{item,audience,conditions:[],materials:[],deadline:"YYYY-MM-DD"或null,department,excerpt,confidence:"high|medium|low",status:"confirmed|pending|conflict"}。excerpt逐字取自原文；deadline缺失为null禁止补猜；status判定同notice（明确截止+条件+人群=confirmed，缺=pending，矛盾=conflict）。只输出JSON。',
    comprehensive: '从综测细则抽取各项权重百分比，输出JSON对象{weights:{名称:百分比数字}}。只输出JSON。'
  };

  function enabled() { var s = settings(); return !!(s.useModel && s.apiKey); }

  function call(task, text, profileSummary) {
    var s = settings();
    if (!s.useModel || !s.apiKey) return Promise.resolve({ fallback: true, reason: '未启用模型（设置中填入百炼 API key 后可用），已走本地解析' });
    var cap = +s.dailyCap || 30;
    if (usageToday() >= cap) return Promise.resolve({ fallback: true, reason: '今日模型调用已达上限 ' + cap + ' 次，已走本地解析' });
    var payloadText = (text || '').slice(0, 6000);
    var truncated = (text || '').length > 6000;
    var ck = hash((s.model || 'qwen-plus') + '|' + task + '|' + payloadText + '|' + JSON.stringify(profileSummary || {}));
    var cached = cacheGet(ck);
    if (cached) return Promise.resolve({ data: cached.v, source: 'cache' }); /* 缓存命中不计次 */

    bump(); /* 调用发起即计次：成功/失败/非法JSON/空响应均只计 1 次 */
    var ctrl = new AbortController(), timer = setTimeout(function () { ctrl.abort(); }, TIMEOUT);
    var body = {
      model: s.model || 'qwen-plus',
      max_tokens: 2000,
      messages: [
        { role: 'system', content: '你是大学事务文本解析器。只输出符合要求的JSON，不要任何解释或markdown围栏。' },
        { role: 'user', content: (PROMPTS[task] || PROMPTS.notice) + '\n学生摘要(脱敏):' + JSON.stringify(profileSummary || {}) + '\n待解析文本:\n' + payloadText }
      ],
      temperature: 0
    };
    return fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + s.apiKey }, body: JSON.stringify(body), signal: ctrl.signal })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }) /* 超时仍覆盖响应体读取 */
      .then(function (j) {
        clearTimeout(timer);
        var choice = j.choices && j.choices[0];
        var content = choice && choice.message && choice.message.content;
        if (!content) throw new Error('空响应');
        if (choice.finish_reason === 'length') return { fallback: true, reason: '模型输出被截断（max_tokens），已走本地解析' };
        content = content.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
        var data = JSON.parse(content);
        cacheSet(ck, data);
        return { data: data, source: 'model', truncated: truncated };
      })
      .catch(function (e) {
        clearTimeout(timer);
        return { fallback: true, reason: '模型调用失败（' + (e.name === 'AbortError' ? '超时20s' : e.message) + '），已走本地解析' };
      });
  }

  return { call: call, enabled: enabled, sanitize: sanitize, usageToday: usageToday, clearCache: clearCache, ENDPOINT: ENDPOINT, TIMEOUT: TIMEOUT };
})();