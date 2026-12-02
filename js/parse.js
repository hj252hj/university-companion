/* 大学陪伴 · 解析层：本地启发式解析 + 模型 JSON 校验。解析失败→人工确认界面，禁止补猜截止时间。 */
window.UC = window.UC || {};
UC.parse = (function () {
  var S = UC.store, D = UC.data;
  var DAYMAP = { '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '日': 7, '天': 7, '1': 1, '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7 };

  function parseTimetable(text) {
    var lines = (text || '').split(/\n+/).map(function (l) { return l.trim(); }).filter(Boolean);
    var items = [], errors = [], unparsed = [], maxP = (S.state.settings.periodMap || D.periodMapDefault).length;
    var maxW = Math.min(30, (S.state.profile && S.state.profile.semesterWeeks) || 20); /* 与模型校验 w2≤30 统一 */
    lines.forEach(function (line) {
      if (/^[┌├└│┬┼┴─\s?？周课]+$/.test(line)) { unparsed.push({ line: line, reason: '表格框线/表头，无法识别' }); return; }
      var dm = /周([一二三四五六日天1-7])|星期([一二三四五六日天1-7])/.exec(line);
      if (!dm) { unparsed.push({ line: line, reason: '未识别星期' }); return; }
      var day = DAYMAP[dm[1] || dm[2]];
      var pmatch = /第?(\d{1,2})\s*[-–~到,，]\s*(\d{1,2})\s*节/.exec(line) || /第(\d{1,2})\s*节/.exec(line);
      if (!pmatch) { unparsed.push({ line: line, reason: '未识别节次' }); return; }
      var p1 = +pmatch[1], p2 = +(pmatch[2] || pmatch[1]);
      var wm = /第?(\d{1,2})\s*[-–~到]\s*(\d{1,2})\s*周/.exec(line) || /第(\d{1,2})\s*周/.exec(line);
      var w1 = wm ? +wm[1] : 1, w2 = wm ? +(wm[2] || wm[1]) : maxW;
      var weekWarn = !wm;
      var title = line.replace(/周[一二三四五六日天1-7]|星期[一二三四五六日天1-7]/g, '')
        .replace(/第?\d{1,2}\s*[-–~到,，]?\s*\d{0,2}\s*节/g, '')
        .replace(/第?\d{1,2}\s*[-–~到]?\s*\d{0,2}\s*周/g, '').trim();
      var loc = '';
      var lm = /([^\s]*\d{3}[^\s]*)$/.exec(title);
      if (lm) { loc = lm[1]; title = title.slice(0, lm.index).trim(); }
      title = title.replace(/[-–—\s]+$/, '').trim() || '未命名课程';
      var errs = [];
      if (!(day >= 1 && day <= 7)) errs.push('星期非法');
      if (!(p1 >= 1 && p2 <= maxP && p1 <= p2)) errs.push('节次非法（应1–' + maxP + '且起≤止）');
      if (!(w1 >= 1 && w2 <= maxW && w1 <= w2)) errs.push('周次非法（应1–' + maxW + '且起≤止）');
      if (errs.length) { errors.push({ line: line, reason: errs.join('；') }); return; }
      items.push({ day: day, p1: p1, p2: p2, w1: w1, w2: w2, title: title, location: loc, weekWarn: weekWarn });
    });
    return { items: items, errors: errors, unparsed: unparsed, ok: items.length > 0 && errors.length === 0 };
  }

  /* 只接受合法日期（月≤12、日≤当月天数），非法拒绝 */
  function findDates(text) {
    var out = [], re = /(?:(\d{4})\s*年)?\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日/g, m;
    var yearCtx = /(\d{4})\s*年/.exec(text);
    var baseYear = yearCtx ? +yearCtx[1] : (S.state.profile && S.state.profile.semesterStart ? +S.state.profile.semesterStart.slice(0, 4) : new Date().getFullYear());
    while ((m = re.exec(text))) {
      var y = m[1] ? +m[1] : baseYear;
      var mo = +m[2], dd = +m[3];
      if (mo < 1 || mo > 12 || dd < 1 || dd > S.daysInMonth(y, mo)) continue;
      var ds = y + '-' + ('0' + mo).slice(-2) + '-' + ('0' + dd).slice(-2);
      if (S.parseDate(ds)) out.push({ date: ds, inferredYear: !m[1], index: m.index });
    }
    return out;
  }

  /* 归一化事项名：剥离年份前缀与"关于…的通知"套话 */
  function normItem(s) {
    return (s || '')
      .replace(/\d{4}\s*年/g, '')
      .replace(/关于|的补充通知|补充通知|的通知|的规定|的办法|的公告|的细则|演示|（[^）]*）|\([^)]*\)|\s/g, '')
      .replace(/的$/, '').slice(0, 24);
  }

  function extractTime(sen) {
    var m = /([01]?\d|2[0-3])\s*[:：点]\s*([0-5]\d)/.exec(sen);
    if (m) return ('0' + m[1]).slice(-2) + ':' + m[2];
    return null;
  }

  function parseNotice(text, profile) {
    text = (text || '').trim();
    var warnings = [], lines = text.split(/\n+/).map(function (l) { return l.trim(); }).filter(Boolean);
    var titleLine = lines.find(function (l) { return /关于.*的(通知|规定|办法|公告|细则)/.test(l); }) || lines[0] || '';
    var item = titleLine.replace(/^关于/, '').replace(/的(通知|规定|办法|公告|细则).*$/, '').trim();
    /* 标题抽取失败（整句/过长）时按关键词归纳事项名，不整句当标题 */
    if (!item || item.length > 30 || /[，。；、]/.test(item)) {
      if (/奖学金/.test(text)) item = '奖学金评审';
      else if (/转专业/.test(text)) item = '转专业申请';
      else if (/培养方案|学分/.test(text)) item = '培养方案与学分';
      else item = text.slice(0, 20);
    }
    if (!item) item = text.slice(0, 20);
    var sentences = text.split(/[。；;\n]+/).map(function (s) { return s.trim(); }).filter(Boolean);

    var audience = '未明确';
    var am = /适用(?:对象|人群|范围)[：:]\s*([^\n。]+)/.exec(text);
    if (am) audience = am[1].trim();
    else {
      var gm = /(全体[^\n。，]{0,12}|[^\n。，]{0,10}学院[^\n。，]{0,10}本科生|大一|大二|大三|大四|研究生|全日制本科生)/.exec(text);
      if (gm) audience = gm[1].trim();
    }
    var conditions = [], materials = [], materialExcerpt = '';
    sentences.forEach(function (sen) {
      if (/排名|前\d+%|无不及格|无挂科|无处分|四级|CET4|425|绩点|GPA|方可|须符合|申报条件|评选条件/.test(sen) && sen.length < 90) {
        /* 复合条件按顿号/分号逐条拆分评估 */
        var parts = sen.split(/[、；]/).map(function (x) { return x.replace(/^(学业成绩|的学生|者|可申报|方可申报|即可申报)+/g, '').replace(/(的学生|者)?(可申报|方可申报|即可申报).*$/g, '').trim(); }).filter(function (x) { return x.length >= 2; });
        if (parts.length > 1) conditions.push.apply(conditions, parts); else conditions.push(sen);
      }
      if (/提交|报送|提供|携带|材料|申请表|成绩单|证书|证明/.test(sen) && !materialExcerpt) materialExcerpt = sen;
    });
    var matRe = /(申请表|成绩单|获奖证书[^，。、\s]*|证书复印件|证明材料|证明|评议记录|立项申请书|导师意见|复印件|照片|体检表|认定申请表|公示材料)/g, mm;
    while ((mm = matRe.exec(text))) if (materials.indexOf(mm[1]) < 0) materials.push(mm[1]);

    /* 截止只取自"截止/报送/逾期"句；无截止句不拿任意日期当截止 */
    var dlSentences = sentences.filter(function (s) { return /截止|前报送|前提交|逾期|之前/.test(s); });
    var dlDates = [], dlTime = null, rangeNote = null;
    dlSentences.forEach(function (s) {
      /* 起止区间"X月X日至Y月Y日 / X日至Y日"：取结束日为截止候选，不直接判冲突 */
      var rangeRe = /(?:(\d{4})\s*年)?\s*(?:(\d{1,2})\s*月\s*(\d{1,2})\s*日)?\s*[至到—–-]+\s*(?:(\d{4})\s*年)?\s*(?:(\d{1,2})\s*月)?\s*(\d{1,2})\s*日/.exec(s);
      var hasRange = /[至到—–-]/.test(s) && /日/.test(s) && rangeRe && /月|日/.test(s);
      if (hasRange) {
        var datesInRange = findDates(s);
        if (datesInRange.length >= 2) {
          var endD = datesInRange[datesInRange.length - 1].date;
          if (dlDates.indexOf(endD) < 0) dlDates.push(endD);
          rangeNote = '检测到起止区间，按结束日 ' + endD + ' 作为截止，请确认';
          return;
        }
      }
      findDates(s).forEach(function (d) { if (dlDates.indexOf(d.date) < 0) dlDates.push(d.date); });
      if (!dlTime) dlTime = extractTime(s);
    });
    if (rangeNote) warnings.push({ type: 'date-range', text: rangeNote });
    var uniq = dlDates.filter(function (v, i, a) { return a.indexOf(v) === i; });
    var deadline = null, deadlineText = '未提供';
    if (uniq.length === 1) { deadline = uniq[0]; deadlineText = deadline + (dlTime ? ' ' + dlTime : ''); }
    else if (uniq.length > 1) { warnings.push({ type: 'date-conflict', text: '截止句内出现多个不一致日期：' + uniq.join(' / ') + '，需确认最新版' }); deadlineText = uniq.join(' / '); }
    else warnings.push({ type: 'missing-date', text: '未识别到截止时间，显示"未提供"，不自动补猜' });
    if (deadline && findDates(text).some(function (d) { return d.inferredYear && d.date === deadline; })) warnings.push({ type: 'year-inferred', text: '年份按当前学期推断，请向发文部门确认' });

    var crossCollege = false;
    if (profile && profile.college && /学院/.test(audience) && audience.indexOf(profile.college) < 0) {
      crossCollege = true; warnings.push({ type: 'cross-college', text: '适用对象「' + audience + '」与档案学院「' + profile.college + '」不一致，可能不适用' });
    }

    var confirmWith = /学生处|资助|奖学金/.test(text) ? '学生处 / 辅导员' : (/教务处|选课|学分|转专业/.test(text) ? '教务处' : (/学院/.test(text) ? '所在学院教学办' : '发文部门'));
    var confidence = (deadline && conditions.length && audience !== '未明确') ? 'high' : ((deadline || conditions.length) ? 'medium' : 'low');
    var status = 'pending';
    if (uniq.length > 1) status = 'conflict';
    else if (crossCollege) status = 'pending';
    else if (deadline && conditions.length && audience !== '未明确') status = 'confirmed'; /* confirmed 要求人群明确 */

    var excerpt = (dlSentences[0] || conditions[0] || sentences[0] || text).slice(0, 220);
    var rule = {
      item: item, audience: audience, conditions: conditions.slice(0, 6), materials: materials, materialExcerpt: materialExcerpt,
      deadline: deadline, deadlineTime: dlTime, deadlineText: deadlineText, excerpt: excerpt, confidence: confidence,
      status: status, confirmWith: confirmWith, crossCollege: crossCollege, datesFound: uniq,
      confirmQuestions: buildQuestions(item, confirmWith, deadline, audience)
    };
    return { rule: rule, warnings: warnings, titleLine: titleLine };
  }

  function buildQuestions(item, who, deadline, audience) {
    return [
      '「' + item + '」的现行有效版本是哪一份？' + (deadline ? '截止时间是否确为 ' + deadline + '？' : '确切截止时间是什么？'),
      '适用对象是否包含我（' + (audience || '本学院本年级') + '）？有无附加限制？',
      '材料清单、报送窗口与经办人联系方式？逾期是否可补交？'
    ];
  }

  function detectConflicts(newRule, existing) {
    var key = normItem(newRule.item), out = [];
    (existing || []).forEach(function (r) {
      if (normItem(r.item) !== key || r.id === newRule.id) return;
      var diff = [];
      if (r.deadline !== newRule.deadline) diff.push('截止时间 ' + (r.deadline || '未提供') + ' → ' + (newRule.deadline || '未提供'));
      if ((r.conditions || []).join('|') !== (newRule.conditions || []).join('|')) diff.push('条件不一致');
      if (diff.length) out.push({ ruleId: r.id, item: r.item, diff: diff });
    });
    return out;
  }

  function parseComprehensive(text) {
    var weights = {}, re = /([一-龥A-Za-z]{2,8})\s*[：:占（(]*\s*(\d{1,3})\s*%/g, m;
    while ((m = re.exec(text || ''))) { var k = m[1].replace(/[占（(：:]/g, ''); weights[k] = +m[2]; }
    var keys = Object.keys(weights);
    return { weights: keys.length ? weights : null, ok: keys.length >= 2, raw: text };
  }

  function normText(s) { return (s || '').replace(/\s+/g, ''); }
  /* 模型输出校验：excerpt 必须是粘贴原文规范化子串；deadline 必须在原文日期集合中 */
  function validateRuleJSON(o, ctx) {
    var errs = [];
    if (!o || typeof o !== 'object') return ['不是对象'];
    if (typeof o.item !== 'string' || !o.item) errs.push('缺 item');
    if (typeof o.audience !== 'string') errs.push('缺 audience');
    if (!Array.isArray(o.conditions)) errs.push('conditions 应为数组');
    if (!Array.isArray(o.materials)) errs.push('materials 应为数组');
    if (o.deadline !== null && !/^\d{4}-\d{2}-\d{2}$/.test(o.deadline || '')) errs.push('deadline 应为 YYYY-MM-DD 或 null');
    if (['high', 'medium', 'low'].indexOf(o.confidence) < 0) errs.push('confidence 非法');
    if (['confirmed', 'national', 'pending', 'conflict'].indexOf(o.status) < 0) errs.push('status 非法');
    if (typeof o.excerpt !== 'string') errs.push('缺 excerpt');
    if (ctx && typeof o.excerpt === 'string') {
      if (normText(o.excerpt).length < 8) errs.push('excerpt 过短（<8 字）');
      else if (normText(ctx.text).indexOf(normText(o.excerpt)) < 0) errs.push('excerpt 不是粘贴原文的子串');
    }
    /* deadline 须取自截止句日期集而非全文任意日期 */
    var dlSet = ctx && ctx.deadlineDates ? ctx.deadlineDates : (ctx ? ctx.dates : []);
    if (ctx && o.deadline && (dlSet || []).indexOf(o.deadline) < 0) errs.push('deadline 不在截止句日期集合中');
    if (ctx && o.deadline && o.excerpt && !ctx.allowExcerptNoDeadline) {
      var dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(o.deadline);
      var cn = dm ? (+dm[1]) + '年' + (+dm[2]) + '月' + (+dm[3]) + '日' : o.deadline;
      if (normText(o.excerpt).indexOf(normText(o.deadline)) < 0 && normText(o.excerpt).indexOf(normText(cn)) < 0) errs.push('excerpt 未含截止日期串');
    }
    /* confirmed 须条件非空+人群明确+deadline 非空 */
    if (o.status === 'confirmed' && (!(o.conditions || []).length || !o.audience || o.audience === '未明确' || !o.deadline)) errs.push('confirmed 须条件非空+人群明确+deadline 非空');
    return errs;
  }
  function validateTimetableJSON(arr) {
    var errs = [], maxP = (S.state.settings.periodMap || D.periodMapDefault).length;
    function isInt(v) { return typeof v === 'number' && isFinite(v) && Math.floor(v) === v; }
    if (!Array.isArray(arr)) return ['不是数组'];
    arr.forEach(function (it, i) {
      if (!isInt(it.day) || !(it.day >= 1 && it.day <= 7)) errs.push('第' + (i + 1) + '条星期非法');
      if (!isInt(it.p1) || !isInt(it.p2) || !(it.p1 >= 1 && it.p2 <= maxP && it.p1 <= it.p2)) errs.push('第' + (i + 1) + '条节次非法');
      if (!isInt(it.w1) || !isInt(it.w2) || !(it.w1 >= 1 && it.w2 >= it.w1 && it.w2 <= 30)) errs.push('第' + (i + 1) + '条周次非法（须整数且 w2≤30）');
      if (typeof it.title !== 'string' || !it.title) errs.push('第' + (i + 1) + '条缺课程名');
    });
    return errs;
  }

  return { parseTimetable: parseTimetable, parseNotice: parseNotice, detectConflicts: detectConflicts, parseComprehensive: parseComprehensive, validateRuleJSON: validateRuleJSON, validateTimetableJSON: validateTimetableJSON, findDates: findDates, normItem: normItem, buildQuestions: buildQuestions, normText: normText };
})();