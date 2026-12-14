(function () {
  var f = document.getElementById('cform'); if (!f) return;
  var C = window.SITE_CONFIG || {}, msg = document.getElementById('cmsg');
  var t = function (en, ar) { return (window.WA && WA.lang === 'ar') ? ar : en; };
  document.querySelectorAll('[data-email]').forEach(function (e) { if (C.email) { e.textContent = C.email; e.href = 'mailto:' + C.email; e.closest('[data-email-wrap]').hidden = false; } });
  f.addEventListener('submit', function (e) {
    e.preventDefault(); msg.className = 'form-msg';
    if (f.website && f.website.value) return;                       // honeypot: silently drop bots
    var d = { name: f.name.value.trim(), email: f.email.value.trim(), organisation: f.org.value.trim(), topic: f.topic.value, message: f.message.value.trim() };
    if (!d.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email) || d.message.length < 10 || !f.consent.checked) {
      msg.classList.add('down'); msg.textContent = t('Please complete your name, a valid email, a message of at least 10 characters and the consent box.', 'يرجى إدخال الاسم وبريد إلكتروني صحيح ورسالة لا تقل عن 10 أحرف والموافقة على الشرط.'); return;
    }
    if (!C.formEndpoint || C.formEndpoint.indexOf('https://') !== 0) {
      msg.classList.add('warn'); msg.textContent = t('The form is not connected yet. Please reach me on LinkedIn in the meantime.', 'النموذج غير مرتبط بعد. يرجى التواصل عبر LinkedIn حالياً.'); return;
    }
    var b = f.querySelector('button[type=submit]'); b.disabled = true;
    fetch(C.formEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(d) })
      .then(function (r) { if (!r.ok) throw new Error(r.status); f.reset(); msg.classList.add('up'); msg.textContent = t('Thank you — your message has been sent.', 'شكراً لك — تم إرسال رسالتك.'); })
      .catch(function () { msg.classList.add('down'); msg.textContent = t('The message could not be sent. Please try again or use LinkedIn.', 'تعذّر إرسال الرسالة. حاول مرة أخرى أو تواصل عبر LinkedIn.'); })
      .then(function () { b.disabled = false; });
  });
})();
