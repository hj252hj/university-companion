/* 大学陪伴 · UI 核心：导航/模态/印章/来源回链/档案条 */
window.UC = window.UC || {};
UC.views = {};
UC.ui = (function () {
  var S = UC.store, E = UC.engine, D = UC.data;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  /* DOM 构建助手：textContent 赋值，整类消除 XSS（用于用户可控列表） */
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = String(text);
    return e;
  }
  function head(t, d) { return '<div class="view-head"><h1>' + esc(t) + '</h1><p>' + esc(d) + '</p></div>'; }
  function banner(type, html) { return '<div class="banner banner-' + type + '">' + html + '</div>'; }
  function empty(html) { return '<div class="empty">' + html + '</div>'; }

  function toast(msg, type) {
    var root = document.getElementById('toast-root');
    var t = document.createElement('div'); t.className = 'toast' + (type ? ' ' + type : ''); t.textContent = msg;
    root.appendChild(t); setTimeout(function () { t.remove(); }, 3800);
  }

  function modal(opts) {
    var root = document.getElementById('modal-root');
    var ov = document.createElement('div'); ov.className = 'modal-overlay';
    ov.innerHTML = '<div class="modal" role="dialog" aria-modal="true"><h2>' + esc(opts.title) + '</h2><div class="modal-body">' + (opts.body || '') + '</div><div class="btn-row modal-actions"></div></div>';
    root.appendChild(ov);
    var actions = ov.querySelector('.modal-actions');
    (opts.actions || [{ label: '关闭', cls: 'btn' }]).forEach(function (a) {
      var b = document.createElement('button'); b.className = 'btn ' + (a.cls || ''); b.textContent = a.label;
      b.onclick = function () { if (a.onClick) a.onClick(ov); if (a.keepOpen) return; close(); };
      actions.appendChild(b);
    });
    function close() { ov.remove(); document.removeEventListener('keydown', onKey); }
    function onKey(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', onKey);
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    var f = ov.querySelector('input,textarea,select,button'); if (f) f.focus();
    return { close: close, el: ov };
  }
  function confirmModal(title, msg, onYes, yesLabel) {
    modal({ title: title, body: '<p>' + msg + '</p>', actions: [{ label: '取消', cls: 'btn-ghost' }, { label: yesLabel || '确认', cls: 'btn-seal', onClick: onYes }] });
  }

  var SEAL = { confirmed: ['已确认', 'seal-confirmed'], national: ['全国通用', 'seal-national'], pending: ['待确认', 'seal-pending'], conflict: ['存在冲突', 'seal-conflict'] };
  function seal(status, big) { var s = SEAL[status] || SEAL.pending; return '<span class="seal ' + s[1] + (big ? ' seal-big stamp-in' : '') + '">' + s[0] + '</span>'; }

  /* 仅允许 http/https 协议，防 javascript:/data: 注入 */
  function safeUrl(u) { return (typeof u === 'string' && /^https?:\/\//i.test(u)) ? u : null; }
  function linkHtml(u, label) { var s = safeUrl(u); return s ? '<a href="' + esc(s) + '" target="_blank" rel="noopener noreferrer">' + esc(label || s) + '</a>' : '未提供（或协议不允许）'; }
  function sourceBtn(id) { return id ? '<button class="btn btn-sm btn-ghost" data-source="' + esc(id) + '">依据文件</button>' : '<span class="muted">来源未提供</span>'; }
  function bindSource(root) { root.querySelectorAll('[data-source]').forEach(function (b) { b.onclick = function () { sourceModal(b.getAttribute('data-source')); }; }); }
  function sourceModal(id) {
    var s = S.getSource(id);
    if (!s) { toast('来源未找到：' + id, 'err'); return; }
    var gradeName = { A: 'A · 法律法规/考试机构公告', B: 'B · 学校正式通知', C: 'C · 政府/司法机关普法与报道', D: 'D · 经验材料（仅作可能遇到的情况）', U: 'U · 用户提供·未核验（非学校正式通知）' }[s.grade] || s.grade;
    var body = '<div class="rule-meta"><span>分级 <b>' + esc(gradeName) + '</b></span><span>类型 <b>' + esc(s.kind) + '</b></span></div>' +
      '<div class="field"><label>标题</label><div>' + esc(s.title) + '</div></div>' +
      '<div class="field"><label>发布机构</label><div>' + esc(s.org || '未提供') + '</div></div>' +
      '<div class="field"><label>原始链接</label><div>' + (safeUrl(s.url) ? linkHtml(s.url) : '未提供（用户粘贴/演示数据）') + '</div></div>' +
      '<div class="rule-meta"><span>发布日期 <b>' + esc(s.date || '未提供') + '</b></span>' + (s.effective ? '<span>施行 <b>' + esc(s.effective) + '</b></span>' : '') + '<span>最后核验 <b>' + esc(s.lastVerified || '未核验') + '</b></span></div>' +
      (s.excerpt ? '<div class="excerpt">' + esc(s.excerpt) + '</div>' : '') +
      (s.note ? '<p class="muted">' + esc(s.note) + '</p>' : '');
    modal({ title: '来源卡', body: body });
  }

  /* 档案编辑模态 */
  function profileModal() {
    var p = S.state.profile || {};
    var body = '<div class="field-row">' +
      fld('学校', 'school', p.school) + fld('学院', 'college', p.college) +
      '<div class="field"><label>年级</label><select id="pf-grade">' + [1, 2, 3, 4].map(function (g) { return '<option value="' + g + '"' + (p.grade === g ? ' selected' : '') + '>大' + '一二三四'[g - 1] + '</option>'; }).join('') + '</select></div>' +
      fld('专业', 'major', p.major) + fld('目标', 'goal', p.goal, '考研/就业/出国/考公…') +
      fld('学期开始', 'semesterStart', p.semesterStart, 'YYYY-MM-DD') + fld('学期周数', 'semesterWeeks', p.semesterWeeks || 18) +
      fld('睡眠小时/天', 'sleepHours', p.sleepHours || 7) + fld('生活必需小时/周', 'lifeHours', p.lifeHours == null ? 21 : p.lifeHours, '吃饭/通勤等') +
      '</div><p class="muted">目标投入、固定事务在「时间预算」编辑；学分与课程在「计算器」编辑。截止时间缺失一律显示"未提供"。</p>';
    function fld(label, id, val, ph) { return '<div class="field"><label>' + label + '</label><input id="pf-' + id + '" value="' + esc(val == null ? '' : val) + '" placeholder="' + esc(ph || '') + '"></div>'; }
    modal({
      title: '个人大学档案', body: body, actions: [{ label: '取消', cls: 'btn-ghost' }, {
        label: '保存档案', cls: 'btn-ink', keepOpen: true, onClick: function (ov) {
          var g = function (id) { var e = ov.querySelector('#pf-' + id); return e ? e.value.trim() : ''; };
          /* 校验失败：保留弹窗与输入，不关闭 */
          if (g('semesterStart') && !S.parseDate(g('semesterStart'))) { toast('学期开始日期非法或不存在（YYYY-MM-DD）', 'err'); return; }
          var wk = +g('semesterWeeks'); if (!Number.isInteger(wk) || wk < 1 || wk > 30) { toast('学期周数须 1–30 整数', 'err'); return; }
          var gr = +g('grade'); if (!Number.isInteger(gr) || gr < 1 || gr > 4) { toast('年级须整数 1–4', 'err'); return; }
          var sl = g('sleepHours') === '' ? 7 : +g('sleepHours');
          if (!S.inRange('sleepHours', sl)) { toast('睡眠须 0–24', 'err'); return; }
          var lf = g('lifeHours') === '' ? 21 : +g('lifeHours');
          if (!S.inRange('lifeHours', lf)) { toast('生活必需须 0–168', 'err'); return; }
          var np = Object.assign({}, S.state.profile || {}, {
            school: g('school'), college: g('college'), grade: gr, major: g('major'), goal: g('goal'),
            semesterStart: g('semesterStart') || null, semesterWeeks: wk,
            sleepHours: sl, lifeHours: lf
          });
          np.targets = np.targets || []; np.fixedTasks = np.fixedTasks || [];
          np.creditsRequired = np.creditsRequired || {}; np.creditsEarned = np.creditsEarned || {}; np.gpaCourses = np.gpaCourses || [];
          np.demo = false;
          if (S.mutate(function (st) { st.profile = np; })) { toast('档案已保存', 'ok'); ov.remove(); }
        }
      }]
    });
  }

  function renderProfileStrip() {
    var el = document.getElementById('profile-strip'), p = S.state.profile;
    if (!p) {
      el.innerHTML = '<span class="chip chip-empty">未建档</span><button class="btn btn-sm btn-seal" id="strip-demo">一键载入体验档案</button><button class="btn btn-sm" id="strip-new">手动建档</button>';
    } else {
      el.innerHTML = '<span class="chip"><b>' + esc(p.school || '未填学校') + '</b></span>' +
        '<span class="chip">大' + '一二三四'[(p.grade || 3) - 1] + '</span>' +
        '<span class="chip">' + esc(p.major || '未填专业') + '</span>' +
        '<span class="chip">目标 <b>' + esc(p.goal || '未定') + '</b></span>' +
        (p.demo ? '<span class="chip chip-demo">演示数据</span>' : '') +
        '<button class="btn btn-sm btn-ghost" id="strip-edit">编辑档案</button>';
    }
    var d = el.querySelector('#strip-demo'); if (d) d.onclick = function () { if (S.loadDemo()) toast('体验档案已载入（演示数据）', 'ok'); };
    var n = el.querySelector('#strip-new'); if (n) n.onclick = profileModal;
    var e2 = el.querySelector('#strip-edit'); if (e2) e2.onclick = profileModal;
  }

  var GROUPS = ['总览', '规则与日程', '算得清', '专项', '更多'];
  function renderRail() {
    var rail = document.getElementById('rail'); rail.innerHTML = '';
    GROUPS.forEach(function (g) {
      var items = Object.keys(UC.views).filter(function (k) { return UC.views[k].group === g; });
      if (!items.length) return;
      var div = document.createElement('div'); div.className = 'rail-group';
      div.innerHTML = '<h2>' + g + '</h2>';
      items.forEach(function (k) {
        var v = UC.views[k];
        var b = document.createElement('button'); b.className = 'rail-item'; b.setAttribute('data-view', k);
        b.innerHTML = esc(v.name) + (v.pri ? '<span class="pri">' + v.pri + '</span>' : '');
        b.onclick = function () { switchView(k); };
        div.appendChild(b);
      });
      rail.appendChild(div);
    });
  }
  function switchView(name) {
    if (!UC.views[name]) name = 'console';
    document.querySelectorAll('.view').forEach(function (s) { s.hidden = s.getAttribute('data-view') !== name; });
    document.querySelectorAll('.rail-item').forEach(function (b) { if (b.getAttribute('data-view') === name) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    var root = document.getElementById('view-' + name);
    UC.views[name].render(root);
    bindSource(root);
    if (UC.app && UC.app.setCurrent) UC.app.setCurrent(name);
    if (history.replaceState) history.replaceState(null, '', '#' + name);
    document.getElementById('main').scrollTop = 0;
  }

  return { esc: esc, el: el, head: head, banner: banner, empty: empty, toast: toast, modal: modal, confirmModal: confirmModal, seal: seal, safeUrl: safeUrl, linkHtml: linkHtml, sourceBtn: sourceBtn, bindSource: bindSource, sourceModal: sourceModal, profileModal: profileModal, renderProfileStrip: renderProfileStrip, renderRail: renderRail, switchView: switchView };
})();