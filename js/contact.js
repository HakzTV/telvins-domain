/**
 * Contact Form — Formspree submission
 * Endpoint: https://formspree.io/f/xgaapvor
 */
(function () {
  var chooser = document.getElementById('contactChooser');
  var choiceButtons = document.querySelectorAll('[data-contact-choice]');
  var panels = document.querySelectorAll('[data-contact-panel]');
  var activeChoice = null;

  function showPanel(button) {
    var panelId = button.getAttribute('aria-controls');
    var panel = document.getElementById(panelId);

    if (!panel) return;

    activeChoice = button;
    chooser.hidden = true;

    panels.forEach(function (item) {
      item.hidden = item !== panel;
    });

    choiceButtons.forEach(function (item) {
      item.setAttribute('aria-expanded', item === button ? 'true' : 'false');
    });

    var heading = panel.querySelector('h3');
    if (heading) heading.focus();
  }

  choiceButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      showPanel(button);
    });
  });

  document.querySelectorAll('[data-contact-back]').forEach(function (button) {
    button.addEventListener('click', function () {
      panels.forEach(function (panel) {
        panel.hidden = true;
      });
      chooser.hidden = false;
      choiceButtons.forEach(function (choice) {
        choice.setAttribute('aria-expanded', 'false');
      });
      if (activeChoice) activeChoice.focus();
    });
  });

  var form   = document.getElementById('f');
  var btn    = document.getElementById('fsb');
  var status = document.getElementById('fs');

  if (!form) return;

  var MIN_SUBMIT_MS = 2500;
  var COOLDOWN_MS = 30000;
  var COOLDOWN_KEY = 'tv_contact_last_submit';
  var formOpenedAt = Date.now();

  // Reset dwell timer whenever the message panel is opened
  choiceButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      formOpenedAt = Date.now();
    });
  });

  function showStatus(type, message) {
    status.removeAttribute('hidden');
    status.className = 'form-status form-status--' + type;
    status.textContent = message;
  }

  function setLoading(loading) {
    if (loading) {
      btn.disabled = true;
      btn.innerHTML = '<b>…</b>Sending…';
    } else {
      btn.disabled = false;
      btn.innerHTML = '<b>↗</b>Send message';
    }
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();

    // 1. Honeypot check — silently ignore automated bot fills
    var honeypot = form.elements['_gotcha'];
    if (honeypot && honeypot.value.trim() !== '') {
      return;
    }

    // 2. Minimum interaction time check — block instant bot submissions
    if (Date.now() - formOpenedAt < MIN_SUBMIT_MS) {
      showStatus('error', '✕ Please take a moment to review your message before sending.');
      return;
    }

    // 3. Per-session cooldown — prevent rapid repeat submissions
    try {
      var lastSubmit = Number(sessionStorage.getItem(COOLDOWN_KEY) || 0);
      if (lastSubmit && Date.now() - lastSubmit < COOLDOWN_MS) {
        showStatus('error', '✕ Please wait a few seconds before sending another message.');
        return;
      }
    } catch (_) {}

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    // 4. Payload length guard
    var nameVal = (form.elements['name'] && form.elements['name'].value || '').trim();
    var emailVal = (form.elements['email'] && form.elements['email'].value || '').trim();
    var msgVal = (form.elements['message'] && form.elements['message'].value || '').trim();
    if (!nameVal || nameVal.length > 120 || emailVal.length > 254 || !msgVal || msgVal.length > 5000) {
      showStatus('error', '✕ Please check your name, email, and message length.');
      return;
    }

    setLoading(true);
    status.setAttribute('hidden', '');

    var data = new FormData(form);

    fetch('https://formspree.io/f/xgaapvor', {
      method: 'POST',
      body: data,
      headers: { 'Accept': 'application/json' }
    })
    .then(function (res) {
      if (res.ok) {
        try { sessionStorage.setItem(COOLDOWN_KEY, String(Date.now())); } catch (_) {}
        showStatus('success', '✓ Message sent — I\'ll get back to you shortly.');
        form.reset();
      } else {
        return res.json().then(function (body) {
          var msg = (body && body.errors && body.errors[0] && body.errors[0].message)
            ? body.errors[0].message
            : 'Something went wrong. Try emailing me directly.';
          showStatus('error', '✕ ' + msg);
        });
      }
    })
    .catch(function () {
      showStatus('error', '✕ Network error — check your connection and try again.');
    })
    .finally(function () {
      setLoading(false);
    });
  });
})();
