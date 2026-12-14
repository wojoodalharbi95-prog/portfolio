/* Receivables early-warning dashboard (flagship project) */
(function () {
  var D = window.EWS; if (!D) return;
  var $ = function (id) { return document.getElementById(id); }, charts = {};
  var t = function (en, ar) { return WA.lang === 'ar' ? ar : en; };
  var num = function (x, f) { return '<bdi dir="ltr">' + (isFinite(x) ? WA.fmt(x, f) : '—') + '</bdi>'; };
  var sum = function (a) { return a.reduce(function (x, y) { return x + y; }, 0); };
  var nm = function (k) { return (D.names[k] || [k, k])[WA.lang === 'ar' ? 1 : 0]; };
  var BANDS = ['High', 'Medium', 'Low'], BC = { High: 'neg', Medium: 'amber', Low: 'pos' };
  function chart(id, cfg) { if (charts[id]) charts[id].destroy(); if ($(id)) charts[id] = new Chart($(id), cfg); }
  function opts(sel, list) { var cur = sel.value; sel.innerHTML = '<option value="">' + t('All', 'الكل') + '</option>' + list.map(function (x) { return '<option value="' + x + '">' + nm(x) + '</option>'; }).join(''); sel.value = cur; }
  function render() {
    opts($('e-reg'), D.regions); opts($('e-seg'), D.segments);
    var reg = $('e-reg').value, seg = $('e-seg').value;
    var R = D.inv.filter(function (r) { return (!reg || r.reg === reg) && (!seg || r.seg === seg); });
    var hi = R.filter(function (r) { return r.band === 'High'; });
    var tot = sum(R.map(function (r) { return r.amt; })) / 1000, exp = sum(R.map(function (r) { return r.exp; })) / 1000, hv = sum(hi.map(function (r) { return r.amt; })) / 1000;
    var ams = {}; hi.forEach(function (r) { ams[r.am] = 1; });
    $('e-k').innerHTML = [[t('Open invoices', 'الفواتير المفتوحة'), num(R.length, 'int'), num(tot) + ' ' + t('SAR m', 'مليون ريال')],
      [t('High-risk invoices', 'فواتير عالية المخاطر'), num(hi.length, 'int'), num(hv) + ' ' + t('SAR m', 'مليون ريال')],
      [t('Expected late value, SAR m', 'القيمة المتوقع تأخرها (مليون ريال)'), num(exp), num(tot ? exp / tot : 0, 'pct') + ' ' + t('of open book', 'من الرصيد المفتوح')],
      [t('Alerts to send', 'التنبيهات المطلوبة'), num(Object.keys(ams).length, 'int'), t('account managers', 'مديري حسابات')]]
      .map(function (k) { return '<div class="dkc"><span>' + k[0] + '</span><b>' + k[1] + '</b><em>' + k[2] + '</em></div>'; }).join('');
    chart('e-c1', WA.build({ type: 'bar', labels: BANDS.map(function (b) { return nm(b); }), datasets: [{ label: t('Open value, SAR m', 'القيمة المفتوحة، مليون ريال'), data: BANDS.map(function (b) { return sum(R.filter(function (r) { return r.band === b; }).map(function (r) { return r.amt; })) / 1000; }), colors: BANDS.map(function (b) { return BC[b]; }) },
      { label: t('Expected late, SAR m', 'المتوقع تأخره، مليون ريال'), data: BANDS.map(function (b) { return sum(R.filter(function (r) { return r.band === b; }).map(function (r) { return r.exp; })) / 1000; }), color: 'navy' }], y: { fmt: 'num' } }));
    var bc = {}; R.forEach(function (r) { bc[r.cust] = (bc[r.cust] || 0) + r.exp; });
    var top = Object.keys(bc).map(function (k) { return [k, bc[k] / 1000]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 10);
    chart('e-c2', WA.build({ type: 'bar', indexAxis: 'y', labels: top.map(function (x) { return x[0]; }), datasets: [{ label: t('Expected late, SAR m', 'المتوقع تأخره، مليون ريال'), data: top.map(function (x) { return x[1]; }), color: 'gold' }], y: { fmt: 'two' } }));
    var segs = D.segments.map(function (s) { var rr = R.filter(function (r) { return r.seg === s; }); var a = sum(rr.map(function (r) { return r.amt; })); return [s, a ? sum(rr.map(function (r) { return r.exp; })) / a : 0]; });
    chart('e-c3', WA.build({ type: 'bar', labels: segs.map(function (x) { return nm(x[0]); }), datasets: [{ label: t('Expected late as % of open value', 'نسبة المتوقع تأخره من القيمة المفتوحة'), data: segs.map(function (x) { return x[1]; }), colors: segs.map(function (x) { return x[1] > 0.2 ? 'neg' : x[1] > 0.12 ? 'amber' : 'navy'; }) }], y: { fmt: 'pct' } }));
    var BK = [[-999, 0, t('Overdue', 'متأخرة')], [0, 30, t('0–30 days', '0–30 يوماً')], [31, 60, t('31–60 days', '31–60 يوماً')], [61, 90, t('61–90 days', '61–90 يوماً')], [91, 999, t('Over 90 days', 'أكثر من 90 يوماً')]];
    chart('e-c4', WA.build({ type: 'bar', stacked: true, labels: BK.map(function (b) { return b[2]; }), datasets: BANDS.map(function (bd) {
      return { label: nm(bd), color: BC[bd], stack: 's', data: BK.map(function (b) { return sum(R.filter(function (r) { return r.band === bd && r.due >= b[0] && r.due <= b[1]; }).map(function (r) { return r.amt; })) / 1000; }) }; }), y: { fmt: 'num' } }));
    var list = hi.slice().sort(function (a, b) { return b.score - a.score; }).slice(0, 12);
    $('e-tbl').innerHTML = '<thead><tr><th>' + t('Invoice', 'الفاتورة') + '</th><th>' + t('Customer', 'العميل') + '</th><th>' + t('Segment', 'القطاع') + '</th><th class="n">' + t('Due in (days)', 'الاستحقاق بعد (يوم)') + '</th><th class="n">' + t('Amount, SAR k', 'المبلغ، ألف ريال') + '</th><th class="n">' + t('Risk', 'المخاطر') + '</th><th>' + t('Owner', 'المسؤول') + '</th></tr></thead><tbody>' +
      (list.length ? list.map(function (r) { return '<tr><td>' + r.id + '</td><td>' + r.cust + '</td><td>' + nm(r.seg) + '</td><td class="n">' + num(r.due, 'int') + '</td><td class="n">' + num(r.amt, 'num') + '</td><td class="n"><b class="down">' + num(r.score, 'pct') + '</b></td><td>' + r.am + '</td></tr>'; }).join('')
        : '<tr><td colspan="7">' + t('No high-risk invoices for this selection.', 'لا توجد فواتير عالية المخاطر لهذا الاختيار.') + '</td></tr>') + '</tbody>';
  }
  function init() {
    if (!window.WA || !WA.lang || !window.Chart) return setTimeout(init, 50);
    ['e-reg', 'e-seg'].forEach(function (id) { $(id).addEventListener('change', render); });
    WA.onLang.push(render); render();
  }
  init();
})();
