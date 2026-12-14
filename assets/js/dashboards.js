/* Power BI gallery — interactive HTML replicas of dashboards 2–5 (dashboard 1 uses dash.js) */
(function () {
  var D = window.DB; if (!D) return;
  var $ = function (id) { return document.getElementById(id); }, charts = {}, active = 'cfo';
  var t = function (en, ar) { return WA.lang === 'ar' ? ar : en; };
  var num = function (x, f) { return '<bdi dir="ltr">' + (isFinite(x) ? WA.fmt(x, f) : '—') + '</bdi>'; };
  var sum = function (a) { return a.reduce(function (x, y) { return x + y; }, 0); };
  var M = function () { return WA.lang === 'ar' ? ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'] : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']; };
  function chart(id, cfg) { if (charts[id]) charts[id].destroy(); if ($(id)) charts[id] = new Chart($(id), cfg); }
  function kpis(id, items) { $(id).innerHTML = items.map(function (k) { return '<div class="dkc"><span>' + k[0] + '</span><b>' + k[1] + '</b><em>' + (k[2] || '') + '</em></div>'; }).join(''); }
  function opts(sel, list, all) { var cur = sel.value; sel.innerHTML = (all ? '<option value="">' + t('All', 'الكل') + '</option>' : '') + list.map(function (x) { return '<option value="' + x[0] + '">' + x[1] + '</option>'; }).join(''); if (cur) sel.value = cur; }
  var NAMES = D.names;
  var nm = function (k) { return (NAMES[k] || [k, k])[WA.lang === 'ar' ? 1 : 0]; };

  // ---------- D2 variance
  function variance() {
    opts($('v2-dept'), D.depts.map(function (d) { return [d, nm(d)]; }), true); opts($('v2-cat'), D.cats.map(function (c) { return [c, nm(c)]; }), true);
    var dep = $('v2-dept').value, cat = $('v2-cat').value, thr = +$('v2-m').value;
    var rows = D.dept.filter(function (r) { return (!dep || r.dept === dep) && (!cat || r.cat === cat); });
    var by = function (k, m) { return sum(rows.filter(function (r) { return r.month === m; }).map(function (r) { return r[k]; })); };
    var ms = []; for (var m = 1; m <= 12; m++) ms.push(m);
    var B = sum(ms.filter(function (m) { return m <= thr; }).map(function (m) { return by('budget', m); })), A = sum(ms.filter(function (m) { return m <= thr; }).map(function (m) { return by('actual', m); }));
    var FB = sum(ms.map(function (m) { return by('budget', m); })), FF = sum(ms.map(function (m) { return by('forecast', m); })), FA = sum(ms.map(function (m) { return by('actual', m); }));
    kpis('v2-k', [[t('Budget YTD', 'الموازنة حتى تاريخه'), num(B / 1000)], [t('Actual YTD', 'الفعلي حتى تاريخه'), num(A / 1000)], [t('Variance', 'الانحراف'), '<span class="' + (A <= B ? 'up' : 'down') + '">' + num((A - B) / 1000) + '</span>', num((A - B) / B, 'pct')],
      [t('Budget utilisation', 'نسبة الاستخدام'), num(A / B, 'pct')], [t('Full-year forecast (9+3)', 'توقع السنة (9+3)'), num(FF / 1000), num(FF / FB - 1, 'pct') + ' ' + t('vs budget', 'مقابل الموازنة')], [t('Forecast error vs actual', 'خطأ التوقع مقابل الفعلي'), num(FF / FA - 1, 'pct'), t('full year', 'السنة كاملة')]]);
    chart('v2-c1', WA.build({ type: 'bar', labels: M(), datasets: [{ label: t('Budget', 'الموازنة'), data: ms.map(function (m) { return by('budget', m) / 1000; }), color: 'gold2' }, { label: t('Actual', 'الفعلي'), data: ms.map(function (m) { return m <= thr ? by('actual', m) / 1000 : null; }), color: 'navy' }, { label: t('Forecast (9+3)', 'التوقع (9+3)'), data: ms.map(function (m) { return by('forecast', m) / 1000; }), type: 'line', color: 'slate', dash: true, fill: false }], y: { fmt: 'num' } }));
    var dv = D.depts.map(function (d) { var rr = D.dept.filter(function (r) { return r.dept === d && (!cat || r.cat === cat) && r.month <= thr; }); return [d, sum(rr.map(function (r) { return r.actual - r.budget; })) / 1000]; });
    chart('v2-c2', WA.build({ type: 'bar', indexAxis: 'y', labels: dv.map(function (x) { return nm(x[0]); }), datasets: [{ label: t('Variance (actual − budget)', 'الانحراف (الفعلي − الموازنة)'), data: dv.map(function (x) { return x[1]; }), colors: dv.map(function (x) { return x[1] > 0 ? 'neg' : 'pos'; }) }], y: { fmt: 'num' } }));
    var sorted = dv.slice().sort(function (a, b) { return Math.abs(b[1]) - Math.abs(a[1]); }), top = sorted.slice(0, 4), other = sum(sorted.slice(4).map(function (x) { return x[1]; }));
    var Bd = sum(D.dept.filter(function (r) { return (!cat || r.cat === cat) && r.month <= thr; }).map(function (r) { return r.budget; })) / 1000;
    chart('v2-c3', WA.build({ type: 'waterfall', labels: [t('Budget', 'الموازنة')].concat(top.map(function (x) { return nm(x[0]); }), [t('Other', 'أخرى'), t('Actual', 'الفعلي')]), steps: [{ v: Bd, kind: 'total' }].concat(top.map(function (x) { return { v: x[1] }; }), [{ v: other }, { kind: 'total' }]), y: { fmt: 'num', zero: false, min: Math.floor(Math.min(Bd, Bd + sum(top.map(function (x) { return x[1]; })) + other) * 0.9) } }));
    var cells = D.depts.map(function (d) { return '<tr><td>' + nm(d) + '</td>' + D.cats.map(function (c) { var rr = D.dept.filter(function (r) { return r.dept === d && r.cat === c && r.month <= thr; }), b = sum(rr.map(function (r) { return r.budget; })), a = sum(rr.map(function (r) { return r.actual; })), p = a / b - 1; var col = p > .05 ? '#F2D5D6' : p > 0 ? '#FBF0D3' : '#E2F0E8'; return '<td class="n" style="background:' + col + '">' + num(p, 'pct') + '</td>'; }).join('') + '</tr>'; }).join('');
    $('v2-heat').innerHTML = '<thead><tr><th>' + t('Department', 'الإدارة') + '</th>' + D.cats.map(function (c) { return '<th class="n">' + nm(c) + '</th>'; }).join('') + '</tr></thead><tbody>' + cells + '</tbody>';
  }

  // ---------- D3 cash and liquidity
  function cash() {
    var C = D.cash, ms = M();
    kpis('c3-k', [[t('Closing cash Dec-25', 'النقد الختامي ديسمبر 2025'), num(C.cash[11])], [t('Operating cash flow FY2025', 'التدفق التشغيلي 2025'), num(sum(C.cfo))], [t('Free cash flow FY2025', 'التدفق الحر 2025'), num(sum(C.cfo) + sum(C.cfi))],
      [t('Current ratio', 'نسبة التداول'), num(C.current[11], 'x')], [t('Quick ratio', 'النسبة السريعة'), num(C.quick[11], 'x')], [t('Cash conversion cycle', 'دورة التحويل النقدي'), num(D.ccc, 'days') + ' ' + t('days', 'يوماً')]]);
    chart('c3-c1', WA.build({ type: 'bar', stacked: true, labels: ms, datasets: [{ label: t('Operating', 'تشغيلية'), data: C.cfo, color: 'navy', stack: 'a' }, { label: t('Investing', 'استثمارية'), data: C.cfi, color: 'gold', stack: 'a' }, { label: t('Financing', 'تمويلية'), data: C.cff, color: 'slate', stack: 'a' }, { label: t('Cash position', 'رصيد النقد'), data: C.cash, type: 'line', color: 'pos', axis: 'y1' }], y: { fmt: 'num' }, y1: { fmt: 'num', zero: false } }));
    chart('c3-c2', WA.build({ type: 'line', labels: ms, datasets: [{ label: t('Current ratio', 'نسبة التداول'), data: C.current, color: 'navy' }, { label: t('Quick ratio', 'النسبة السريعة'), data: C.quick, color: 'gold' }], y: { fmt: 'x', zero: false } }));
    var wk = C.weeks;
    chart('c3-c3', WA.build({ type: 'bar', labels: wk.map(function (w) { return t('W', 'أ') + w.week; }), datasets: [{ label: t('Receipts', 'المقبوضات'), data: wk.map(function (w) { return w.receipts; }), color: 'pos' }, { label: t('Payments', 'المدفوعات'), data: wk.map(function (w) { return -w.payments; }), color: 'neg' }, { label: t('Closing cash', 'النقد الختامي'), data: wk.map(function (w) { return w.closing; }), type: 'line', color: 'navy', axis: 'y1' }], y: { fmt: 'num' }, y1: { fmt: 'num', zero: false } }));
    chart('c3-c4', WA.build({ type: 'line', labels: ms, datasets: [{ label: t('Receivables', 'الذمم المدينة'), data: C.ar, color: 'sky' }, { label: t('Inventory', 'المخزون'), data: C.inv, color: 'gold' }, { label: t('Payables', 'الذمم الدائنة'), data: C.ap, color: 'slate' }], y: { fmt: 'num', zero: false } }));
  }

  // ---------- D4 procurement and contracts
  function proc() {
    var cats = D.contracts.map(function (c) { return c.cat; }).filter(function (x, i, a) { return a.indexOf(x) === i; });
    opts($('p4-cat'), cats.map(function (c) { return [c, nm(c)]; }), true);
    var cat = $('p4-cat').value, list = D.contracts.filter(function (c) { return !cat || c.cat === cat; });
    var spend25 = function (c) { return sum(Object.keys(c.spend).map(function (k) { return c.spend[k]; })); };
    var V = sum(list.map(function (c) { return c.value; })), S = sum(list.map(spend25)), cum = sum(list.map(function (c) { return c.spent_prior + spend25(c); }));
    var util = function (c) { return (c.spent_prior + spend25(c)) / c.value; }, high = list.filter(function (c) { return util(c) >= .9; }).length;
    var asof = new Date('2025-12-31'), exp = list.filter(function (c) { var e = new Date(c.end); return e >= asof && (e - asof) / 864e5 <= 90; }).length;
    kpis('p4-k', [[t('Active contracts', 'العقود'), num(list.length, 'int')], [t('Total contract value', 'إجمالي قيمة العقود'), num(V / 1000)], [t('Spend FY2025', 'الإنفاق 2025'), num(S / 1000)], [t('Remaining value', 'القيمة المتبقية'), num((V - cum) / 1000)], [t('Contract utilisation', 'استغلال العقود'), num(cum / V, 'pct')], [t('Contracts ≥ 90% used', 'عقود مستغلة ≥ 90%'), num(high, 'int'), num(exp, 'int') + ' ' + t('expire within 90 days', 'تنتهي خلال 90 يوماً')]]);
    var ms = []; for (var m = 1; m <= 12; m++) ms.push(m);
    chart('p4-c1', WA.build({ type: 'bar', labels: M(), datasets: [{ label: t('Invoiced spend', 'الإنفاق المفوتر'), data: ms.map(function (m) { return sum(list.map(function (c) { return c.spend[m] || 0; })) / 1000; }), color: 'navy' }, { label: t('Purchase orders raised', 'أوامر الشراء'), data: ms.map(function (m) { return sum(list.map(function (c) { return c.po[m] || 0; })) / 1000; }), type: 'line', color: 'gold' }], y: { fmt: 'num' } }));
    var top = list.slice().sort(function (a, b) { return util(b) - util(a); }).slice(0, 12);
    chart('p4-c2', WA.build({ type: 'bar', indexAxis: 'y', labels: top.map(function (c) { return c.id; }), datasets: [{ label: t('Utilisation', 'نسبة الاستغلال'), data: top.map(util), colors: top.map(function (c) { return util(c) >= 1 ? 'neg' : util(c) >= .9 ? 'amber' : 'navy'; }) }], y: { fmt: 'pct', max: 1.2 } }));
    var bycat = cats.map(function (c) { return [c, sum(list.filter(function (x) { return x.cat === c; }).map(spend25)) / 1000]; }).filter(function (x) { return x[1] > 0; }).sort(function (a, b) { return b[1] - a[1]; });
    chart('p4-c3', WA.build({ type: 'bar', labels: bycat.map(function (x) { return nm(x[0]); }), datasets: [{ label: t('Spend FY2025', 'الإنفاق 2025'), data: bycat.map(function (x) { return x[1]; }), color: 'sky' }], y: { fmt: 'num' } }));
    var sup = {}; list.forEach(function (c) { var s = sup[c.supplier] || (sup[c.supplier] = { n: 0, otd: 0, rej: 0, pv: 0, sp: 0 }); s.n++; s.otd += c.otd; s.rej += c.rejects; s.pv += c.price_var; s.sp += spend25(c); });
    var pill = function (ok, warn) { return ok ? 'g' : warn ? 'a' : 'r'; };
    $('p4-sup').innerHTML = '<thead><tr><th>' + t('Supplier', 'المورد') + '</th><th class="n">' + t('Spend', 'الإنفاق') + '</th><th class="n">' + t('On-time delivery', 'التسليم في الموعد') + '</th><th class="n">' + t('Rejects', 'المرفوضات') + '</th><th class="n">' + t('Price vs contract', 'السعر مقابل العقد') + '</th></tr></thead><tbody>' + Object.keys(sup).sort().map(function (k) {
      var s = sup[k], o = s.otd / s.n, r = s.rej / s.n, p = s.pv / s.n;
      return '<tr><td>' + k + '</td><td class="n">' + num(s.sp / 1000) + '</td><td class="n"><span class="pill ' + pill(o >= .95, o >= .9) + '">' + num(o, 'pct') + '</span></td><td class="n"><span class="pill ' + pill(r <= .01, r <= .03) + '">' + num(r, 'pct') + '</span></td><td class="n"><span class="pill ' + pill(p <= 0, p <= .02) + '">' + num(p, 'pct') + '</span></td></tr>';
    }).join('') + '</tbody>';
  }

  // ---------- D5 investment performance
  function invest() {
    var I = D.inv, n = +$('i5-p').value, s = I.rp.length - n, rp = I.rp.slice(s), rb = I.rb.slice(s), labs = I.months.slice(s);
    var grow = function (r) { var v = 100, o = [100]; r.forEach(function (x) { v *= 1 + x; o.push(v); }); return o; }, gp = grow(rp), gb = grow(rb);
    var mean = function (a) { return sum(a) / a.length; }, sd = function (a) { var m = mean(a); return Math.sqrt(sum(a.map(function (x) { return (x - m) * (x - m); })) / (a.length - 1)); };
    var annR = Math.pow(gp[gp.length - 1] / 100, 12 / n) - 1, vol = sd(rp) * Math.sqrt(12), sharpe = (annR - .04) / vol;
    var peak = 100, mdd = 0; gp.forEach(function (x) { peak = Math.max(peak, x); mdd = Math.min(mdd, x / peak - 1); });
    var excess = rp.map(function (x, i) { return x - rb[i]; }), te = sd(excess) * Math.sqrt(12);
    kpis('i5-k', [[t('Portfolio return', 'عائد المحفظة'), num(gp[gp.length - 1] / 100 - 1, 'pct'), t('cumulative', 'تراكمي')], [t('Benchmark return', 'عائد المؤشر المرجعي'), num(gb[gb.length - 1] / 100 - 1, 'pct')], [t('Excess return', 'العائد الإضافي'), num(gp[gp.length - 1] / gb[gb.length - 1] - 1, 'pct')],
      [t('Volatility (annualised)', 'التذبذب (سنوي)'), num(vol, 'pct'), t('tracking error ', 'خطأ التتبع ') + num(te, 'pct')], [t('Sharpe ratio', 'نسبة شارب'), num(sharpe, 'two'), t('rf 4.0%', 'العائد الخالي 4.0%')], [t('Maximum drawdown', 'أقصى تراجع'), num(mdd, 'pct')]]);
    chart('i5-c1', WA.build({ type: 'line', labels: [t('Start', 'البداية')].concat(labs), datasets: [{ label: t('Portfolio', 'المحفظة'), data: gp, color: 'navy' }, { label: t('Benchmark', 'المؤشر المرجعي'), data: gb, color: 'gold', dash: true }], y: { fmt: 'num', zero: false } }));
    var last = I.wp.length - 1;
    chart('i5-c2', WA.build({ type: 'bar', labels: D.assets.map(nm), datasets: [{ label: t('Portfolio weight', 'وزن المحفظة'), data: I.wp[last], color: 'navy' }, { label: t('Benchmark weight', 'وزن المؤشر'), data: I.wb[last], color: 'gold2' }], y: { fmt: 'pct' } }));
    var al = D.assets.map(function (_, j) { var a = 0, b = 0; for (var i = s; i < I.rp.length; i++) { a += (I.wp[i][j] - I.wb[i][j]) * (I.rba[i][j] - I.rb[i]); b += I.wb[i][j] * (I.ra[i][j] - I.rba[i][j]); } return [a, b]; });
    chart('i5-c3', WA.build({ type: 'bar', labels: D.assets.map(nm), datasets: [{ label: t('Allocation effect', 'أثر التوزيع'), data: al.map(function (x) { return x[0]; }), color: 'sky' }, { label: t('Selection effect', 'أثر الاختيار'), data: al.map(function (x) { return x[1]; }), color: 'gold' }], y: { fmt: 'pct' } }));
    chart('i5-c4', WA.build({ type: 'bar', labels: labs, datasets: [{ label: t('Monthly excess return', 'العائد الإضافي الشهري'), data: excess, colors: excess.map(function (x) { return x >= 0 ? 'pos' : 'neg'; }) }], y: { fmt: 'pct' } }));
  }

  var RUN = { variance: variance, cash: cash, proc: proc, invest: invest };
  function show(id) {
    active = id;
    document.querySelectorAll('[data-db]').forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-db') === id); });
    document.querySelectorAll('.dbpane').forEach(function (p) { p.hidden = p.id !== 'db-' + id; });
    if (RUN[id]) try { RUN[id](); } catch (e) { console.error(e); }
    if (id === 'cfo' && window.WA) WA.onLang.forEach(function () {});
  }
  function init() {
    if (!window.Chart || !window.WA || !WA.lang) return setTimeout(init, 50);
    document.querySelectorAll('[data-db]').forEach(function (b) { b.addEventListener('click', function () { show(b.getAttribute('data-db')); try { history.replaceState(null, '', '#' + b.getAttribute('data-db') + '-dashboard'); } catch (e) {} }); });
    ['v2-dept', 'v2-cat', 'v2-m'].forEach(function (id) { $(id).addEventListener('change', variance); });
    $('p4-cat').addEventListener('change', proc); $('i5-p').addEventListener('change', invest);
    WA.onLang.push(function () { if (RUN[active]) RUN[active](); });
    var h = (location.hash || '').replace('#', '').replace('-dashboard', ''); show(['cfo', 'variance', 'cash', 'proc', 'invest'].indexOf(h) >= 0 ? h : 'cfo');
  }
  init();
})();
