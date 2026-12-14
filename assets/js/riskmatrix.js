/* Interactive risk assessment matrix (case study 6) */
(function () {
  var D = window.RM; if (!D) return;
  var $ = function (id) { return document.getElementById(id); };
  var t = function (en, ar) { return window.WA && WA.lang === 'ar' ? ar : en; };
  var st = { view: 'res', sel: D.risks[0].id, ov: {} };
  var CEN = { Strong: ['Strong', 'قوية'], Adequate: ['Adequate', 'كافية'], Weak: ['Weak', 'ضعيفة'], None: ['No control', 'لا يوجد ضابط'] };
  var BN = { crit: ['Critical', 'حرج'], high: ['High', 'مرتفع'], med: ['Medium', 'متوسط'], low: ['Low', 'منخفض'] };
  function cur(r) { var o = st.ov[r.id] || {}; return { l: o.l || r.l, i: o.i || r.i, ce: o.ce || r.ce }; }
  function sc(r) { var c = cur(r), inh = c.l * c.i; return { l: c.l, i: c.i, ce: c.ce, inh: inh, res: Math.round(inh * (1 - D.ce[c.ce])) }; }
  function band(s) { return s >= 20 ? 'crit' : s >= 12 ? 'high' : s >= 6 ? 'med' : 'low'; }
  function bn(b) { return t(BN[b][0], BN[b][1]); }
  function nm(r) { return t(r.en, r.ar); }
  function opt(v, cur) { return '<option value="' + v + '"' + (String(v) === String(cur) ? ' selected' : '') + '>' + v + '</option>'; }

  function render() {
    var g = '';
    for (var l = 5; l >= 1; l--) {
      g += '<div class="ax">' + l + '</div>';
      for (var i = 1; i <= 5; i++) {
        var chips = D.risks.filter(function (r) { var c = sc(r); return c.l === l && c.i === i; }).map(function (r) {
          var c = sc(r), v = st.view === 'inh' ? c.inh : c.res, out = c.res > D.appetite;
          return '<button type="button" class="rchip ' + band(v) + (out ? ' out' : '') + (st.sel === r.id ? ' on' : '') + '" data-r="' + r.id + '" title="' + nm(r).replace(/"/g, '') + '">' + r.id + '</button>';
        }).join('');
        g += '<div class="cell ' + band(l * i) + '">' + chips + '</div>';
      }
    }
    g += '<div class="ax"></div>' + [1, 2, 3, 4, 5].map(function (i) { return '<div class="ax">' + i + '</div>'; }).join('');
    $('rm-grid').innerHTML = g;
    var all = D.risks.map(function (r) { return [r, sc(r)]; }), outs = all.filter(function (x) { return x[1].res > D.appetite; });
    var hi = all.filter(function (x) { return (st.view === 'inh' ? x[1].inh : x[1].res) >= 12; }).length;
    var avg = all.reduce(function (a, x) { return a + (st.view === 'inh' ? x[1].inh : x[1].res); }, 0) / all.length;
    $('rm-k').innerHTML = [[t('Above appetite (residual > ', 'فوق شهية المخاطر (المتبقية > ') + D.appetite + ')', outs.length + ' / ' + all.length],
      [st.view === 'inh' ? t('High or critical (inherent)', 'مرتفعة أو حرجة (الكامنة)') : t('High or critical (residual)', 'مرتفعة أو حرجة (المتبقية)'), String(hi)],
      [t('Average score', 'متوسط الدرجة'), avg.toFixed(1)]].map(function (k) { return '<div class="ot"><b>' + k[1] + '</b><span>' + k[0] + '</span></div>'; }).join('');
    var r = D.risks.filter(function (x) { return x.id === st.sel; })[0], c = sc(r), changed = !!st.ov[r.id];
    $('rm-d').innerHTML = '<h4>' + r.id + ' · ' + nm(r) + '</h4><p class="small muted">' + t(r.cat, r.cat_ar) + ' · ' + t('Owner', 'المسؤول') + ': ' + t(r.owner, r.owner_ar) + '</p>' +
      '<div class="form">' +
      '<label class="fld"><span>' + t('Likelihood (1–5)', 'الاحتمال (1–5)') + '</span><select id="rm-l">' + [1, 2, 3, 4, 5].map(function (v) { return opt(v, c.l); }).join('') + '</select></label>' +
      '<label class="fld"><span>' + t('Impact (1–5)', 'الأثر (1–5)') + '</span><select id="rm-i">' + [1, 2, 3, 4, 5].map(function (v) { return opt(v, c.i); }).join('') + '</select></label>' +
      '<label class="fld" style="grid-column:1/-1"><span>' + t('Control effectiveness', 'فاعلية الضوابط') + '</span><select id="rm-c">' + ['Strong', 'Adequate', 'Weak', 'None'].map(function (k) { return '<option value="' + k + '"' + (k === c.ce ? ' selected' : '') + '>' + t(CEN[k][0], CEN[k][1]) + ' (−' + Math.round(D.ce[k] * 100) + '%)</option>'; }).join('') + '</select></label></div>' +
      '<div class="ots"><div class="ot"><b>' + c.inh + '</b><span>' + t('Inherent', 'الكامنة') + ' · ' + bn(band(c.inh)) + '</span></div><div class="ot"><b>' + c.res + '</b><span>' + t('Residual', 'المتبقية') + ' · ' + bn(band(c.res)) + '</span></div></div>' +
      '<p class="' + (c.res > D.appetite ? 'warn' : 'edu') + '">' + (c.res > D.appetite ? t('Outside appetite: needs a treatment plan and an owner date.', 'خارج شهية المخاطر: يحتاج إلى خطة معالجة وتاريخ التزام من المسؤول.') : t('Within appetite: monitor through its KRI.', 'ضمن شهية المخاطر: يُتابع عبر مؤشره.')) + '</p>' +
      (changed ? '<button type="button" class="btn btn-line" id="rm-reset">' + t('Reset to register', 'إعادة إلى السجل') + '</button>' : '');
    ['rm-l', 'rm-i', 'rm-c'].forEach(function (id) {
      $(id).addEventListener('change', function () {
        var o = st.ov[r.id] = st.ov[r.id] || {};
        o.l = +$('rm-l').value; o.i = +$('rm-i').value; o.ce = $('rm-c').value;
        if (o.l === r.l && o.i === r.i && o.ce === r.ce) delete st.ov[r.id];
        render();
      });
    });
    if ($('rm-reset')) $('rm-reset').addEventListener('click', function () { delete st.ov[r.id]; render(); });
    document.querySelectorAll('[data-rmv]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-rmv') === st.view); });
  }
  function init() {
    if (!window.WA || !WA.lang) return setTimeout(init, 50);
    $('rm-grid').addEventListener('click', function (e) { var b = e.target.closest('[data-r]'); if (b) { st.sel = b.getAttribute('data-r'); render(); } });
    document.querySelectorAll('[data-rmv]').forEach(function (b) { b.addEventListener('click', function () { st.view = b.getAttribute('data-rmv'); render(); }); });
    WA.onLang.push(render); render();
  }
  init();
})();
