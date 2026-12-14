(function () {
  var D = window.DASH; if (!D) return;
  var T = {
    en: { all: 'All', year: 'Year', region: 'Region', product: 'Product line', rev: 'Revenue', gp: 'Gross profit', ebit: 'Operating profit (EBIT)', np: 'Net profit', cfo: 'Operating cash flow', util: 'Opex budget utilisation',
      vsB: 'vs budget', vsPY: 'vs prior year', gm: 'margin', unalloc: 'Shown at total level only: corporate costs are not allocated to products or regions', fullyear: 'Full year, all segments',
      act: 'Actual', bud: 'Budget', py: 'Prior-year actual', m: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
      q1: 'Where did revenue land against plan, month by month?', q2: 'What explains the gap between budget and actual profit?', q3: 'Which regions drove the variance? Click a bar to drill into product lines.',
      q4: 'Which cost lines are over budget?', q5: 'Are margins recovering through the year?', q6: 'Is the business generating cash after investment and financing?',
      t1: 'Monthly revenue: actual vs budget', t2b: 'Gross-profit bridge: budget to actual', t2: 'EBIT bridge: budget to actual', t3: 'Revenue by region', t3p: 'Revenue by product line — ', t4: 'Operating expenses: actual vs budget', t5: 'Margin trend', t6: 'Cash flow by month',
      up: 'Drill up', pts: 'pts', sarm: 'SAR m', bGP: 'Budget GP', aGP: 'Actual GP', bE: 'Budget EBIT', aE: 'Actual EBIT', revEff: 'Revenue', mRate: 'Margin rate', opex: 'Opex', gmL: 'Gross margin', ebitL: 'EBIT margin', CFO: 'Operating', CFI: 'Investing', CFF: 'Financing' },
    ar: { all: 'الكل', year: 'السنة', region: 'المنطقة', product: 'خط المنتجات', rev: 'الإيرادات', gp: 'إجمالي الربح', ebit: 'الربح التشغيلي', np: 'صافي الربح', cfo: 'التدفق النقدي التشغيلي', util: 'نسبة استخدام ميزانية المصروفات',
      vsB: 'مقابل الميزانية', vsPY: 'مقابل العام السابق', gm: 'هامش', unalloc: 'يظهر على المستوى الإجمالي فقط: التكاليف المركزية غير موزعة على المنتجات أو المناطق', fullyear: 'السنة كاملة، كل القطاعات',
      act: 'الفعلي', bud: 'الميزانية', py: 'فعلي العام السابق', m: ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'],
      q1: 'أين استقرت الإيرادات مقارنة بالخطة شهراً بشهر؟', q2: 'ما الذي يفسر الفجوة بين الربح المخطط والفعلي؟', q3: 'أي المناطق صنعت الانحراف؟ اضغط على العمود للتعمق في خطوط المنتجات.',
      q4: 'أي بنود التكاليف تجاوزت الميزانية؟', q5: 'هل تتعافى الهوامش خلال السنة؟', q6: 'هل تولّد الشركة نقداً بعد الاستثمار والتمويل؟',
      t1: 'الإيرادات الشهرية: الفعلي مقابل الميزانية', t2b: 'جسر إجمالي الربح: من الميزانية إلى الفعلي', t2: 'جسر الربح التشغيلي: من الميزانية إلى الفعلي', t3: 'الإيرادات حسب المنطقة', t3p: 'الإيرادات حسب خط المنتجات — ', t4: 'المصروفات التشغيلية: الفعلي مقابل الميزانية', t5: 'اتجاه الهوامش', t6: 'التدفقات النقدية الشهرية',
      up: 'رجوع للمستوى الأعلى', pts: 'نقطة', sarm: 'مليون ريال', bGP: 'الربح الإجمالي المخطط', aGP: 'الربح الإجمالي الفعلي', bE: 'الربح المخطط', aE: 'الربح الفعلي', revEff: 'الإيرادات', mRate: 'معدل الهامش', opex: 'المصروفات', gmL: 'هامش الربح الإجمالي', ebitL: 'هامش الربح التشغيلي', CFO: 'تشغيلية', CFI: 'استثمارية', CFF: 'تمويلية' }
  };
  var S = { year: String(D.years[D.years.length - 1]), r: -1, p: -1, drill: -1 }, charts = [];
  var $ = function (id) { return document.getElementById(id); };
  var sum = function (a) { return a.reduce(function (x, y) { return x + y; }, 0); };
  function series(key, year, sc, p, r) {
    var out = new Array(12).fill(0), Y = D[key][year]; if (!Y) return out;
    Y[sc].forEach(function (rows, pi) { if (p >= 0 && pi !== p) return; rows.forEach(function (m, ri) { if (r >= 0 && ri !== r) return; m.forEach(function (v, i) { out[i] += v; }); }); });
    return out;
  }
  function corp(key, year, sc) { var o = D[key][year][sc]; if (Array.isArray(o)) return o; var out = new Array(12).fill(0); Object.keys(o).forEach(function (k) { o[k].forEach(function (v, i) { out[i] += v; }); }); return out; }
  function fmtM(v) { return WA.fmt(v / 1000, 'num'); }
  function pct(v) { return '<bdi>' + (v >= 0 ? '+' : '−') + WA.fmt(Math.abs(v), 'pct') + '</bdi>'; }
  function cls(v, good) { return (good ? v >= 0 : v <= 0) ? 'up' : 'down'; }
  function fillSel() {
    var t = T[WA.lang];
    $('d-year').innerHTML = D.years.slice().reverse().map(function (y) { return '<option value="' + y + '"' + (String(y) === S.year ? ' selected' : '') + '>FY' + y + '</option>'; }).join('');
    $('d-reg').innerHTML = '<option value="-1">' + t.all + '</option>' + D.regions[WA.lang].map(function (n, i) { return '<option value="' + i + '"' + (i === S.r ? ' selected' : '') + '>' + n + '</option>'; }).join('');
    $('d-prod').innerHTML = '<option value="-1">' + t.all + '</option>' + D.products[WA.lang].map(function (n, i) { return '<option value="' + i + '"' + (i === S.p ? ' selected' : '') + '>' + n + '</option>'; }).join('');
    ['l-year', 'l-reg', 'l-prod'].forEach(function (id, i) { $(id).textContent = [t.year, t.region, t.product][i]; });
  }
  function draw() {
    var t = T[WA.lang], y = S.year, py = String(+y - 1), total = S.r < 0 && S.p < 0;
    var ra = series('rev', y, 'a', S.p, S.r), rb = series('rev', y, 'b', S.p, S.r), ca = series('cogs', y, 'a', S.p, S.r), cb = series('cogs', y, 'b', S.p, S.r);
    var rpy = D.rev[py] ? series('rev', py, 'a', S.p, S.r) : null;
    var oa = corp('opex', y, 'a'), ob = corp('opex', y, 'b'), da = corp('da', y, 'a'), dab = corp('da', y, 'b');
    var ia = corp('int', y, 'a'), ib = corp('int', y, 'b'), xa = corp('tax', y, 'a'), xb = corp('tax', y, 'b');
    var R = sum(ra), RB = sum(rb), GP = R - sum(ca), GPB = RB - sum(cb), O = sum(oa), OB = sum(ob);
    var E = GP - O - sum(da), EB = GPB - OB - sum(dab), NP = E - sum(ia) - sum(xa), NPB = EB - sum(ib) - sum(xb);
    var cf = D.cash[y], CFO = sum(cf.Operating);
    var k = [
      [t.rev, fmtM(R), '<i class="' + cls(R / RB - 1, 1) + '">' + pct(R / RB - 1) + '</i> ' + t.vsB + (rpy ? ' · <i class="' + cls(R / sum(rpy) - 1, 1) + '">' + pct(R / sum(rpy) - 1) + '</i> ' + t.vsPY : ''), 1],
      [t.gp, fmtM(GP), t.gm + ' ' + WA.fmt(GP / R, 'pct') + ' · <i class="' + cls(GP / R - GPB / RB, 1) + '">' + '<bdi>' + ((GP / R - GPB / RB) * 100 >= 0 ? '+' : '−') + WA.fmt(Math.abs((GP / R - GPB / RB) * 100), 'num') + '</bdi> ' + t.pts + '</i> ' + t.vsB, 1],
      [t.ebit, total ? fmtM(E) : '—', total ? t.gm + ' ' + WA.fmt(E / R, 'pct') + ' · <i class="' + cls(E / EB - 1, 1) + '">' + pct(E / EB - 1) + '</i> ' + t.vsB : t.unalloc, total],
      [t.np, total ? fmtM(NP) : '—', total ? '<i class="' + cls(NP / NPB - 1, 1) + '">' + pct(NP / NPB - 1) + '</i> ' + t.vsB : t.unalloc, total],
      [t.cfo, fmtM(CFO), t.fullyear + (total ? ' · ' + WA.fmt(CFO / NP, 'x') + ' ' + t.np : ''), 1],
      [t.util, WA.fmt(O / OB, 'pct'), '<i class="' + cls(O - OB, 0) + '"><bdi>' + (O - OB >= 0 ? '+' : '−') + fmtM(Math.abs(O - OB)) + '</bdi> ' + t.sarm + '</i>', 1]];
    $('d-kpi').innerHTML = k.map(function (c) { return '<div class="dkc' + (c[3] ? '' : ' off') + '"><span>' + c[0] + '</span><b>' + c[1] + '</b><em>' + c[2] + '</em></div>'; }).join('');
    charts.forEach(function (c) { c.destroy(); }); charts = [];
    var M = T[WA.lang].m, toM = function (a) { return a.map(function (v) { return v / 1000; }); };
    var ds1 = [{ label: t.act, data: toM(ra), color: 'navy' }, { label: t.bud, data: toM(rb), type: 'line', color: 'gold' }];
    if (rpy) ds1.push({ label: t.py, data: toM(rpy), type: 'line', color: 'slate', dash: true, fill: false });
    charts.push(new Chart($('dc1'), WA.build({ type: 'bar', labels: M, datasets: ds1, y: { fmt: 'num', title: { en: 'SAR m', ar: 'مليون ريال' } } })));
    $('dt2').textContent = total ? t.t2 : t.t2b;
    var revEff = (R - RB) * (GPB / RB), rate = GP - R * (GPB / RB);
    var steps = total ? [{ v: EB / 1000, kind: 'total' }, { v: revEff / 1000 }, { v: rate / 1000 }, { v: -(O - OB + sum(da) - sum(dab)) / 1000 }, { kind: 'total' }]
                      : [{ v: GPB / 1000, kind: 'total' }, { v: revEff / 1000 }, { v: rate / 1000 }, { kind: 'total' }];
    var lab = total ? [t.bE, t.revEff, t.mRate, t.opex, t.aE] : [t.bGP, t.revEff, t.mRate, t.aGP];
    charts.push(new Chart($('dc2'), WA.build({ type: 'waterfall', labels: lab, steps: steps, y: { fmt: 'num' } })));
    // region drill
    var dr = S.drill, l3, a3, b3;
    if (dr < 0) {
      l3 = D.regions[WA.lang]; a3 = l3.map(function (_, ri) { return S.r >= 0 && ri !== S.r ? 0 : sum(series('rev', y, 'a', S.p, ri)) / 1000; });
      b3 = l3.map(function (_, ri) { return S.r >= 0 && ri !== S.r ? 0 : sum(series('rev', y, 'b', S.p, ri)) / 1000; });
      $('dt3').textContent = t.t3; $('d-up').hidden = true;
    } else {
      l3 = D.products[WA.lang]; a3 = l3.map(function (_, pi) { return S.p >= 0 && pi !== S.p ? 0 : sum(series('rev', y, 'a', pi, dr)) / 1000; });
      b3 = l3.map(function (_, pi) { return S.p >= 0 && pi !== S.p ? 0 : sum(series('rev', y, 'b', pi, dr)) / 1000; });
      $('dt3').textContent = t.t3p + D.regions[WA.lang][dr]; $('d-up').hidden = false;
    }
    var c3 = new Chart($('dc3'), WA.build({ type: 'bar', labels: l3, datasets: [{ label: t.act, data: a3, color: 'navy' }, { label: t.bud, data: b3, color: 'gold2' }], y: { fmt: 'num' } }));
    c3.options.onClick = function (e, els) { if (S.drill < 0 && els.length) { S.drill = els[0].index; draw(); } };
    c3.options.onHover = function (e, els) { e.native.target.style.cursor = S.drill < 0 && els.length ? 'pointer' : 'default'; };
    charts.push(c3);
    var ol = D.opexLines[WA.lang], oA = D.opexKeys.map(function (kk) { return sum(D.opex[y].a[kk]) / 1000; }), oB = D.opexKeys.map(function (kk) { return sum(D.opex[y].b[kk]) / 1000; });
    charts.push(new Chart($('dc4'), WA.build({ type: 'bar', indexAxis: 'y', labels: ol, datasets: [{ label: t.act, data: oA, color: 'navy' }, { label: t.bud, data: oB, color: 'gold2' }], y: { fmt: 'num' } })));
    var gm = ra.map(function (v, i) { return (v - ca[i]) / v; }), ds5 = [{ label: t.gmL, data: gm, type: 'line', color: 'navy' }];
    if (total) ds5.push({ label: t.ebitL, data: ra.map(function (v, i) { return (v - ca[i] - oa[i] - da[i]) / v; }), type: 'line', color: 'gold' });
    charts.push(new Chart($('dc5'), WA.build({ type: 'line', labels: M, datasets: ds5, y: { fmt: 'pct', zero: false } })));
    charts.push(new Chart($('dc6'), WA.build({ type: 'bar', stacked: true, labels: M, datasets: [
      { label: t.CFO, data: toM(cf.Operating), color: 'navy' }, { label: t.CFI, data: toM(cf.Investing), color: 'gold' }, { label: t.CFF, data: toM(cf.Financing), color: 'slate' }], y: { fmt: 'num' } })));
    ['dt1', 'dt4', 'dt5', 'dt6'].forEach(function (id, i) { $(id).textContent = [t.t1, t.t4, t.t5, t.t6][i]; });
    ['dq1', 'dq2', 'dq3', 'dq4', 'dq5', 'dq6'].forEach(function (id, i) { $(id).textContent = t['q' + (i + 1)]; });
    $('d-up').textContent = t.up;
  }
  function init() {
    if (!window.Chart || !window.WA || !WA.lang) return setTimeout(init, 50);
    fillSel();
    $('d-year').addEventListener('change', function (e) { S.year = e.target.value; draw(); });
    $('d-reg').addEventListener('change', function (e) { S.r = +e.target.value; S.drill = -1; draw(); });
    $('d-prod').addEventListener('change', function (e) { S.p = +e.target.value; draw(); });
    $('d-up').addEventListener('click', function () { S.drill = -1; draw(); });
    WA.onLang.push(function () { fillSel(); draw(); });
    draw();
  }
  init();
})();
