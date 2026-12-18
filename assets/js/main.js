/* Simple Electrical Solutions — site script (no dependencies) */
(function () {
  'use strict';

  /*
   * ENQUIRY FORM DELIVERY
   * Leave FORM_ENDPOINT empty and the form opens the visitor's email app with
   * the enquiry already filled in, addressed to ENQUIRY_EMAIL.
   * To have enquiries delivered without the visitor's email app, paste a form
   * service endpoint here (for example a Formspree URL such as
   * 'https://formspree.io/f/xxxxxxx'). The form then sends in the background.
   */
  var FORM_ENDPOINT = '';
  var ENQUIRY_EMAIL = 'simpleelectricalsolutions@outlook.com';

  // Mobile navigation
  var toggle = document.querySelector('.nav-toggle');
  var mobileNav = document.getElementById('mobile-nav');
  if (toggle && mobileNav) {
    toggle.addEventListener('click', function () {
      var open = mobileNav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
    mobileNav.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        mobileNav.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.setAttribute('aria-label', 'Open menu');
      });
    });
  }

  // Gentle fade-in as sections scroll into view
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var targets = document.querySelectorAll('.section-head, .card, .project, .value, .steps li, .gallery figure, .split > *, .form-card');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    targets.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight) return; // already on screen: leave as is
      el.classList.add('reveal'); io.observe(el);
    });
  }

  // Footer year
  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  // Pre-select a project type from links such as index.html?type=labour#contact
  var params = new URLSearchParams(window.location.search);
  var presetType = params.get('type');

  // Enquiry forms
  var LABELS = {
    name: 'Name', company: 'Company', email: 'Email', telephone: 'Telephone',
    project_type: 'Project type', location: 'Project location', description: 'Project description'
  };

  document.querySelectorAll('form.enquiry-form').forEach(function (form) {
    var status = form.querySelector('.form-status');
    var typeSelect = form.querySelector('select[name="project_type"]');
    if (presetType && typeSelect) {
      Array.prototype.forEach.call(typeSelect.options, function (o) {
        if (o.dataset.key === presetType) typeSelect.value = o.value;
      });
    }

    function setStatus(msg, kind) {
      if (!status) return;
      status.textContent = msg;
      status.className = 'form-status' + (kind ? ' ' + kind : '');
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      setStatus('', '');

      // Honeypot: real visitors never fill this in
      var trap = form.querySelector('input[name="website"]');
      if (trap && trap.value) return;

      // Validation with accessible feedback
      var firstInvalid = null;
      form.querySelectorAll('input, select, textarea').forEach(function (el) {
        if (el.name === 'website') return;
        var ok = el.checkValidity();
        el.setAttribute('aria-invalid', ok ? 'false' : 'true');
        if (!ok && !firstInvalid) firstInvalid = el;
      });
      if (firstInvalid) {
        setStatus('Please complete the highlighted fields.', 'err');
        firstInvalid.focus();
        return;
      }

      var data = new FormData(form);
      data.delete('website');

      if (FORM_ENDPOINT) {
        var btn = form.querySelector('button[type="submit"]');
        if (btn) { btn.disabled = true; btn.textContent = 'Sending…'; }
        fetch(FORM_ENDPOINT, { method: 'POST', body: data, headers: { 'Accept': 'application/json' } })
          .then(function (r) {
            if (!r.ok) throw new Error('Request failed');
            form.reset();
            setStatus('Thank you — your enquiry has been sent. We will be in touch shortly.', 'ok');
          })
          .catch(function () {
            setStatus('Sorry, your enquiry could not be sent. Please call 07986 904805 or email ' + ENQUIRY_EMAIL + '.', 'err');
          })
          .then(function () {
            if (btn) { btn.disabled = false; btn.textContent = btn.dataset.label || 'Send enquiry'; }
          });
        return;
      }

      // No endpoint configured: open the visitor's email app with the enquiry filled in
      var lines = [];
      Object.keys(LABELS).forEach(function (k) {
        var v = (data.get(k) || '').toString().trim();
        if (v) lines.push(LABELS[k] + ': ' + (k === 'description' ? '\n' + v : v));
      });
      var subject = 'Quotation enquiry – ' + (data.get('project_type') || 'Project') +
        (data.get('company') ? ' – ' + data.get('company') : '');
      var href = 'mailto:' + ENQUIRY_EMAIL +
        '?subject=' + encodeURIComponent(subject) +
        '&body=' + encodeURIComponent(lines.join('\n') + '\n');
      window.location.href = href;
      setStatus('Your email app should now open with your enquiry ready to send. If it does not, please email ' + ENQUIRY_EMAIL + ' or call 07986 904805.', 'ok');
    });
  });
})();
