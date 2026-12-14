/* Financial calculation library — pure functions, validated against independent Python references. */
(function (root) {
  'use strict';
  var sum = function (a) { return a.reduce(function (x, y) { return x + y; }, 0); };
  var F = {};

  // ---------- ratios
  F.ratios = function (d) {
    var avg = function (o, c) { return (o != null && o !== '' && !isNaN(o)) ? (o + c) / 2 : c; };
    var assets = avg(d.assetsOpen, d.assets), equity = avg(d.equityOpen, d.equity);
    var nopat = d.ebit * (1 - d.taxRate);
    var invested = d.equity + d.debt - d.cash;
    return {
      current: d.currentAssets / d.currentLiabilities,
      quick: (d.currentAssets - d.inventory) / d.currentLiabilities,
      de: d.debt / d.equity,
      gm: (d.revenue - d.cogs) / d.revenue,
      opm: d.ebit / d.revenue,
      npm: d.netIncome / d.revenue,
      roa: d.netIncome / assets,
      roe: d.netIncome / equity,
      roic: nopat / invested,
      at: d.revenue / assets,
      icr: d.ebit / d.interest
    };
  };

  // ---------- time value
  F.npv = function (rate, cfs) { return sum(cfs.map(function (c, t) { return c / Math.pow(1 + rate, t); })); };
  F.irr = function (cfs) {
    var f = function (r) { return F.npv(r, cfs); };
    var lo = -0.9999, hi = 1, flo = f(lo), fhi = f(hi), k = 0;
    while (flo * fhi > 0 && k < 60) { hi *= 2; fhi = f(hi); k++; }
    if (flo * fhi > 0) return NaN;
    for (var i = 0; i < 300; i++) {
      var mid = (lo + hi) / 2, fm = f(mid);
      if (Math.abs(fm) < 1e-12 || (hi - lo) < 1e-14) return mid;
      if (flo * fm < 0) { hi = mid; fhi = fm; } else { lo = mid; flo = fm; }
    }
    return (lo + hi) / 2;
  };
  F.payback = function (cfs, rate) {
    var cum = 0;
    for (var t = 0; t < cfs.length; t++) {
      var c = rate == null ? cfs[t] : cfs[t] / Math.pow(1 + rate, t), prev = cum; cum += c;
      if (t > 0 && prev < 0 && cum >= 0) return t - 1 + (-prev / c);
    }
    return NaN;
  };
  F.investment = function (cfs, rate) {
    var inflows = sum(cfs.slice(1)), out = -cfs[0];
    return { npv: F.npv(rate, cfs), irr: F.irr(cfs), roi: (inflows - out) / out, payback: F.payback(cfs), dpayback: F.payback(cfs, rate), pi: (F.npv(rate, cfs) + out) / out };
  };

  // ---------- DCF (FCFF, end-year discounting, Gordon terminal value)
  F.dcf = function (p) {
    var rev = p.rev0, prev = p.rev0, rows = [], pv = 0;
    for (var t = 0; t < p.growth.length; t++) {
      rev = prev * (1 + p.growth[t]);
      var ebit = rev * p.ebitMargin, nopat = ebit * (1 - p.tax), da = rev * p.daPct, capex = rev * p.capexPct, dnwc = (rev - prev) * p.nwcPct;
      var fcff = nopat + da - capex - dnwc, df = 1 / Math.pow(1 + p.wacc, t + 1);
      rows.push({ rev: rev, ebit: ebit, nopat: nopat, da: da, capex: capex, dnwc: dnwc, fcff: fcff, df: df, pv: fcff * df });
      pv += fcff * df; prev = rev;
    }
    var last = rows[rows.length - 1], tv = last.fcff * (1 + p.g) / (p.wacc - p.g), pvTv = tv * last.df, ev = pv + pvTv, eq = ev - p.netDebt;
    return { rows: rows, pv: pv, tv: tv, pvTv: pvTv, ev: ev, equity: eq, perShare: eq / p.shares, tvShare: pvTv / ev };
  };

  F.dcfFcff = function (fcff, wacc, g, netDebt, shares) {
    var pv = sum(fcff.map(function (f, t) { return f / Math.pow(1 + wacc, t + 1); })), n = fcff.length;
    var tv = fcff[n - 1] * (1 + g) / (wacc - g), pvTv = tv / Math.pow(1 + wacc, n), ev = pv + pvTv, eq = ev - netDebt;
    return { pv: pv, tv: tv, pvTv: pvTv, ev: ev, equity: eq, perShare: eq / shares, tvShare: pvTv / ev };
  };

  // ---------- bonds
  F.bond = function (face, c, years, f, y) {
    var k = Math.round(years * f), P = 0, mac = 0, conv = 0, cpn = face * c / f;
    for (var i = 1; i <= k; i++) {
      var cf = cpn + (i === k ? face : 0), df = Math.pow(1 + y / f, -i), pv = cf * df;
      P += pv; mac += (i / f) * pv; conv += cf * i * (i + 1) / Math.pow(1 + y / f, i + 2);
    }
    mac /= P; var mod = mac / (1 + y / f); conv = conv / (P * f * f);
    return { price: P, mac: mac, mod: mod, conv: conv, dv01: mod * P * 1e-4, cy: face * c / P };
  };
  F.ytm = function (price, face, c, years, f) {
    var lo = -0.99 * f, hi = 1, g = function (y) { return F.bond(face, c, years, f, y).price - price; };
    if (g(lo) * g(hi) > 0) return NaN;
    for (var i = 0; i < 300; i++) { var m = (lo + hi) / 2; if (g(lo) * g(m) <= 0) hi = m; else lo = m; if (hi - lo < 1e-14) break; }
    return (lo + hi) / 2;
  };

  // ---------- portfolio
  F.portfolio = function (mu, sd, corr, w, rf) {
    var n = mu.length, r = 0, v = 0;
    for (var i = 0; i < n; i++) { r += w[i] * mu[i]; for (var j = 0; j < n; j++) v += w[i] * w[j] * sd[i] * sd[j] * corr[i][j]; }
    var s = Math.sqrt(Math.max(v, 0)); return { ret: r, sd: s, sharpe: (r - rf) / s };
  };

  // ---------- break-even
  F.breakEven = function (fixed, price, vc, units) {
    var cm = price - vc, cmr = cm / price, beu = fixed / cm, ber = beu * price;
    return { cm: cm, cmr: cmr, beUnits: beu, beRevenue: ber, profit: units * cm - fixed, mosUnits: units - beu, mosPct: (units - beu) / units };
  };

  // ---------- working capital
  F.workingCapital = function (d) {
    var days = d.days || 365, dso = d.ar / d.revenue * days, dio = d.inventory / d.cogs * days, dpo = d.ap / d.cogs * days;
    var ca = d.cash + d.ar + d.inventory + d.otherCa;
    return { dso: dso, dio: dio, dpo: dpo, ccc: dso + dio - dpo, ca: ca, wc: ca - d.currentLiabilities, nwc: d.ar + d.inventory - d.ap,
             mix: { cash: d.cash / ca, ar: d.ar / ca, inventory: d.inventory / ca, other: d.otherCa / ca } };
  };

  // ---------- budget vs actual
  F.variance = function (rows, kind) {
    var out = rows.map(function (r) {
      var v = r.actual - r.budget, fav = kind === 'revenue' ? v >= 0 : v <= 0;
      return { budget: r.budget, actual: r.actual, variance: v, pct: r.budget ? v / r.budget : NaN, favourable: fav };
    });
    var B = sum(rows.map(function (r) { return r.budget; })), A = sum(rows.map(function (r) { return r.actual; }));
    return { rows: out, budget: B, actual: A, variance: A - B, pct: (A - B) / B, utilisation: A / B, favourable: kind === 'revenue' ? A >= B : A <= B };
  };

  // ---------- integrated three-statement step (mirrors the Excel model)
  F.step = function (prev, d, rev, g) {
    var y = {}; y.rev = rev; y.cogs = rev * d.cogs; y.gp = rev - y.cogs; y.sga = rev * d.sga; y.ebitda = y.gp - y.sga;
    y.da = prev.ppe * g.daRate; y.ebit = y.ebitda - y.da; y.int = prev.debt * d.rate; y.pbt = y.ebit - y.int;
    y.tax = y.pbt * g.tax; y.ni = y.pbt - y.tax; y.div = y.ni * g.payout;
    y.ar = d.dso * rev / 365; y.inv = d.dio * y.cogs / 365; y.oca = g.oca * rev; y.ap = d.dpo * y.cogs / 365; y.accr = g.accr * rev; y.eosb = g.eosb * rev;
    y.capex = d.capex * rev; y.ppe = prev.ppe + y.capex - y.da; y.intang = prev.intang; y.debt = prev.debt + d.ddebt; y.sc = prev.sc; y.re = prev.re + y.ni - y.div;
    y.dnwc = (y.ar - prev.ar) + (y.inv - prev.inv) + (y.oca - prev.oca) - (y.ap - prev.ap) - (y.accr - prev.accr); y.deosb = y.eosb - prev.eosb;
    y.cfo = y.ni + y.da - y.dnwc + y.deosb; y.cff = d.ddebt - y.div; y.cash = prev.cash + y.cfo - y.capex + y.cff; y.fcf = y.cfo - y.capex;
    y.ca = y.cash + y.ar + y.inv + y.oca; y.ta = y.ca + y.ppe + y.intang; y.std = y.debt * g.std; y.ltd = y.debt - y.std;
    y.cl = y.ap + y.accr + y.std; y.tl = y.cl + y.ltd + y.eosb; y.eq = y.sc + y.re; y.check = y.ta - y.tl - y.eq;
    y.fcff = y.ebit * (1 - g.tax) + y.da - y.capex - y.dnwc + y.deosb;
    return y;
  };
  F.forecast = function (start, drivers, g) {
    var prev = start, out = [];
    drivers.forEach(function (d) { var y = F.step(prev, d, prev.rev * (1 + d.growth), g); out.push(y); prev = y; });
    return out;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = F; else root.FIN = F;
})(this);
