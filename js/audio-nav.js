// ─── VOICE NAVIGATION SYSTEM ─────────────────────────────────────
(function () {
  var isListening = false;
  var recognition = null;
  var btn = null;
  var statusEl = null;
  var transcriptEl = null;
  var restartTimer = null;
  var retryCount = 0;

  // ── Command map: key → action ──
  var commandMap = {
    overview:        { page: 'overview',      action: 'navigate' },
    home:            { page: 'overview',      action: 'navigate' },
    dashboard:       { page: 'overview',      action: 'navigate' },
    internships:     { page: 'internships',   action: 'navigate' },
    internship:      { page: 'internships',   action: 'navigate' },
    'full time':     { page: 'fulltime',      action: 'navigate' },
    fulltime:        { page: 'fulltime',      action: 'navigate' },
    'full-time':     { page: 'fulltime',      action: 'navigate' },
    full:            { page: 'fulltime',      action: 'navigate' },
    jobs:            { page: 'fulltime',      action: 'navigate' },
    job:             { page: 'fulltime',      action: 'navigate' },
    applications:    { page: 'applications',  action: 'navigate' },
    application:     { page: 'applications',  action: 'navigate' },
    interviews:      { page: 'interviews',    action: 'navigate' },
    interview:       { page: 'interviews',    action: 'navigate' },
    'ai analysis':   { page: 'ats',           action: 'navigate' },
    ats:             { page: 'ats',           action: 'navigate' },
    resume:          { page: 'ats',           action: 'navigate' },
    analysis:        { page: 'ats',           action: 'navigate' },
    blogs:           { page: 'blogs',         action: 'navigate' },
    blog:            { page: 'blogs',         action: 'navigate' },
    tips:            { page: 'blogs',         action: 'navigate' },
    events:          { page: 'events',        action: 'navigate' },
    event:           { page: 'events',        action: 'navigate' },
    notifications:   { page: 'notifications', action: 'navigate' },
    notification:    { page: 'notifications', action: 'navigate' },
    notif:           { page: 'notifications', action: 'navigate' },
    notify:          { page: 'notifications', action: 'navigate' },
    'scroll down':   { action: 'scroll', top: 300 },
    'scroll up':     { action: 'scroll', top: -300 },
    'go down':       { action: 'scroll', top: 300 },
    'go up':         { action: 'scroll', top: -300 },
    top:             { action: 'scroll', top: -99999 },
    'go to top':     { action: 'scroll', top: -99999 },
    'sign out':      { action: 'logout' },
    logout:          { action: 'logout' },
    'log out':       { action: 'logout' },
    'stop listening':{ action: 'stop' },
    stop:            { action: 'stop' },
    'go back':       { action: 'back' },
    back:            { action: 'back' },
    help:            { action: 'help' },
    commands:        { action: 'help' },
    refresh:         { action: 'refresh' },
    reload:          { action: 'refresh' },
  };

  // ── Init ──
  function init() {
    var SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    createUI();

    if (!SpeechRecognition) {
      console.log('Speech recognition not supported');
      setPermanentError('Speech recognition not supported in this browser. Use Chrome or Edge.');
      return;
    }

    // Chrome blocks microphone on file:// protocol
    if (window.location.protocol === 'file:') {
      setPermanentError('Speech needs localhost or HTTPS (file:// blocked by browser). Use a local server.');
      return;
    }

    recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onresult = function (e) {
      for (var i = e.resultIndex; i < e.results.length; i++) {
        var transcript = e.results[i][0].transcript.toLowerCase().trim();
        if (e.results[i].isFinal) {
          transcript = transcript.replace(/\.+$/, '').trim();
          if (transcript) {
            try { handleCommand(transcript); } catch (ex) { console.error('Voice cmd error:', ex); showStatus('Error: ' + ex.message, 'error'); }
          }
        } else {
          // interim result — show what it's hearing live
          if (transcript) showStatus('Heard: "' + transcript + '"', 'listening');
        }
      }
    };

    recognition.onerror = function (e) {
      if (e.error === 'no-speech') {
        showStatus('Say a command...', '');
        retryCount = 0;
      } else if (e.error === 'aborted') {
        // user stopped, no message needed
      } else if (e.error === 'not-allowed') {
        showStatus('Microphone blocked. Allow mic access.', 'error');
      } else if (e.error === 'network') {
        showStatus('Voice server blocked (ISP/country). Retrying every 30s...', 'error');
        clearRestart();
        // Keep retrying every 30s indefinitely (so VPN/network switch picks up)
        scheduleRetry();
      } else {
        showStatus('Voice error: ' + e.error, 'error');
      }
      setListening(false);
      // auto-restart if we were listening and it wasn't a manual stop
      if (e.error !== 'aborted' && e.error !== 'not-allowed' && e.error !== 'network') {
        scheduleRestart();
      }
    };

    // ── Manual retry when user clicks status bar ──
    if (statusEl) {
      statusEl.style.cursor = 'pointer';
      statusEl.title = 'Click to retry voice';
      statusEl.addEventListener('click', function () {
        if (!isListening) startListening();
      });
    }

    recognition.onend = function () {
      if (isListening) {
        // unexpected end — auto-restart
        scheduleRestart();
      } else {
        setListening(false);
      }
    };
  }

  // ── UI ──
  function createUI() {
    // floating mic button
    btn = document.createElement('button');
    btn.id = 'audio-nav-btn';
    btn.setAttribute('aria-label', 'Voice navigation');
    btn.innerHTML =
      '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>' +
      '<path d="M19 10v2a7 7 0 0 1-14 0v-2"/>' +
      '<line x1="12" y1="19" x2="12" y2="23"/>' +
      '<line x1="8" y1="23" x2="16" y2="23"/>' +
      '</svg>';
    btn.title = 'Voice Navigation (Ctrl+Shift+V)';
    document.body.appendChild(btn);

    // status bar
    statusEl = document.createElement('div');
    statusEl.id = 'audio-nav-status';
    statusEl.innerHTML = '<span class="an-status-text">Tap mic and say a command</span>';
    document.body.appendChild(statusEl);

    // transcript toast
    transcriptEl = document.createElement('div');
    transcriptEl.id = 'audio-nav-toast';
    document.body.appendChild(transcriptEl);

    btn.addEventListener('click', function () {
      if (isListening) stopListening(); else startListening();
    });

    document.addEventListener('keydown', function (e) {
      if (e.ctrlKey && e.shiftKey && e.key === 'V') {
        e.preventDefault();
        if (isListening) stopListening(); else startListening();
      }
    });
  }

  // ── Recognition control ──
  function startListening() {
    if (!recognition) {
      // Check if there's a permanent error already shown
      var msg = 'Speech recognition unavailable. Open in Chrome/Edge via localhost or HTTPS.';
      if (statusEl && statusEl.classList.contains('an-status-error')) {
        msg = statusEl.querySelector('.an-status-text').textContent;
      }
      showStatus(msg, 'error');
      // Keep this visible longer since it's helpful
      clearTimeout(statusEl._hide);
      statusEl._hide = setTimeout(function () { statusEl.classList.remove('an-visible'); }, 5000);
      return;
    }
    clearRestart();
    retryCount = 0;
    try {
      recognition.start();
      setListening(true);
      showStatus('Listening...', 'listening');
    } catch (e) {
      // already started — force stop and restart
      try { recognition.stop(); } catch (ex) {}
      setTimeout(function () {
        try {
          recognition.start();
          setListening(true);
          showStatus('Listening...', 'listening');
        } catch (ex2) {
          showStatus('Could not start', 'error');
        }
      }, 300);
    }
  }

  function stopListening() {
    clearRestart();
    if (recognition) {
      try { recognition.stop(); } catch (e) {}
    }
    setListening(false);
    showStatus('Stopped', '');
    // hide status after a moment
    setTimeout(function () { statusEl && statusEl.classList.remove('an-visible'); }, 1200);
  }

  function setListening(state) {
    isListening = state;
    if (btn) btn.classList.toggle('an-active', state);
  }

  function scheduleRestart() {
    clearRestart();
    if (!isListening) return;
    restartTimer = setTimeout(function () {
      if (isListening) {
        try {
          recognition.start();
        } catch (e) {}
      }
    }, 500);
  }

  function scheduleRetry() {
    clearRestart();
    if (!isListening) return;
    restartTimer = setTimeout(function () {
      if (isListening) {
        showStatus('Retrying voice connection...', '');
        try { recognition.start(); } catch (e) {}
      }
    }, 30000);
  }

  function clearRestart() {
    if (restartTimer) { clearTimeout(restartTimer); restartTimer = null; }
  }

  // ── Status display ──
  function showStatus(text, type) {
    if (!statusEl) return;
    // reset all status classes but keep the span child
    statusEl.className = '';
    var span = statusEl.querySelector('.an-status-text');
    if (span) span.textContent = text;
    else statusEl.innerHTML = '<span class="an-status-text">' + escapeHtml(text) + '</span>';
    if (type) statusEl.classList.add('an-status-' + type);
    statusEl.classList.add('an-visible');
    // auto-hide success/error after a moment (unless permanent)
    if (type === 'success') {
      clearTimeout(statusEl._hide);
      statusEl._hide = setTimeout(function () {
        statusEl.classList.remove('an-visible');
      }, 2500);
    }
  }

  function setPermanentError(text) {
    if (!statusEl) return;
    statusEl.className = '';
    var span = statusEl.querySelector('.an-status-text');
    if (span) span.textContent = text;
    else statusEl.innerHTML = '<span class="an-status-text">' + escapeHtml(text) + '</span>';
    statusEl.classList.add('an-status-error', 'an-visible');
    if (btn) btn.title = text;
    // Never auto-hides — permanent
  }

  function showToast(text, duration) {
    if (!transcriptEl) return;
    transcriptEl.textContent = text;
    transcriptEl.className = '';
    transcriptEl.classList.add('an-visible');
    clearTimeout(transcriptEl._hide);
    transcriptEl._hide = setTimeout(function () {
      transcriptEl.classList.remove('an-visible');
    }, duration || 2000);
  }

  // ── Command handling ──
  function handleCommand(transcript) {
    console.log('🎤 Voice heard:', transcript);
    showToast('"' + transcript + '"', 3000);

    // Normalize: remove punctuation, extra spaces
    var clean = transcript.replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, ' ').trim();

    // 1. exact match on transcript
    var cmd = commandMap[transcript];
    if (!cmd) cmd = commandMap[clean];

    // 2. fuzzy: find any key that appears as a word
    if (!cmd) {
      var words = clean.split(/\s+/);
      for (var w = 0; w < words.length; w++) {
        var wd = words[w];
        if (commandMap[wd]) {
          cmd = commandMap[wd];
          break;
        }
      }
    }

    // 3. fuzzy: find any multi-word key that is a substring
    if (!cmd) {
      var keys = Object.keys(commandMap);
      keys.sort(function (a, b) { return b.length - a.length; });
      for (var i = 0; i < keys.length; i++) {
        if (clean.indexOf(keys[i]) !== -1) {
          cmd = commandMap[keys[i]];
          break;
        }
      }
    }

    if (!cmd) {
      showStatus('Not recognized. Say "help"', 'error');
      return;
    }

    showStatus('Got it!', 'success');

    switch (cmd.action) {
      case 'navigate':
        navigateTo(cmd.page);
        break;
      case 'scroll':
        window.scrollBy({ top: cmd.top, behavior: 'smooth' });
        break;
      case 'logout':
        if (typeof window.logout === 'function') window.logout();
        else if (typeof clearSession === 'function') {
          clearSession();
          window.location.href = 'login.html';
        } else {
          sessionStorage.removeItem('campus_recruit_session');
          window.location.href = 'login.html';
        }
        break;
      case 'stop':
        stopListening();
        break;
      case 'back':
        window.history.back();
        break;
      case 'refresh':
        window.location.reload();
        break;
      case 'help':
        showHelp();
        break;
    }
  }

  function navigateTo(page) {
    // Try app-level showPage first
    if (window.studentApp && typeof window.studentApp.showPage === 'function') {
      window.studentApp.showPage(page);
      return;
    }
    if (window.companyApp && typeof window.companyApp.showPage === 'function') {
      window.companyApp.showPage(page);
      return;
    }
    if (window.tpoApp && typeof window.tpoApp.showPage === 'function') {
      window.tpoApp.showPage(page);
      return;
    }
    // Fallback: click the sidebar link
    var link = document.querySelector('.sidebar-nav a[data-page="' + page + '"]');
    if (link) { link.click(); return; }
    // Last resort: hash navigation
    var path = window.location.pathname.replace(/\\/g, '/').toLowerCase();
    if (path.indexOf('student') !== -1) {
      window.location.href = 'student.html#' + page;
    } else if (path.indexOf('company') !== -1) {
      window.location.href = 'company.html#' + page;
    } else if (path.indexOf('tpo') !== -1) {
      window.location.href = 'tpo.html#' + page;
    }
  }

  function showHelp() {
    var list = [
      'Overview / Home', 'Internships', 'Full-time Jobs', 'Applications',
      'Interviews', 'AI Analysis', 'Blogs', 'Events', 'Notifications',
      'Scroll up / down', 'Go to top', 'Sign out', 'Stop listening'
    ];
    var msg = 'Say: ' + list.join(' · ');
    showStatus(msg, '');
    if (transcriptEl) {
      transcriptEl.textContent = msg;
      transcriptEl.className = '';
      transcriptEl.classList.add('an-visible', 'an-toast-help');
      clearTimeout(transcriptEl._hide);
      transcriptEl._hide = setTimeout(function () {
        transcriptEl.classList.remove('an-visible', 'an-toast-help');
      }, 6000);
    }
  }

  function escapeHtml(t) {
    if (!t) return '';
    return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // ── Boot ──
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
