// ─── ANIMATED COUNTER ────────────────────────────────────────────

function animateCounter(el, target, suffix, prefix) {
  if (!el) return;
  var current = 0;
  var duration = Math.min(1200, Math.max(400, target * 8));
  var stepTime = Math.max(12, Math.floor(duration / target));
  var step = Math.max(1, Math.floor(target / (duration / stepTime)));
  var interval = setInterval(function () {
    current += step;
    if (current >= target) {
      current = target;
      clearInterval(interval);
    }
    el.textContent = (prefix || '') + current + (suffix || '');
  }, stepTime);
}

// ─── TYPING EFFECT ───────────────────────────────────────────────

function typeText(el, text, speed) {
  if (!el) return;
  el.classList.add('typing-text');
  el.textContent = '';
  var i = 0;
  function type() {
    if (i < text.length) {
      el.textContent += text[i];
      i++;
      setTimeout(type, speed || 35 + Math.random() * 30);
    } else {
      el.classList.remove('typing-text');
    }
  }
  type();
}

// ─── PARTICLES ───────────────────────────────────────────────────

function injectParticles() {
  if (document.querySelector('.particle-container')) return;
  var container = document.createElement('div');
  container.className = 'particle-container';
  var colors = ['rgba(108,92,231,0.3)', 'rgba(168,85,247,0.25)', 'rgba(6,182,212,0.2)', 'rgba(236,72,153,0.15)', 'rgba(48,209,88,0.15)'];
  for (var i = 0; i < 18; i++) {
    var p = document.createElement('div');
    p.className = 'particle';
    p.style.left = (Math.random() * 95 + 2) + '%';
    p.style.animationDuration = (10 + Math.random() * 15) + 's';
    p.style.animationDelay = (Math.random() * 10) + 's';
    p.style.width = (2 + Math.random() * 3) + 'px';
    p.style.height = p.style.width;
    p.style.background = colors[i % colors.length];
    container.appendChild(p);
  }
  document.body.appendChild(container);
}

// ─── SKELETON LOADING ────────────────────────────────────────────

function showSkeleton(containerId, type) {
  var el = document.getElementById(containerId);
  if (!el) return;
  if (type === 'stats') {
    el.innerHTML =
      '<div class="stats-row">' +
      '  <div class="skeleton-loader" style="height:90px;border-radius:20px"></div>' +
      '  <div class="skeleton-loader" style="height:90px;border-radius:20px"></div>' +
      '  <div class="skeleton-loader" style="height:90px;border-radius:20px"></div>' +
      '  <div class="skeleton-loader" style="height:90px;border-radius:20px"></div>' +
      '</div>';
  } else if (type === 'cards') {
    var html = '<div class="cards-grid">';
    for (var i = 0; i < 3; i++) {
      html += '<div class="skeleton-loader" style="height:200px;border-radius:24px"></div>';
    }
    html += '</div>';
    el.innerHTML = html;
  }
}

// ─── AMBIENT ORBS ────────────────────────────────────────────────

function initAmbientOrbs() {
  var orbs = [
    { class: 'orb-bg orb-bg-1' },
    { class: 'orb-bg orb-bg-2' },
    { class: 'orb-bg orb-bg-3' },
  ];
  orbs.forEach(function (orb) {
    var el = document.createElement('div');
    el.className = orb.class;
    document.body.appendChild(el);
  });
}
initAmbientOrbs();
injectParticles();

// ─── MOUSE GLOW FOLLOWER ─────────────────────────────────────────

function initMouseGlow() {
  if (document.getElementById('mouse-glow')) return;
  var dot = document.createElement('div');
  dot.id = 'mouse-glow';
  var style = {
    position: 'fixed',
    width: '300px',
    height: '300px',
    borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(108,92,231,0.06), transparent 70%)',
    pointerEvents: 'none',
    zIndex: '9999',
    transform: 'translate(-50%, -50%)',
    transition: 'opacity 0.3s ease',
    opacity: '0',
  };
  Object.assign(dot.style, style);
  document.body.appendChild(dot);

  var idleTimer;
  document.addEventListener('mousemove', function (e) {
    dot.style.opacity = '1';
    dot.style.left = e.clientX + 'px';
    dot.style.top = e.clientY + 'px';
    clearTimeout(idleTimer);
    idleTimer = setTimeout(function () { dot.style.opacity = '0'; }, 3000);
  });
}

// ─── SCROLL REVEAL (IntersectionObserver) ────────────────────────

function initScrollReveal() {
  if (!('IntersectionObserver' in window)) {
    document.querySelectorAll('.reveal').forEach(function (el) { el.classList.add('visible'); });
    return;
  }
  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

  document.querySelectorAll('.reveal').forEach(function (el) { observer.observe(el); });
}

// ─── CONFETTI ─────────────────────────────────────────────────────

function burstConfetti(originX, originY) {
  var canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:99999';
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  document.body.appendChild(canvas);
  var ctx = canvas.getContext('2d');
  var particles = [];
  var colors = ['#6c5ce7', '#a855f7', '#22d3ee', '#30d158', '#ff9f0a', '#ff6482', '#f1f1f7'];

  for (var i = 0; i < 80; i++) {
    particles.push({
      x: originX || window.innerWidth / 2,
      y: originY || window.innerHeight / 2,
      vx: (Math.random() - 0.5) * 16,
      vy: -Math.random() * 16 - 4,
      size: 4 + Math.random() * 6,
      color: colors[Math.floor(Math.random() * colors.length)],
      rotation: Math.random() * 360,
      spin: (Math.random() - 0.5) * 12,
      gravity: 0.35 + Math.random() * 0.2,
      opacity: 1,
    });
  }

  var frames = 0;
  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    var alive = false;
    particles.forEach(function (p) {
      p.x += p.vx;
      p.vy += p.gravity;
      p.y += p.vy;
      p.vx *= 0.99;
      p.rotation += p.spin;
      p.opacity -= 0.004;
      if (p.opacity <= 0) return;
      alive = true;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation * Math.PI / 180);
      ctx.globalAlpha = Math.max(0, p.opacity);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      ctx.restore();
    });
    frames++;
    if (alive && frames < 200) {
      requestAnimationFrame(draw);
    } else {
      canvas.remove();
    }
  }
  draw();
}

// ─── PAGE TRANSITION ─────────────────────────────────────────────

function pageTransition(href) {
  var overlay = document.getElementById('page-transition');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'page-transition';
    overlay.style.cssText =
      'position:fixed;inset:0;z-index:99998;pointer-events:none;' +
      'background:linear-gradient(135deg,#07070f,#0d0d1a);' +
      'transform:translateY(100%);transition:transform 0.5s cubic-bezier(0.22,1,0.36,1);';
    document.body.appendChild(overlay);
  }
  overlay.style.pointerEvents = 'auto';
  overlay.style.transform = 'translateY(0)';
  setTimeout(function () {
    window.location.href = href;
  }, 450);
}

// ─── 3D CARD TILT ────────────────────────────────────────────────

function initCardTilt(selector) {
  document.querySelectorAll(selector).forEach(function (card) {
    card.addEventListener('mousemove', function (e) {
      var rect = card.getBoundingClientRect();
      var x = (e.clientX - rect.left) / rect.width - 0.5;
      var y = (e.clientY - rect.top) / rect.height - 0.5;
      card.style.transform = 'perspective(800px) rotateY(' + (x * 6) + 'deg) rotateX(' + (-y * 6) + 'deg)';
    });
    card.addEventListener('mouseleave', function () {
      card.style.transform = 'perspective(800px) rotateY(0deg) rotateX(0deg)';
    });
  });
}

// ─── TOAST ────────────────────────────────────────────────────────

function showToast(message, type) {
  let container = document.querySelector(".toast-container");
  if (!container) {
    container = document.createElement("div");
    container.className = "toast-container";
    document.body.appendChild(container);
  }
  const toast = document.createElement("div");
  toast.className = "toast toast-" + (type === "success" ? "success" : type === "info" ? "info" : "error");
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(function () { if (toast.parentNode) toast.remove(); }, 4000);
}

// ─── ALERT ────────────────────────────────────────────────────────

function showAlert(container, message, type) {
  if (!container) return;
  container.innerHTML =
    '<div class="alert alert-' +
    (type === "success" ? "success" : type === "warning" ? "warning" : "error") +
    '">' + escapeHtml(message) + "</div>";
}

function showAlertList(container, title, reasons) {
  if (!container) return;
  let html = '<div class="alert alert-error"><strong>' + escapeHtml(title) + "</strong><ul>";
  reasons.forEach(function (r) { html += "<li>" + escapeHtml(r) + "</li>"; });
  html += "</ul></div>";
  container.innerHTML = html;
}

// ─── HELPERS ──────────────────────────────────────────────────────

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function openModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add("open");
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove("open");
}

function initModalClose(modalId) {
  const overlay = document.getElementById(modalId);
  if (!overlay) return;
  overlay.querySelectorAll("[data-close-modal]").forEach(function (btn) {
    btn.addEventListener("click", function () { closeModal(modalId); });
  });
  overlay.addEventListener("click", function (e) {
    if (e.target === overlay) closeModal(modalId);
  });
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString();
}

function statusLabel(status) {
  return status.replace(/_/g, " ");
}

// ─── AUTO-INIT ON DOM READY ──────────────────────────────────────

if (document.readyState !== 'loading') {
  initMouseGlow();
  initScrollReveal();
} else {
  document.addEventListener('DOMContentLoaded', function () {
    initMouseGlow();
    initScrollReveal();
  });
}
