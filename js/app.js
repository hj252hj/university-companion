/* 大学陪伴 · 引导：路由/跨模块联动刷新/底部辅助对话（数字均来自本地引擎） */
window.UC = window.UC || {};
UC.app = (function () {
  var S = UC.store, E = UC.engine, U = UC.ui;
  var current = 'console';
  function utilText(b) { if (b.available <= 0) return '利用率 —（可用为 0）'; var pct = b.util * 100; return '利用率 ' + (pct > 1000 ? '>1000%' : Math.round(pct) + '%'); }

  /* 联动刷新：档案条 + 控制台实时；其它视图自行局部更新，避免打断滑块/输入 */
  function refresh() {
    if (!UC.ui || !UC.ui.renderProfileStrip) return; /* node 无 UI 环境跳过 */
    U.renderProfileStrip();
    if (current === 'console') { var r = document.getElementById('view-console'); UC.views.console.render(r); U.bindSource(r); }
  }

  function go(name) { current = name; U.switchView(name); }
  function setCurrent(name) { current = name; }

  function chatAnswer(q) {
    q = (q || '').trim(); var p = S.state.profile;
    if (!p) return '尚未建档。点顶部「一键载入体验档案」或「手动建档」，我就能帮你算。';
    var b = E.budget(), dl = E.nearestDeadline(), cp = E.creditProgress(p), week = E.currentWeek(p);
    /* 事项名匹配优先于通用死线分支 */
    var dm0 = q.match(/(.+?)(?:什么时候|啥时候|何时)(?:截止|报名|提交|结束)/) || q.match(/(.+?)的?(?:截止|死线|截止时间)(?:是|在)?/);
    if (dm0) {
      var key0 = dm0[1].replace(/[的了吗？?，,\s]/g, '');
      /* 通用词跳过事项匹配，走最近死线分支 */
      var generic = /^(最近|近期|下一个|下个|接下来|最近死线|近期死线|最新|全部|所有|什么|哪些)$/.test(key0);
      if (key0.length >= 2 && !generic) {
        var hits0 = [];
        S.state.rules.forEach(function (r) { if (r.item && r.item.replace(/\s/g, '').indexOf(key0) >= 0) hits0.push({ name: r.item, when: r.deadlineText || (r.deadline || '未提供'), sortKey: r.deadline || '9999' }); });
        S.state.events.forEach(function (e) { if (e.type !== 'course' && e.title && e.title.replace(/\s/g, '').indexOf(key0) >= 0) hits0.push({ name: e.title, when: e.date + (e.time ? ' ' + e.time : ''), sortKey: e.date || '9999' }); });
        S.state.tasks.forEach(function (t) { if (t.title && t.title.replace(/\s/g, '').indexOf(key0) >= 0) hits0.push({ name: t.title, when: t.due || '未提供', sortKey: t.due || '9999' }); });
        /* 去重（同名同日期合并）、按日期排序、限量 5 */
        var seen = {}, uniq = [];
        hits0.forEach(function (h) { var k = h.name + '|' + h.when; if (!seen[k]) { seen[k] = 1; uniq.push(h); } });
        uniq.sort(function (a, b) { return a.sortKey < b.sortKey ? -1 : 1; });
        if (uniq.length) return uniq.slice(0, 5).map(function (h) { return h.name + '：' + h.when; }).join('；');
        return '这个问题我算不了：没有找到与「' + key0 + '」匹配的规则/事件/任务截止记录。可先在对应模块录入。';
      }
    }
    if (/死线|截止|deadline/.test(q)) return dl ? '最近死线：' + dl.title + '（' + dl.date + (dl.time ? ' ' + dl.time : '') + '），剩 ' + E.countdownText(dl) + '。' : '近期没有已录截止。去「课表与冲突」添加考试/申请事件。';
    if (/学分|缺口/.test(q)) return cp ? '学分缺口合计 ' + cp.totalGap + ' 分（已修 ' + cp.totalEarned + ' / 要求 ' + cp.totalRequired + '）。' + cp.rows.filter(function (r) { return r.light === 'red'; }).map(function (r) { return r.cat + '缺' + r.gap; }).join('、') + '。详见「计算器」。' : '未录培养方案。';
    if (/超载|预算|可用|时间|小时/.test(q)) return b ? '每周可用 ' + b.available.toFixed(1) + 'h，计划 ' + b.planned.toFixed(1) + 'h，状态「' + b.state + '」（' + utilText(b) + '）。' + (b.state === '超载' ? '已暂停生成计划，去「时间预算」选调整方案。' : '') : '未设目标。';
    if (/冲突/.test(q)) { var c = E.conflicts(week); return c.length ? '当前周次 ' + c.length + ' 处冲突：' + c.map(function (x) { return x.a + '×' + x.b; }).join('；') + '。' : '当前周次无时间冲突。'; }
    if (/今天|课|周几/.test(q)) { var wd = new Date().getDay() === 0 ? 7 : new Date().getDay(); if (week == null) return '未设学期开始，无法判断第几周。请在档案中填学期开始日期。'; var cs = S.state.events.filter(function (e) { return E.courseActive(e, week) && e.day === wd; }); return cs.length ? '今天（' + E.dayName(wd) + '）有 ' + cs.length + ' 门课：' + cs.map(function (c) { return c.title + ' 第' + c.p1 + '-' + c.p2 + '节'; }).join('；') + '。' : '今天没有课（第' + week + '周）。'; }
    if (/任务|做什么|三件事|待办/.test(q)) { var t = S.state.tasks.filter(function (x) { return x.status !== 'done'; }).slice(0, 3); return t.length ? '优先三件事：' + t.map(function (x) { return x.title + '（' + (x.due || '截止未提供') + '）'; }).join('；') + '。' : '暂无待办，去「任务闭环」生成清单。'; }
    if (/规则|待确认|校规/.test(q)) { var pd = S.state.rules.filter(function (r) { return r.status === 'pending' || r.status === 'conflict'; }); return pd.length ? pd.length + ' 条规则待确认/冲突：' + pd.map(function (r) { return r.item; }).join('、') + '。去「校规识别器」看 3 个确认问题。' : '本校规则卡均已确认或为全国通用。'; }
    if (/绩点|GPA|gpa/.test(q)) { var w = E.whatIf(p.gpaCourses || [], p.gpaScale || 'standard4', p.scholarshipLine); return '当前加权绩点 ' + w.gpa.toFixed(3) + '（' + UC.data.gpaScales[p.gpaScale || 'standard4'].name + '），距奖学金线差 ' + (w.gap || 0).toFixed(3) + '。拖动「计算器」滑块看提分性价比。'; }
    /* "X什么时候截止/什么时候报名/X的死线"：已在顶部优先匹配 */
    return '这个问题我算不了。我可以本地算：最近死线 / 学分缺口 / 每周可用时间与超载 / 今天课表 / 冲突 / 优先三件事 / 待确认规则 / 绩点；也可以问「某事项什么时候截止」。所有数字来自本地代码，不依赖联网。';
  }

  function bindChat() {
    var form = document.getElementById('chat-form'), input = document.getElementById('chat-input'), log = document.getElementById('chat-log');
    form.onsubmit = function (e) {
      e.preventDefault(); var q = input.value.trim(); if (!q) return;
      log.hidden = false;
      var u = document.createElement('div'); u.className = 'chat-msg user'; u.textContent = q; log.appendChild(u);
      var a = document.createElement('div'); a.className = 'chat-msg bot'; a.textContent = chatAnswer(q); log.appendChild(a);
      log.scrollTop = log.scrollHeight; input.value = '';
    };
  }

  function boot() {
    var res = S.load();
    U.renderRail(); U.renderProfileStrip(); bindChat();
    var hash = (location.hash || '').replace('#', '');
    current = UC.views[hash] ? hash : 'console';
    U.switchView(current);
    var pc = S.persistenceCheck();
    if (!pc.ok) U.toast('持久化自检失败：' + pc.error + '（建议走 ZIP 静态产物路线）', 'err');
    if (res.error) U.toast('存储提示：' + res.error, 'err');
    window.addEventListener('hashchange', function () { var h = location.hash.replace('#', ''); if (UC.views[h] && h !== current) go(h); });
  }

  return { boot: boot, refresh: refresh, go: go, setCurrent: setCurrent, chatAnswer: chatAnswer, get current() { return current; } };
})();
document.addEventListener('DOMContentLoaded', UC.app.boot);