/* 大学陪伴 · .ics 日历导出（本地生成，浮动本地时间） */
window.UC = window.UC || {};
UC.ics = (function () {
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function dt(dateStr, hhmm) {
    var d = dateStr.replace(/-/g, ''), t = (hhmm || '09:00').replace(':', '');
    return d + 'T' + t + '00';
  }
  function addMin(hhmm, min) {
    var m = UC.engine.toMin(hhmm) + min;
    return UC.engine.fmtMin(Math.min(m, 23 * 60 + 59));
  }
  function esc(s) { return String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n'); }

  function build(events) {
    var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//university-companion//CN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
    events.forEach(function (e, i) {
      var start = e.start || '19:00', dur = e.durationMin || 60;
      lines.push('BEGIN:VEVENT');
      lines.push('UID:uc-' + Date.now() + '-' + i + '@university-companion');
      lines.push('DTSTAMP:' + dt(UC.store.todayStr(), '00:00') + 'Z');
      lines.push('DTSTART:' + dt(e.date, start));
      lines.push('DTEND:' + dt(e.date, addMin(start, dur)));
      lines.push('SUMMARY:' + esc(e.title));
      if (e.desc) lines.push('DESCRIPTION:' + esc(e.desc));
      lines.push('BEGIN:VALARM', 'TRIGGER:-PT30M', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(e.title), 'END:VALARM');
      lines.push('END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    return lines.join('\r\n');
  }

  function fromExamPlan(plan, startHour) {
    var events = [], h = startHour || 19;
    (plan.days || []).forEach(function (day) {
      var cur = h * 60;
      day.blocks.forEach(function (b) {
        var start = UC.engine.fmtMin(cur);
        events.push({ date: day.date, start: start, durationMin: Math.round(b.hours * 60), title: '复习·' + b.subject, desc: '考试日期 ' + b.examDate + '；预计 ' + b.hours + ' 小时；由考试周作战室本地计算生成' });
        cur += Math.round(b.hours * 60) + 10;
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

  return { build: build, fromExamPlan: fromExamPlan, download: download };
})();