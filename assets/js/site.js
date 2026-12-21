(function () {
  var root = document.documentElement;
  root.classList.remove('no-js');
  var C = { navy: '#0E3B3F', navy3: '#1F7A8C', gold: '#19B8A4', gold2: '#8FE9D9', slate: '#6B8583', sky: '#4A90C2', sand: '#A9A6DD', grey: '#C9DAD7', pos: '#12806A', neg: '#C2414B', amber: '#C98A16', mist: '#E8F1EF', line: '#D3E4E0' };
  var FONT = "'IBM Plex Sans Arabic', 'Segoe UI', Arial, sans-serif", FONTH = FONT;
  window.WA = { C: C, charts: [], onLang: [] };
  // ---------- theme (light / dark)
  var LIGHT_C = Object.assign({}, C);
  var DARK_C = { navy: '#27CDB7', navy3: '#5AA9E6', gold: '#8FE9D9', gold2: '#C2F5EC', slate: '#93B3B1', sky: '#7FB8F5', sand: '#9C95E0', grey: '#2A4A4C', pos: '#4FD1A1', neg: '#F08A8F', amber: '#F2C26B', mist: '#12292E', line: '#214648' };
  var TX = {};
  function theme() { return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }
  function palette() {
    var d = theme() === 'dark';
    Object.assign(C, d ? DARK_C : LIGHT_C);
    TX = d ? { tick: '#93B3B1', grid: '#1A3538', legend: '#EEF6F5', tip: '#061417' } : { tick: '#4A6664', grid: '#E3EEEC', legend: '#0E2A2D', tip: '#0A2427' };
    if (window.Chart) { Chart.defaults.color = TX.tick; Chart.defaults.borderColor = TX.grid; }
  }
  function themeLabels() {
    var d = theme() === 'dark', ar = WA.lang === 'ar';
    var lab = d ? (ar ? 'الوضع الفاتح' : 'Light mode') : (ar ? 'الوضع الداكن' : 'Dark mode');
    document.querySelectorAll('[data-theme-toggle]').forEach(function (b) { b.setAttribute('aria-label', lab); b.title = lab; b.setAttribute('aria-pressed', d ? 'true' : 'false'); });
    var mode = 'dark'; try { var sv = localStorage.getItem('wa-theme'); if (sv === 'dark' || sv === 'light' || sv === 'system') mode = sv; } catch (e) {}
    document.querySelectorAll('[data-theme-set]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-theme-set') === mode ? 'true' : 'false'); });
    var m = document.querySelector('meta[name=theme-color]'); if (m) m.content = d ? '#081A1E' : '#F3F8F7';
  }
  function setTheme(t, save) {
    root.setAttribute('data-theme', t);
    if (save) { try { localStorage.setItem('wa-theme', t); } catch (e) {} }
    palette(); themeLabels();
    WA.onLang.forEach(function (f) { f(WA.lang); });
    renderCharts();
  }
  WA.theme = theme; palette();

  function getLang() {
    var q = new URLSearchParams(location.search).get('lang');
    if (q === 'ar' || q === 'en') return q;
    try { var s = localStorage.getItem('wa-lang'); if (s === 'ar' || s === 'en') return s; } catch (e) {}
    return 'en';
  }
  function setLang(l, save) {
    root.lang = l; root.dir = l === 'ar' ? 'rtl' : 'ltr';
    var t = root.getAttribute('data-title-' + l); if (t) document.title = t;
    if (save) { try { localStorage.setItem('wa-lang', l); } catch (e) {} }
    WA.lang = l;
    document.querySelectorAll('option[data-en]').forEach(function (o) { o.textContent = o.getAttribute('data-' + l); });
    WA.onLang.forEach(function (f) { f(l); });
    renderCharts(); themeLabels();
  }
  WA.L = function (v) { return v && typeof v === 'object' && !Array.isArray(v) && ('en' in v) ? v[WA.lang] : v; };

  // number formats
  var nf = function (d) { return new Intl.NumberFormat('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }); };
  WA.fmt = function (v, f) {
    if (v == null || isNaN(v)) return '';
    if (Math.abs(v) < 1e-9) v = 0;
    switch (f) {
      case 'pct': return nf(1).format(v * 100) + '%';
      case 'pct0': return nf(0).format(v * 100) + '%';
      case 'x': return nf(1).format(v) + 'x';
      case 'days': return nf(0).format(v);
      case 'two': return nf(2).format(v);
      case 'int': return nf(0).format(v);
      case 'k': return nf(0).format(v);
      default: return nf(1).format(v);
    }
  };

  // ---------- charts
  function axisTitle(o) { return o && o.title ? { display: true, text: WA.L(o.title), color: TX.tick, font: { family: FONT, size: 12 } } : { display: false }; }
  function build(spec) {
    var ar = WA.lang === 'ar';
    var labels = WA.L(spec.labels);
    var datasets, type = spec.type;
    if (type === 'waterfall') {
      var run = 0, data = [], colors = [];
      spec.steps.forEach(function (s) {
        if (s.kind === 'total') { var v = s.v != null ? s.v : run; data.push([0, v]); run = v; colors.push(C.navy); }
        else { data.push([run, run + s.v]); colors.push(s.v >= 0 ? C.pos : C.neg); run += s.v; }
      });
      datasets = [{ label: WA.L(spec.series || { en: 'Value', ar: 'القيمة' }), data: data, backgroundColor: colors, borderRadius: 1, barPercentage: .7 }];
      type = 'bar';
    } else {
      datasets = spec.datasets.map(function (d) {
        var col = C[d.color] || d.color || C.navy;
        var o = { label: WA.L(d.label), data: d.data, type: d.type || undefined, backgroundColor: d.fill === false ? 'transparent' : col, borderColor: col,
          borderWidth: (d.type || spec.type) === 'line' ? 2.5 : 0, pointRadius: (d.type || spec.type) === 'line' ? 3 : 0, pointBackgroundColor: col, tension: .25,
          yAxisID: d.axis || 'y', borderDash: d.dash ? [6, 4] : undefined, order: (d.type || spec.type) === 'line' ? 0 : 1, stack: d.stack, barPercentage: .78, categoryPercentage: .78, borderRadius: 1 };
        if (d.colors) o.backgroundColor = d.colors.map(function (k) { return C[k] || k; });
        return o;
      });
    }
    var yf = (spec.y && spec.y.fmt) || 'num', y1f = (spec.y1 && spec.y1.fmt) || 'pct';
    var horizontal = spec.indexAxis === 'y';
    var scales = {};
    var valAxis = horizontal ? 'x' : 'y', catAxis = horizontal ? 'y' : 'x';
    scales[catAxis] = { stacked: !!spec.stacked, grid: { display: false }, ticks: { color: TX.tick, font: { family: FONT, size: 12 } } };
    scales[valAxis] = { stacked: !!spec.stacked, beginAtZero: spec.y && spec.y.zero === false ? false : true, min: spec.y && spec.y.min, max: spec.y && spec.y.max, grid: { color: TX.grid }, border: { display: false },
      ticks: { color: TX.tick, font: { family: FONT, size: 12 }, callback: function (v) { return WA.fmt(v, yf === 'pct' ? 'pct0' : (yf === 'num' ? 'k' : yf)); } }, title: axisTitle(spec.y) };
    if (spec.y1) scales.y1 = { position: 'right', beginAtZero: spec.y1.zero === false ? false : true, min: spec.y1.min, max: spec.y1.max, grid: { display: false }, border: { display: false },
      ticks: { color: TX.tick, font: { family: FONT, size: 12 }, callback: function (v) { return WA.fmt(v, y1f === 'pct' ? 'pct0' : y1f); } }, title: axisTitle(spec.y1) };
    return {
      type: type, data: { labels: labels, datasets: datasets },
      options: {
        indexAxis: spec.indexAxis || 'x', responsive: true, maintainAspectRatio: false, animation: WA.print ? false : { duration: 700 },
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: spec.type !== 'waterfall' && datasets.length > 1, position: 'bottom', rtl: ar, labels: { usePointStyle: true, pointStyle: 'rectRounded', boxWidth: 10, color: TX.legend, font: { family: FONT, size: 13 } } },
          tooltip: { rtl: ar, backgroundColor: TX.tip, titleFont: { family: FONTH }, bodyFont: { family: FONT }, callbacks: {
            label: function (ctx) {
              var ds = ctx.dataset, raw = ctx.raw, f = ds.yAxisID === 'y1' ? y1f : yf;
              if (Array.isArray(raw)) { var d = raw[1] - raw[0]; return ' ' + WA.fmt(spec.type === 'waterfall' && spec.steps[ctx.dataIndex].kind === 'total' ? raw[1] : d, f); }
              return ' ' + ds.label + ': ' + WA.fmt(raw, f);
            } } }
        },
        scales: scales
      }
    };
  }
  function renderCharts() {
    if (!window.Chart) return;
    Chart.defaults.font.family = FONT;
    WA.charts.forEach(function (c) { c.destroy(); }); WA.charts = [];
    document.querySelectorAll('script[data-chart]').forEach(function (s) {
      var spec = JSON.parse(s.textContent), cv = document.getElementById(spec.id);
      if (!cv) return;
      WA.charts.push(new Chart(cv, build(spec)));
    });
  }
  WA.build = build;

  // ---------- UI
  function ready() {
    WA.print = /print=1/.test(location.search);
    if (WA.print && theme() === 'dark') { root.setAttribute('data-theme', 'light'); }
    palette();
    document.querySelectorAll('[data-lang-toggle]').forEach(function (b) {
      b.addEventListener('click', function () { setLang(WA.lang === 'ar' ? 'en' : 'ar', true); });
    });
    document.querySelectorAll('[data-theme-toggle]').forEach(function (b) {
      b.addEventListener('click', function () { setTheme(theme() === 'dark' ? 'light' : 'dark', true); });
    });
    document.querySelectorAll('[data-theme-set]').forEach(function (b) {
      b.addEventListener('click', function () {
        var m = b.getAttribute('data-theme-set');
        if (m === 'system') {
          try { localStorage.setItem('wa-theme', 'system'); } catch (e) {}
          var sys = false; try { sys = matchMedia('(prefers-color-scheme: dark)').matches; } catch (e) {}
          setTheme(sys ? 'dark' : 'light', false);
        } else setTheme(m, true);
      });
    });
    try {
      var mq = matchMedia('(prefers-color-scheme: dark)');
      var follow = function (e) { var saved = null; try { saved = localStorage.getItem('wa-theme'); } catch (x) {} if (saved === 'system' && !WA.print) setTheme(e.matches ? 'dark' : 'light', false); };
      if (mq.addEventListener) mq.addEventListener('change', follow); else if (mq.addListener) mq.addListener(follow);
    } catch (e) {}
    var menu = document.querySelector('.menu'), nav = document.querySelector('.nav');
    if (menu) menu.addEventListener('click', function () { var o = nav.classList.toggle('open'); menu.setAttribute('aria-expanded', o); });
    if (nav) nav.addEventListener('click', function (e) { if (e.target.tagName === 'A') nav.classList.remove('open'); });
    var rv = document.querySelectorAll('.rv');
    if ('IntersectionObserver' in window && !WA.print) {
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
      rv.forEach(function (el) { io.observe(el); });
    } else rv.forEach(function (el) { el.classList.add('in'); });
    var sn = document.querySelectorAll('.subnav a');
    if (sn.length && 'IntersectionObserver' in window) {
      var map = {}; sn.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
      var so = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { sn.forEach(function (a) { a.classList.remove('on'); }); var a = map[e.target.id]; if (a) a.classList.add('on'); } }); }, { rootMargin: '-45% 0px -50% 0px' });
      Object.keys(map).forEach(function (id) { var el = document.getElementById(id); if (el) so.observe(el); });
    }
    document.querySelectorAll('[data-copy]').forEach(function (b) {
      b.addEventListener('click', function () {
        var el = document.getElementById(b.getAttribute('data-copy'));
        if (navigator.clipboard) navigator.clipboard.writeText(el.textContent).then(function () { b.classList.add('done'); setTimeout(function () { b.classList.remove('done'); }, 1500); }).catch(function () {});
      });
    });
    var y = document.querySelectorAll('[data-year]'); y.forEach(function (e) { e.textContent = new Date().getFullYear(); });
    var SC = window.SITE_CONFIG || {};
    if (SC.cfAnalyticsToken && /^[A-Za-z0-9]+$/.test(SC.cfAnalyticsToken) && location.protocol === 'https:') {
      var b = document.createElement('script'); b.defer = true; b.src = 'https://static.cloudflareinsights.com/beacon.min.js';
      b.setAttribute('data-cf-beacon', JSON.stringify({ token: SC.cfAnalyticsToken })); document.head.appendChild(b);
    }
    setLang(getLang(), false);
    if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(function () { WA.onLang.forEach(function (f) { f(WA.lang); }); renderCharts(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
})();
