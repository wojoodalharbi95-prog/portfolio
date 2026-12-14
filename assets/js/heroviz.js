/* Subtle financial line field behind the hero: three slow-moving series on a ledger grid. */
(function () {
  var c = document.getElementById('heroviz'); if (!c || !c.getContext) return;
  var x = c.getContext('2d'), still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches, run = true, t0 = 0;
  var S = [{ a: .16, f: 1.3, p: 0, c: 'rgba(214,190,151,.55)', w: 1.6 }, { a: .10, f: 2.1, p: 2, c: 'rgba(91,125,177,.55)', w: 1.2 }, { a: .07, f: 3.4, p: 4, c: 'rgba(255,255,255,.22)', w: 1 }];
  function size() { var r = c.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1); c.width = r.width * d; c.height = r.height * d; x.setTransform(d, 0, 0, d, 0, 0); }
  function draw(ts) {
    var w = c.clientWidth, h = c.clientHeight, k = (ts || 0) / 9000; x.clearRect(0, 0, w, h);
    S.forEach(function (s, i) {
      x.beginPath(); x.strokeStyle = s.c; x.lineWidth = s.w;
      for (var px = 0; px <= w; px += 6) {
        var u = px / w, trend = .72 - u * (.28 + i * .06), y = h * (trend + s.a * Math.sin(u * s.f * 6.283 + s.p + k * (1 + i * .3)) * .6 + .03 * Math.sin(u * 37 + i + k * 3));
        px ? x.lineTo(px, y) : x.moveTo(px, y);
      }
      x.stroke();
    });
    for (var j = 0; j < 28; j++) { var bx = w * (.52 + j * .017), bh = h * (.08 + .05 * (1 + Math.sin(j * .7 + k * 2))); x.fillStyle = 'rgba(255,255,255,.05)'; x.fillRect(bx, h - bh, w * .011, bh); }
    if (!still && run) requestAnimationFrame(draw);
  }
  size(); window.addEventListener('resize', function () { size(); if (still) draw(0); });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { var was = run; run = e[0].isIntersecting; if (run && !was && !still) requestAnimationFrame(draw); }).observe(c);
  requestAnimationFrame(draw);
})();
