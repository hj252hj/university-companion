/* 大学陪伴 · 校规差异识别器（P0）：粘贴→固定JSON→程序校验→规则卡状态机→原文回链 */
window.UC = window.UC || {};
UC.views.rules = {
  name: '校规识别器', group: '规则与日程', pri: 'P0', render: function (root) {
    var S = UC.store, E = UC.engine, P = UC.parse, U = UC.ui, D = UC.data, p = S.state.profile;
    var dirtyOpts = Object.keys(D.dirtyInputs).map(function (k) { return '<option value="' + k + '">' + D.dirtyInputs[k].label + '</option>'; }).join('');
    root.innerHTML = U.head('校规差异识别器', '粘贴本校通知/学生手册/培养方案文本 → 抽取固定 JSON → 程序校验 → 生成规则卡。学校级只用你粘贴的本校文件；全国底线引官方文件，绝不冒充本校政策。') +
      U.banner('info', '知识分层：<b>已确认</b>=本校文件有直接条款；<b>全国通用</b>=国家机关/考试机构现行公开文件；<b>待确认</b>=缺本校文件，不下结论；<b>存在冲突</b>=两份文件不一致，需确认最新版。截止时间缺失显示"未提供"，禁止补猜。') +
      '<div class="panel"><h2>粘贴本校文本</h2>' +
      '<div class="field"><textarea id="rule-text" placeholder="把通知/手册/培养方案的关键段落粘贴到这里（只支持文本，不做 PDF/OCR；读不了请粘贴关键段落）"></textarea></div>' +
      '<div class="btn-row"><button class="btn btn-ink" id="rule-parse">解析为规则卡</button>' +
      '<select id="rule-dirty" class="btn btn-sm" style="font-weight:400"><option value="">载入脏输入自测样例…</option>' + dirtyOpts + '</select>' +
      '<span class="muted" id="rule-mode">' + (UC.model.enabled() ? '模型辅助已启用（百炼 ' + U.esc(S.state.settings.model) + '），失败自动本地兜底' : '当前为本地解析（未启用模型）') + '</span></div>' +
      '<div id="rule-preview"></div></div>' +
      '<div class="panel"><h2>本校规则卡 <span class="count">' + S.state.rules.length + '</span></h2><div id="rule-list"></div></div>' +
      '<div class="panel"><h2>全国底线规则 <span class="count">' + D.nationalRules.length + '</span></h2><p class="muted">以下为国家机关/考试机构现行公开文件，带链接与日期。全国底线≠本校政策，具体以本校文件为准。</p><div id="rule-national"></div></div>';

    var ta = root.querySelector('#rule-text');
    var twoStep = 0;
    root.querySelector('#rule-dirty').onchange = function () {
      var k = this.value; if (!k) return;
      if (k === 'twoVersions') {
        var tv = D.dirtyTwoVersions();
        UC._twoStep = UC._twoStep || 0;
        ta.value = (UC._twoStep % 2 === 0) ? tv.v1 : tv.v2;
        U.toast(UC._twoStep % 2 === 0 ? '已载入④第一版（国家励志奖学金）：解析写入应无冲突；写入后再选④得第二版' : '已载入④第二版：解析应标"存在冲突"');
        UC._twoStep++;
        this.value = '';
        return;
      }
      var f = D.dirtyInputs[k];
      ta.value = f.text || '';
      U.toast('已载入样例：' + f.label);
      this.value = ''; /* 重置占位，允许重复选择同一项 */
    };

    root.querySelector('#rule-parse').onclick = function () {
      var btn = this;
      if (btn.disabled) return; /* 防连点 */
      var text = ta.value.trim();
      if (!text) { U.toast('请先粘贴文本', 'err'); return; }
      btn.disabled = true; btn.textContent = '解析中…';
      var restore = function () { btn.disabled = false; btn.textContent = '解析为规则卡'; };
      var prev = root.querySelector('#rule-preview');
      prev.innerHTML = U.banner('info', '解析中…');
      var local = P.parseNotice(text, p);
      var finish = function (rule, warnings, srcLabel) {
        restore();
        var conflicts = P.detectConflicts(rule, S.state.rules);
        if (conflicts.length) { rule.status = 'conflict'; rule.conflictsWith = conflicts.map(function (c) { return c.ruleId; }); }
        renderPreview(prev, rule, warnings, conflicts, srcLabel, text);
      };
      if (UC.model.enabled()) {
        UC.model.call('notice', text, UC.model.sanitize(p)).then(function (res) {
          if (res.fallback) { finish(local.rule, local.warnings, '本地解析（' + res.reason + '）'); return; }
          var ctx = { text: text, dates: P.findDates(text).map(function (d) { return d.date; }), deadlineDates: local.rule.datesFound || [] };
          var errs = P.validateRuleJSON(res.data, ctx);
          if (errs.length) { finish(local.rule, local.warnings.concat([{ type: 'model-invalid', text: '模型JSON校验失败：' + errs.join('；') + '，已回退本地解析' }]), '本地解析（模型输出未通过校验）'); return; }
          /* 模型不无条件覆盖：仅合并通过校验的字段；状态由本地状态机赋值 */
          var m = Object.assign({}, local.rule);
          ['item', 'audience', 'conditions', 'materials', 'excerpt', 'confidence'].forEach(function (k) { if (res.data[k] !== undefined) m[k] = res.data[k]; });
          if (res.data.deadline !== undefined) { m.deadline = res.data.deadline; m.deadlineText = res.data.deadline ? (res.data.deadline + (local.rule.deadlineTime ? ' ' + local.rule.deadlineTime : '')) : '未提供'; }
          /* 合并后按最终字段重算状态与确认问题，不许"已确认+截止未提供" */
          if (m.status === 'confirmed' && (!(m.conditions || []).length || !m.deadline || m.audience === '未明确')) m.status = 'pending';
          if (m.status === 'pending' && m.deadline && (m.conditions || []).length && m.audience !== '未明确' && !local.rule.crossCollege && local.rule.status !== 'conflict') m.status = 'confirmed';
          m.confirmQuestions = P.buildQuestions(m.item, m.confirmWith, m.deadline, m.audience);
          finish(m, local.warnings, '模型解析（' + (res.source === 'cache' ? '命中缓存' : '百炼 ' + S.state.settings.model) + '）+ 程序校验' + (res.truncated ? '；输入超6000字已截断，仅解析前段' : ''));
        });
      } else finish(local.rule, local.warnings, '本地解析（未启用模型）');
    };

    function renderPreview(prev, rule, warnings, conflicts, srcLabel, text) {
      var wHtml = warnings.map(function (w) { return U.banner(w.type === 'missing-date' ? 'warn' : 'error', '<b>' + U.esc(w.type) + '</b>：' + U.esc(w.text)); }).join('');
      var cHtml = conflicts.length ? U.banner('error', '<b>与已有规则冲突</b>：' + conflicts.map(function (c) { return U.esc(c.item) + '（' + c.diff.map(U.esc).join('；') + '）'; }).join('<br>') + '。写入后将标记"存在冲突"，需确认最新版。') : '';
      prev.innerHTML = '<div style="margin-top:14px">' + U.banner('ok', '解析来源：' + U.esc(srcLabel) + '。请核对后确认写入；数字与日期以程序校验为准。') + wHtml + cHtml +
        '<div class="rule-card st-' + rule.status + '"><div class="rule-head"><h3>' + U.esc(rule.item) + '</h3>' + U.seal(rule.status) + '</div>' +
        '<div class="field-row"><div class="field"><label>事项</label><input id="pv-item" value="' + U.esc(rule.item) + '"></div>' +
        '<div class="field"><label>适用人群</label><input id="pv-aud" value="' + U.esc(rule.audience) + '"></div>' +
        '<div class="field"><label>截止时间（YYYY-MM-DD，留空=未提供）</label><input id="pv-dl" value="' + U.esc(rule.deadline || '') + '" placeholder="未提供"></div>' +
        '<div class="field"><label>状态</label><select id="pv-status">' + ['confirmed', 'pending', 'conflict'].map(function (s) { return '<option value="' + s + '"' + (rule.status === s ? ' selected' : '') + '>' + { confirmed: '已确认', pending: '待确认', conflict: '存在冲突' }[s] + '</option>'; }).join('') + '</select></div></div>' +
        '<div class="rule-meta"><span>置信 <b>' + U.esc(rule.confidence) + '</b></span><span>向谁确认 <b>' + U.esc(rule.confirmWith) + '</b></span></div>' +
        '<div class="taglist">' + (rule.conditions || []).map(function (c) { return '<span class="tag">条件·' + U.esc(c) + '</span>'; }).join('') + (rule.materials || []).map(function (m) { return '<span class="tag">材料·' + U.esc(m) + '</span>'; }).join('') + '</div>' +
        '<div class="excerpt">' + U.esc(rule.excerpt) + '</div>' +
        '<div class="questions"><b>向' + U.esc(rule.confirmWith || '主管部门') + '确认时要问的 3 个问题：</b><ol>' + (rule.confirmQuestions || []).map(function (q) { return '<li>' + U.esc(q) + '</li>'; }).join('') + '</ol></div>' +
        '<details><summary class="muted">查看固定 JSON</summary><pre class="formula" style="white-space:pre-wrap">' + U.esc(JSON.stringify(rule, null, 2)) + '</pre></details>' +
        '<div class="btn-row"><button class="btn btn-ink" id="pv-ok">确认写入规则卡</button><button class="btn btn-ghost" id="pv-no">放弃</button></div></div></div>';
      prev.querySelector('#pv-no').onclick = function () { prev.innerHTML = ''; };
      prev.querySelector('#pv-ok').onclick = function () {
        var dl = prev.querySelector('#pv-dl').value.trim();
        if (dl && !S.parseDate(dl)) { U.toast('截止日期非法或不存在（YYYY-MM-DD），请修正或留空=未提供', 'err'); return; }
        rule.item = prev.querySelector('#pv-item').value.trim() || rule.item;
        rule.audience = prev.querySelector('#pv-aud').value.trim() || rule.audience;
        rule.deadline = dl || null; rule.deadlineText = dl || '未提供';
        rule.status = prev.querySelector('#pv-status').value;
        if (!rule.deadline && rule.status === 'confirmed') rule.status = 'pending';
        var src = S.addSource({ kind: 'school', grade: 'U', title: rule.item + '（用户粘贴）', org: '用户提供·未核验', url: null, date: null, lastVerified: null, excerpt: rule.excerpt, note: '用户提供·未核验；发布日期以原件为准，不填粘贴当天；请对照本校正式文件' });
        rule.sourceId = src.id; rule.rawText = text.slice(0, 2000);
        var savedOk = S.mutate(function (st) {
          S.addRule(rule);
          /* 冲突联动：新旧两条状态同步 */
          if (rule.status === 'conflict' && rule.conflictsWith) rule.conflictsWith.forEach(function (oid) {
            var o = st.rules.find(function (x) { return x.id === oid; });
            if (o) { o.status = 'conflict'; o.conflictsWith = (o.conflictsWith || []).concat([rule.id]); }
          });
        });
        prev.innerHTML = ''; ta.value = '';
        if (savedOk) U.toast('规则卡已写入：' + rule.item, 'ok');
        UC.views.rules.render(root); U.bindSource(root);
      };
    }

    /* 本校规则卡列表 */
    var list = root.querySelector('#rule-list');
    if (!S.state.rules.length) list.innerHTML = U.empty('还没有本校规则卡。粘贴本校通知后解析写入；<b>待确认</b>状态会给出向主管部门确认的 3 个问题。');
    S.state.rules.forEach(function (r) { list.appendChild(ruleCard(r, false)); });
    /* 全国底线 */
    var nat = root.querySelector('#rule-national');
    D.nationalRules.forEach(function (nr) {
      var r = { id: nr.id, item: nr.item, audience: '全国普通高校学生（底线）', conditions: [nr.baseline], materials: [], deadline: null, deadlineText: '以本校/当年文件为准', excerpt: nr.article + '：' + nr.baseline, sourceId: nr.sourceId, confidence: 'high', status: 'national', confirmWith: nr.confirmWith, confirmQuestions: nr.questions, national: true };
      nat.appendChild(ruleCard(r, true));
    });
    U.bindSource(root);

    function ruleCard(r, isNational) {
      var div = document.createElement('div'); div.className = 'rule-card st-' + U.esc(r.status);
      var dl = r.deadline ? r.deadline : '未提供';
      var expired = r.deadline && S.parseDate(r.deadline) && S.parseDate(r.deadline) < new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());
      var notForMe = p && /研究生|硕士|博士/.test(r.audience || '') && (p.grade >= 1 && p.grade <= 4); /* 本科档案遇研究生规则标不适用 */
      div.innerHTML = '<div class="rule-head"><h3>' + U.esc(r.item) + '</h3>' + U.seal(r.status) + '</div>' +
        '<div class="rule-meta"><span>适用 <b>' + U.esc(r.audience || '未明确') + '</b></span><span>截止 <b>' + U.esc(dl) + '</b>' + (expired ? ' <span class="tag" style="color:var(--seal)">已过期</span>' : '') + '</span><span>置信 <b>' + U.esc(r.confidence || '—') + '</b></span><span>向谁确认 <b>' + U.esc(r.confirmWith || '—') + '</b></span></div>' +
        (notForMe ? U.banner('warn', '适用对象为研究生/硕士/博士，与本科档案不符，<b>不适用</b>。') : '') +
        (r.note ? '<p class="muted">' + U.esc(r.note) + '</p>' : '') +
        '<div class="taglist">' + (r.conditions || []).map(function (c) { return '<span class="tag">' + U.esc(c) + '</span>'; }).join('') + (r.materials || []).map(function (m) { return '<span class="tag">材料·' + U.esc(m) + '</span>'; }).join('') + '</div>' +
        (r.materialExcerpt ? '<div class="excerpt">' + U.esc(r.materialExcerpt) + '</div>' : '') +
        '<div class="btn-row"><button class="btn btn-sm btn-ghost" data-ex>原文依据</button>' + U.sourceBtn(r.sourceId) +
        (r.status === 'pending' ? '<button class="btn btn-sm" data-q>向' + U.esc(r.confirmWith || '主管部门') + '确认的3个问题</button>' : '') +
        (r.status === 'conflict' ? '<button class="btn btn-sm btn-seal" data-resolve>确认最新版</button>' : '') +
        (isNational ? '' : '<button class="btn btn-sm btn-ghost" data-del>删除</button>') + '</div>' +
        '<div class="excerpt" hidden data-ex-body>' + U.esc(r.excerpt || '无原文片段') + '</div>' +
        (r.status === 'pending' ? '<div class="questions" hidden><b>向' + U.esc(r.confirmWith || '主管部门') + '确认时要问的 3 个问题：</b><ol>' + (r.confirmQuestions || P.buildQuestions(r.item, r.confirmWith, r.deadline, r.audience)).map(function (q) { return '<li>' + U.esc(q) + '</li>'; }).join('') + '</ol></div>' : '') +
        (r.status === 'conflict' ? '<div class="conflict-note">两份文件不一致' + (r.conflictsWith && r.conflictsWith.length ? '（关联 ' + r.conflictsWith.length + ' 条）' : '') + '，请向' + U.esc(r.confirmWith || '发文部门') + '确认现行有效版本后再执行。' + (r.deadlineText && r.deadlineText.indexOf('/') >= 0 ? ' 文本内矛盾日期：' + U.esc(r.deadlineText) : '') + '</div>' : '');
      var ex = div.querySelector('[data-ex-body]');
      div.querySelector('[data-ex]').onclick = function () { ex.hidden = !ex.hidden; };
      var q = div.querySelector('.questions'); var qb = div.querySelector('[data-q]'); if (qb) qb.onclick = function () { q.hidden = !q.hidden; };
      var db = div.querySelector('[data-del]'); if (db) db.onclick = function () { U.confirmModal('删除规则卡', '确定删除「' + U.esc(r.item) + '」？', function () { S.mutate(function (st) { S.remove(st.rules, r.id); }); UC.views.rules.render(root); U.bindSource(root); }); };
      var rb = div.querySelector('[data-resolve]');
      if (rb) rb.onclick = function () {
        var related = (r.conflictsWith || []).map(S.getRule).filter(Boolean);
        var body = '<p class="muted">选择现行有效版本，另一版本将标记为待确认（已被取代）。</p>' +
          '<div class="btn-row"><button class="btn btn-ink" id="rs-this">以本条为准（' + U.esc(r.deadline || '未提供') + '）</button>' +
          related.map(function (o) { return '<button class="btn" data-rsid="' + U.esc(o.id) + '">以「' + U.esc(o.item) + '」为准（' + U.esc(o.deadline || '未提供') + '）</button>'; }).join('') + '</div>';
        var m = U.modal({ title: '确认最新版', body: body });
        m.el.querySelector('#rs-this').onclick = function () { resolve(r, related); m.close(); };
        related.forEach(function (o) { m.el.querySelector('[data-rsid="' + o.id.replace(/"/g, '') + '"]').onclick = function () { resolve(o, [r].concat(related.filter(function (x) { return x.id !== o.id; }))); m.close(); }; });
        function resolve(keep, others) {
          S.commit(function (st) {
            keep.status = keep.deadline ? 'confirmed' : 'pending'; keep.conflictsWith = [];
            others.forEach(function (o) { o.status = 'pending'; o.note = '已被「' + keep.item + '」取代，待确认'; o.conflictsWith = []; });
          }, '已标记现行版本：' + keep.item); UC.views.rules.render(root); U.bindSource(root);
        }
      };
      return div;
    }
  }
};