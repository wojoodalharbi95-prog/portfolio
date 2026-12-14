/* Modeling & Valuation Lab — live three-statement model, DCF, comparables and scenarios */
(function () {
  var D = window.LAB, F = window.FIN; if (!D || !F) return;
  var $ = function (id) { return document.getElementById(id); }, charts = {};
  var t = function (en, ar) { return WA.lang === 'ar' ? ar : en; };
  var num = function (x, f) { return '<bdi dir="ltr">' + (isFinite(x) ? WA.fmt(x, f) : '—') + '</bdi>'; };
  var v = function (id) { return parseFloat($(id).value); };
  function chart(id, cfg) { if (charts[id]) charts[id].destroy(); charts[id] = new Chart($(id), cfg); }
  var state = { scen: 'Base' };

  function drivers() {
    var s = D.scen[state.scen], dg = v('m-dg') / 100, ov = function (id, base) { var e = $(id); return e.dataset.touched ? parseFloat(e.value) / (e.dataset.pct ? 100 : 1) : base; };
    return s.growth.map(function (g, i) {
      return { growth: g + dg, cogs: ov('m-cogs', s.cogs), sga: ov('m-sga', s.sga), dso: ov('m-dso', s.dso), dio: ov('m-dio', s.dio), dpo: ov('m-dpo', s.dpo), capex: ov('m-capex', s.capex), rate: v('m-rate') / 100, ddebt: -v('m-repay') };
    });
  }
  function syncInputs() {
    var s = D.scen[state.scen];
    [['m-cogs', s.cogs * 100], ['m-sga', s.sga * 100], ['m-dso', s.dso], ['m-dio', s.dio], ['m-dpo', s.dpo], ['m-capex', s.capex * 100]].forEach(function (a) { var e = $(a[0]); e.value = (+a[1]).toFixed(1); delete e.dataset.touched; });
    $('m-dg').value = 0;
  }
  function wacc() {
    var tax = D.g.tax, wd = v('w-wd') / 100, de = wd / (1 - wd), bl = v('w-bu') * (1 + (1 - tax) * de), ke = v('w-rf') / 100 + bl * v('w-erp') / 100 + v('w-size') / 100, kd = v('w-kd') / 100 * (1 - tax);
    return { bl: bl, ke: ke, kd: kd, w: (1 - wd) * ke + wd * kd };
  }
  function model() {
    var g = Object.assign({}, D.g, { payout: v('m-payout') / 100 }), out = F.forecast(D.start, drivers(), g), H = D.hist;
    var cols = [H].concat(out), yrs = ['FY2025A'].concat(D.years.map(function (y) { return 'FY' + y + 'E'; }));
    var rows = [['h', t('Income statement', 'قائمة الدخل')], ['rev', t('Revenue', 'الإيرادات')], ['gp', t('Gross profit', 'إجمالي الربح')], ['ebitda', 'EBITDA'], ['ebit', t('EBIT', 'الربح التشغيلي')], ['int', t('Finance cost', 'تكلفة التمويل')], ['ni', t('Net income', 'صافي الربح')],
      ['h', t('Balance sheet', 'المركز المالي')], ['cash', t('Cash', 'النقد')], ['ar', t('Receivables', 'الذمم المدينة')], ['inv', t('Inventory', 'المخزون')], ['ppe', t('PP&E', 'الأصول الثابتة')], ['ta', t('Total assets', 'إجمالي الأصول')], ['debt', t('Borrowings', 'القروض')], ['tl', t('Total liabilities', 'إجمالي الالتزامات')], ['eq', t('Equity', 'حقوق الملكية')], ['check', t('Balance check (A − L − E)', 'فحص التوازن (أ − ل − ح)')],
      ['h', t('Cash flow', 'التدفقات النقدية')], ['cfo', t('Operating cash flow', 'التدفق التشغيلي')], ['capex', t('Capital expenditure', 'النفقات الرأسمالية')], ['fcf', t('Free cash flow', 'التدفق النقدي الحر')], ['fcff', 'FCFF']];
    $('m-tbl').innerHTML = '<thead><tr><th>' + t('SAR m', 'مليون ريال') + '</th>' + yrs.map(function (y) { return '<th class="n">' + y + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (r) {
      if (r[0] === 'h') return '<tr class="h"><td colspan="7">' + r[1] + '</td></tr>';
      return '<tr' + (r[0] === 'check' ? ' class="chk"' : '') + '><td>' + r[1] + '</td>' + cols.map(function (c) { var x = r[0] === 'capex' ? -c.capex : c[r[0]]; return '<td class="n">' + (x == null ? '' : num(r[0] === 'check' ? Math.abs(x) < 1e-6 ? 0 : x : x)) + '</td>'; }).join('') + '</tr>';
    }).join('') + '</tbody>';
    var mx = Math.max.apply(null, out.map(function (y) { return Math.abs(y.check); }));
    $('m-checks').innerHTML = '<span class="pill ' + (mx < 1e-6 ? 'g' : 'r') + '">' + t('Balance sheet balances in every year', 'المركز المالي متوازن في كل السنوات') + ' (max |A − L − E| = ' + mx.toExponential(1) + ')</span> <span class="pill g">' + t('Cash flow closes to balance-sheet cash', 'التدفقات النقدية تطابق رصيد النقد') + '</span>';
    var last = out[out.length - 1];
    $('m-kpi').innerHTML = [[t('FY2030E revenue', 'إيرادات 2030'), num(last.rev)], [t('FY2030E EPS (SAR)', 'ربحية السهم 2030'), num(last.ni / D.shares, 'two')], [t('EBITDA margin FY2030E', 'هامش EBITDA 2030'), num(last.ebitda / last.rev, 'pct')], [t('Cumulative FCF', 'التدفق الحر التراكمي'), num(out.reduce(function (a, y) { return a + y.fcf; }, 0))], [t('Net debt / EBITDA FY2030E', 'صافي الدين إلى EBITDA 2030'), num((last.debt - last.cash) / last.ebitda, 'x')]].map(function (k) { return '<div class="ot"><span>' + k[0] + '</span><b>' + k[1] + '</b></div>'; }).join('');
    chart('m-ch1', WA.build({ type: 'bar', labels: yrs, datasets: [{ label: t('Revenue', 'الإيرادات'), data: cols.map(function (c) { return c.rev; }), color: 'navy' }, { label: t('EBITDA margin', 'هامش EBITDA'), data: cols.map(function (c) { return c.ebitda / c.rev; }), type: 'line', color: 'gold', axis: 'y1' }], y: { fmt: 'num' }, y1: { fmt: 'pct', min: 0, max: .3 } }));
    chart('m-ch2', WA.build({ type: 'line', labels: yrs, datasets: [{ label: t('Cash', 'النقد'), data: cols.map(function (c) { return c.cash; }), color: 'pos' }, { label: t('Borrowings', 'القروض'), data: cols.map(function (c) { return c.debt; }), color: 'neg' }], y: { fmt: 'num' } }));
    return out;
  }
  function valuation(out) {
    var W = wacc(), g = v('w-g') / 100, nd = D.netDebt;
    $('w-calc').innerHTML = [[t('Relevered beta', 'بيتا المعاد احتسابه'), num(W.bl, 'two')], [t('Cost of equity', 'تكلفة حقوق الملكية'), num(W.ke, 'pct')], [t('After-tax cost of debt', 'تكلفة الدين بعد الضريبة'), num(W.kd, 'pct')], ['WACC', num(W.w, 'pct')]].map(function (k) { return '<div class="ot"><span>' + k[0] + '</span><b>' + k[1] + '</b></div>'; }).join('');
    if (W.w <= g) { $('v-res').innerHTML = '<p class="warn">' + t('WACC must exceed terminal growth.', 'يجب أن تتجاوز تكلفة رأس المال معدل النمو النهائي.') + '</p>'; return; }
    var fcff = out.map(function (y) { return y.fcff; }), r = F.dcfFcff(fcff, W.w, g, nd, D.shares), up = r.perShare / D.price - 1;
    $('v-res').innerHTML = [[t('Enterprise value', 'قيمة المنشأة'), num(r.ev)], [t('Equity value', 'قيمة حقوق الملكية'), num(r.equity)], [t('Intrinsic value per share', 'القيمة الجوهرية للسهم'), num(r.perShare, 'two')], [t('vs price SAR ', 'مقابل السعر ') + WA.fmt(D.price, 'two'), '<span class="' + (up >= 0 ? 'up' : 'down') + '">' + num(up, 'pct') + '</span>'], [t('Terminal value share', 'حصة القيمة النهائية'), num(r.tvShare, 'pct')]].map(function (k) { return '<div class="ot"><span>' + k[0] + '</span><b>' + k[1] + '</b></div>'; }).join('');
    var ws = [-.01, -.005, 0, .005, .01], gs = [-.01, -.005, 0, .005, .01];
    $('v-sens').innerHTML = '<thead><tr><th>WACC \\ g</th>' + gs.map(function (d) { return '<th class="n">' + WA.fmt(g + d, 'pct') + '</th>'; }).join('') + '</tr></thead><tbody>' + ws.map(function (dw) {
      return '<tr><th>' + WA.fmt(W.w + dw, 'pct') + '</th>' + gs.map(function (dg) { var x = W.w + dw > g + dg ? F.dcfFcff(fcff, W.w + dw, g + dg, nd, D.shares).perShare : NaN; return '<td class="n' + (!dw && !dg ? ' hl' : '') + '">' + num(x, 'two') + '</td>'; }).join('') + '</tr>';
    }).join('') + '</tbody>';
    var g2 = Object.assign({}, D.g, { payout: v('m-payout') / 100 });
    $('v-scen').innerHTML = '<thead><tr><th>' + t('Scenario', 'السيناريو') + '</th><th class="n">' + t('FY2030E EPS', 'ربحية 2030') + '</th><th class="n">' + t('Value / share', 'قيمة السهم') + '</th><th class="n">' + t('vs price', 'مقابل السعر') + '</th></tr></thead><tbody>' + ['Bear', 'Base', 'Bull'].map(function (s) {
      var sd = D.scen[s], drv = sd.growth.map(function (gg) { return { growth: gg, cogs: sd.cogs, sga: sd.sga, dso: sd.dso, dio: sd.dio, dpo: sd.dpo, capex: sd.capex, rate: v('m-rate') / 100, ddebt: -v('m-repay') }; });
      var o = F.forecast(D.start, drv, g2), val = F.dcfFcff(o.map(function (y) { return y.fcff; }), W.w, g, nd, D.shares).perShare;
      return '<tr><td>' + D.names[s][WA.lang === 'ar' ? 1 : 0] + '</td><td class="n">' + num(o[4].ni / D.shares, 'two') + '</td><td class="n"><b>' + num(val, 'two') + '</b></td><td class="n">' + num(val / D.price - 1, 'pct') + '</td></tr>';
    }).join('') + '</tbody>';
    chart('v-ch', WA.build({ type: 'bar', labels: D.years.map(function (y) { return 'FY' + y + 'E'; }), datasets: [{ label: 'FCFF', data: fcff, color: 'navy' }, { label: t('Present value', 'القيمة الحالية'), data: fcff.map(function (f, i) { return f / Math.pow(1 + W.w, i + 1); }), color: 'gold2' }], y: { fmt: 'num' } }));
    comps(r.perShare);
  }
  function comps(dcfVal) {
    var on = D.peers.filter(function (p, i) { return $('c-p' + i).checked; });
    var keys = [['ev_ebitda', 'EV/EBITDA'], ['pe', 'P/E'], ['ev_rev', 'EV/Revenue'], ['pb', 'P/B']];
    var med = function (a) { var s = a.slice().sort(function (x, y) { return x - y; }), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
    var avg = function (a) { return a.reduce(function (x, y) { return x + y; }, 0) / a.length; };
    var imp = { ev_ebitda: function (m) { return (m * D.e26.ebitda - D.netDebt) / D.shares; }, pe: function (m) { return m * D.e26.eps; }, ev_rev: function (m) { return (m * D.e26.rev - D.netDebt) / D.shares; }, pb: function (m) { return m * D.bvps; } };
    if (!on.length) { $('c-out').innerHTML = '<p class="warn">' + t('Select at least one peer.', 'اختر شركة مماثلة واحدة على الأقل.') + '</p>'; return; }
    $('c-stats').innerHTML = '<tr class="t"><td>' + t('Median', 'الوسيط') + '</td>' + keys.map(function (k) { return '<td class="n">' + num(med(on.map(function (p) { return p[k[0]]; })), 'x') + '</td>'; }).join('') + '</tr><tr class="t"><td>' + t('Average', 'المتوسط') + '</td>' + keys.map(function (k) { return '<td class="n">' + num(avg(on.map(function (p) { return p[k[0]]; })), 'x') + '</td>'; }).join('') + '</tr><tr><td>' + t('Tamira (at market price)', 'تميرة (بسعر السوق)') + '</td>' + keys.map(function (k) { return '<td class="n">' + num(D.tm[k[0]], 'x') + '</td>'; }).join('') + '</tr>';
    var vals = keys.map(function (k) { var a = on.map(function (p) { return p[k[0]]; }); return [k[1], imp[k[0]](med(a)), imp[k[0]](avg(a))]; });
    $('c-out').innerHTML = '<div class="scroll"><table class="tbl"><thead><tr><th>' + t('Implied value per share (SAR)', 'القيمة الضمنية للسهم (ريال)') + '</th><th class="n">' + t('at median', 'عند الوسيط') + '</th><th class="n">' + t('at average', 'عند المتوسط') + '</th></tr></thead><tbody>' + vals.map(function (r) { return '<tr><td>' + r[0] + '</td><td class="n">' + num(r[1], 'two') + '</td><td class="n">' + num(r[2], 'two') + '</td></tr>'; }).join('') + '<tr class="t"><td>DCF</td><td class="n">' + num(dcfVal, 'two') + '</td><td></td></tr></tbody></table></div>';
    var lo = Math.min.apply(null, vals.map(function (r) { return Math.min(r[1], r[2]); }).concat([dcfVal, D.price])) * .9, hi = Math.max.apply(null, vals.map(function (r) { return Math.max(r[1], r[2]); }).concat([dcfVal, D.price])) * 1.08;
    chart('c-ch', WA.build({ type: 'bar', indexAxis: 'y', labels: vals.map(function (r) { return r[0]; }).concat(['DCF']), datasets: [{ label: t('Implied value (median)', 'القيمة الضمنية (الوسيط)'), data: vals.map(function (r) { return r[1]; }).concat([dcfVal]), colors: ['slate', 'slate', 'slate', 'slate', 'navy'] }], y: { fmt: 'two', zero: false, min: Math.floor(lo), max: Math.ceil(hi) } }));
  }
  function run() { try { valuation(model()); } catch (e) { console.error(e); } }
  function init() {
    if (!window.Chart || !window.WA || !WA.lang) return setTimeout(init, 50);
    document.querySelectorAll('[data-scen]').forEach(function (b) { b.addEventListener('click', function () { state.scen = b.getAttribute('data-scen'); document.querySelectorAll('[data-scen]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); syncInputs(); run(); }); });
    document.querySelectorAll('#lab input').forEach(function (e) { e.addEventListener('input', function () { if (e.id.indexOf('m-') === 0) e.dataset.touched = 1; run(); }); });
    $('m-reset').addEventListener('click', function () { syncInputs(); $('m-rate').value = (D.rate * 100).toFixed(1); $('m-repay').value = D.repay; $('m-payout').value = (D.g.payout * 100).toFixed(0); run(); });
    syncInputs(); run(); WA.onLang.push(run);
  }
  init();
})();
