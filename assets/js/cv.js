/* CV chooser: every CV link opens a small window with Arabic and English */
(function () {
  if (!window.HTMLDialogElement) return; // old browsers keep the direct link
  var css = document.createElement('style');
  css.textContent = '.cvd{width:min(420px,calc(100vw - 32px));margin:auto;padding:26px 24px 24px;border:1px solid #2b4d52;border-radius:18px;background:#0b2429;color:#eef7f4;font:400 17px/1.6 Tajawal,Tahoma,sans-serif;text-align:center}' +
    '.cvd::backdrop{background:rgba(2,12,14,.76)}.cvd h2{margin:0 0 4px;font:800 23px/1.4 Almarai,Tahoma,sans-serif;color:inherit}.cvd p{margin:0 0 18px;color:#a9c4c2}' +
    '.cvd .o{display:grid;grid-template-columns:1fr 1fr;gap:12px}.cvd a,.cvd button{display:flex;align-items:center;justify-content:center;min-height:54px;border-radius:12px;border:1px solid #27cdb7;font:700 18px Tajawal,Tahoma,sans-serif;color:#eef7f4;background:none;text-decoration:none;cursor:pointer}' +
    '.cvd a:hover{background:#27cdb7;color:#04211f}.cvd button{width:100%;min-height:46px;margin-top:12px;border:0;font-weight:500;font-size:16px;color:#a9c4c2}.cvd :focus-visible{outline:3px solid #ff8a73;outline-offset:2px}';
  document.head.appendChild(css);
  var T = { ar: ['السيرة الذاتية', 'اختر لغة السيرة', 'إغلاق'], en: ['CV', 'Choose the CV language', 'Close'] }, d;
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="Wojood-Alharbi-CV"]');
    if (!a || a.closest('.cvd') || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    e.stopPropagation();
    var base = a.href.replace(/Wojood-Alharbi-CV.*$/, 'Wojood-Alharbi-CV'), ar = document.documentElement.lang === 'ar', t = T[ar ? 'ar' : 'en'];
    if (!d) {
      d = document.createElement('dialog'); d.className = 'cvd'; d.setAttribute('aria-labelledby', 'cvd-t');
      d.addEventListener('click', function (x) { if (x.target === d || x.target.closest('a,button')) d.close(); });
      document.body.appendChild(d);
    }
    var A = '<a href="' + base + '-AR.pdf" hreflang="ar"><bdi>العربية</bdi></a>', E = '<a href="' + base + '.pdf" hreflang="en"><bdi>English</bdi></a>';
    d.innerHTML = '<h2 id="cvd-t">' + t[0] + '</h2><p>' + t[1] + '</p><div class="o">' + (ar ? A + E : E + A) + '</div><button type="button">' + t[2] + '</button>';
    d.showModal();
  }, true);
})();
