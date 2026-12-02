/* 大学陪伴 · .ics 日历导出（RFC 5545：折行75字节、真实UTC DTSTAMP、内容哈希UID、跨午夜拆分） */
window.UC = window.UC || {};
UC.ics = (function () {
  var S = UC.store, E = UC.engine;
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function dt(dateStr, hhmm) { return dateStr.replace(/-/g, '') + 'T' + (hhmm || '09:00').replace(':', '') + '00'; }
  function utcStamp(d) {
    d = d || new Date();
    return d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()) + 'T' + pad(d.getUTCHours()) + pad(d.getUTCMinutes()) + pad(d.getUTCSeconds()) + 'Z';
  }
  function shiftDate(dateStr, days) {
    var d = S.parseDate(dateStr); if (!d) return dateStr;
    return S.todayStr(new Date(d.getTime() + days * 86400000));
  }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/\\/g, '\\\\')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,')
      .replace(/\r\n|\r|\n/g, '\\n');
  }
  function hash(str) {
    var h1 = 5381, h2 = 52711;
    for (var i = 0; i < str.length; i++) { var c = str.charCodeAt(i); h1 = ((h1 << 5) + h1 + c) | 0; h2 = ((h2 << 5) + h2 + c) | 0; }
    return (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36);
  }
  /* RFC5545 折行：每行≤75字节，续行以空格开头；按 code point 迭代不切 surrogate/emoji */
  function fold(line) {
    var enc = new TextEncoder();
    if (enc.encode(line).length <= 75) return line;
    var out = '', cur = '', curBytes = 0;
    var chars = Array.from(line); /* code points，不切 emoji */
    for (var i = 0; i < chars.length; i++) {
      var ch = chars[i], b = enc.encode(ch).length;
      if (curBytes + b > 75) { out += cur + '\r\n'; cur = ' '; curBytes = 1; }
      cur += ch; curBytes += b;
    }
    out += cur;
    return out;
  }

  function build(events) {
    var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//university-companion//CN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
    var stamp = utcStamp();
    (events || []).forEach(function (e) {
      var startMin = E.toMin(e.start || '19:00'); if (startMin == null) startMin = 19 * 60;
      var dur = Math.max(1, Math.round(e.durationMin || 60));
      var endMin = startMin + dur;
      var segments = [];
      if (endMin <= 1440) segments.push({ date: e.date, s: startMin, e: endMin });
      else {
        segments.push({ date: e.date, s: startMin, e: 1440 });
        var rest = Math.min(1439, endMin - 1440);
        if (rest > 0) segments.push({ date: shiftDate(e.date, 1), s: 0, e: rest });
      }
      segments.forEach(function (seg, si) {
        var sHH = E.fmtMin(seg.s), eHH = seg.e >= 1440 ? null : E.fmtMin(seg.e);
        var uid = hash(e.date + '|' + e.start + '|' + e.title + '|' + si) + '@university-companion';
        lines.push('BEGIN:VEVENT');
        lines.push('UID:' + uid);
        lines.push('DTSTAMP:' + stamp);
        lines.push('DTSTART:' + dt(seg.date, sHH));
        lines.push('DTEND:' + (eHH ? dt(seg.date, eHH) : dt(shiftDate(seg.date, 1), '00:00')));
        lines.push('SUMMARY:' + esc(e.title));
        if (e.desc) lines.push('DESCRIPTION:' + esc(e.desc));
        lines.push('BEGIN:VALARM', 'TRIGGER:-PT30M', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(e.title), 'END:VALARM');
        lines.push('END:VEVENT');
      });
    });
    lines.push('END:VCALENDAR');
    return lines.map(fold).join('\r\n');
  }

  function fromExamPlan(plan, startHour) {
    var events = [], base = (startHour || 19) * 60;
    (plan.days || []).forEach(function (day) {
      var cur = base;
      day.blocks.forEach(function (b) {
        var dur = Math.max(1, Math.round(b.hours * 60));
        var dayOffset = Math.floor(cur / 1440), startMin = cur % 1440;
        events.push({ date: shiftDate(day.date, dayOffset), start: E.fmtMin(startMin), durationMin: dur, title: '复习·' + b.subject, desc: '考试日期 ' + b.examDate + '；预计 ' + b.hours + ' 小时；由考试周作战室本地计算生成' });
        cur += dur + 10;
      });
    });
    return events;
  }

  function download(filename, text) {
    var blob = new Blob([text], { type: 'text/calendar;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  return { build: build, fromExamPlan: fromExamPlan, download: download, fold: fold, utcStamp: utcStamp, hash: hash };
})();