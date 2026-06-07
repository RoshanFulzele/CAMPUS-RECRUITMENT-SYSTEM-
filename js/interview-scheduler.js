var ROUND_LABELS = {
  technical: { label: 'Technical', icon: '💻', color: '#6c5ce7' },
  hr: { label: 'HR', icon: '👥', color: '#30d158' },
  managerial: { label: 'Managerial', icon: '👔', color: '#ff9f0a' },
  general: { label: 'General', icon: '📋', color: '#22d3ee' },
};

// ─── Company: Slot Creator ──────────────────────────────────────────

function renderCompanySlotCreator(containerId, companyId) {
  var container = document.getElementById(containerId);
  if (!container) return;

  var jobs = getJobsByCompany(companyId);

  if (jobs.length === 0) {
    container.innerHTML =
      '<div class="scheduler-empty">' +
      '  <p>Create a job posting first to schedule interview slots.</p>' +
      '</div>';
    return;
  }

  container.innerHTML =
    '<div class="scheduler-creator">' +
    '  <div class="scheduler-creator-header">' +
    '    <h3>Create Interview Slots</h3>' +
    '    <p>Select a job, date, and time range to generate 30-min blocks</p>' +
    '  </div>' +
    '  <div class="scheduler-creator-form">' +
    '    <div class="form-row">' +
    '      <div class="form-group">' +
    '        <label for="sc-job-select">Job Posting</label>' +
    '        <select id="sc-job-select">';

  jobs.forEach(function (job) {
    container.innerHTML += '<option value="' + job.id + '">' + escapeHtml(job.title) + '</option>';
  });

  var tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  var minDate = tomorrow.toISOString().slice(0, 10);

  container.innerHTML +=
    '        </select>' +
    '      </div>' +
    '      <div class="form-group">' +
    '        <label for="sc-date">Date</label>' +
    '        <input type="date" id="sc-date" min="' + minDate + '" value="' + minDate + '" />' +
    '      </div>' +
    '    </div>' +
    '    <div class="form-row">' +
    '      <div class="form-group">' +
    '        <label for="sc-start-hour">Start Hour (24h)</label>' +
    '        <select id="sc-start-hour">';
  for (var h = 6; h <= 20; h++) {
    var selected = h === 9 ? ' selected' : '';
    container.innerHTML += '<option value="' + h + '"' + selected + '>' + String(h).padStart(2, '0') + ':00</option>';
  }
  container.innerHTML +=
    '        </select>' +
    '      </div>' +
    '      <div class="form-group">' +
    '        <label for="sc-end-hour">End Hour (24h)</label>' +
    '        <select id="sc-end-hour">';
  for (var h2 = 7; h2 <= 21; h2++) {
    var sel = h2 === 17 ? ' selected' : '';
    container.innerHTML += '<option value="' + h2 + '"' + sel + '>' + String(h2).padStart(2, '0') + ':00</option>';
  }
  container.innerHTML +=
    '        </select>' +
    '      </div>' +
    '      <div class="form-group">' +
    '        <label for="sc-round-type">Round Type</label>' +
    '        <select id="sc-round-type">' +
    '          <option value="technical">💻 Technical</option>' +
    '          <option value="hr">👥 HR</option>' +
    '          <option value="managerial">👔 Managerial</option>' +
    '          <option value="general">📋 General</option>' +
    '        </select>' +
    '      </div>' +
    '    </div>' +
    '    <div class="form-row">' +
    '      <div class="form-group">' +
    '        <label for="sc-meeting-link">Meeting Link (optional)</label>' +
    '        <input type="text" id="sc-meeting-link" placeholder="https://meet.google.com/..." />' +
    '      </div>' +
    '    </div>' +
    '    <button type="button" class="btn btn-primary" id="sc-generate-btn">Generate 30-min Slots →</button>' +
    '  </div>' +
    '  <div class="sc-preview" id="sc-preview-area"></div>' +
    '</div>' +
    '<div class="scheduler-manager">' +
    '  <div class="scheduler-manager-header">' +
    '    <h3>Existing Interview Slots</h3>' +
    '    <p>Manage availability across all your jobs</p>' +
    '  </div>' +
    '  <div id="sc-existing-slots">' +
    '    <div class="ats-loading"><p>Loading slots...</p></div>' +
    '  </div>' +
    '</div>';

  document.getElementById('sc-generate-btn').addEventListener('click', function () {
    var jobId = document.getElementById('sc-job-select').value;
    var date = document.getElementById('sc-date').value;
    var startHour = parseInt(document.getElementById('sc-start-hour').value, 10);
    var endHour = parseInt(document.getElementById('sc-end-hour').value, 10);
    var meetingLink = document.getElementById('sc-meeting-link').value.trim();
    var roundType = document.getElementById('sc-round-type').value;

    if (!date) { showToast('Please select a date.', 'error'); return; }
    if (endHour <= startHour) { showToast('End hour must be after start hour.', 'error'); return; }

    var created = createInterviewSlotBatch(jobId, companyId, date, startHour, endHour, meetingLink, roundType);
    var previewArea = document.getElementById('sc-preview-area');
    var roundInfo = ROUND_LABELS[roundType] || ROUND_LABELS.general;
    previewArea.innerHTML =
      '<div class="sc-success-banner">' +
      '  <strong>✓ ' + created.length + ' slots created</strong> for ' +
      escapeHtml(date) + ' (' + String(startHour).padStart(2, '0') + ':00 – ' + String(endHour).padStart(2, '0') + ':00)' +
      ' <span class="sc-round-badge" style="background:' + roundInfo.color + '">' + roundInfo.icon + ' ' + roundInfo.label + '</span>' +
      '</div>';
    showToast('Created ' + created.length + ' interview slots!', 'success');
    renderExistingSlots(companyId);
  });

  renderExistingSlots(companyId);
}

// ─── Company: Existing Slots View ────────────────────────────────────

function renderExistingSlots(companyId) {
  var container = document.getElementById('sc-existing-slots');
  if (!container) return;

  var allSlots = getInterviewSlots({ company_id: companyId });
  var jobs = getAllJobs();
  var jobMap = {};
  jobs.forEach(function (j) { jobMap[j.id] = j; });

  if (allSlots.length === 0) {
    container.innerHTML =
      '<div class="scheduler-empty">' +
      '  <p>No interview slots created yet. Use the form above to generate 30-minute blocks.</p>' +
      '</div>';
    return;
  }

  var grouped = {};
  allSlots.forEach(function (slot) {
    var dateKey = slot.start_time.slice(0, 10);
    if (!grouped[dateKey]) grouped[dateKey] = {};
    var jobKey = slot.job_id;
    if (!grouped[dateKey][jobKey]) grouped[dateKey][jobKey] = [];
    grouped[dateKey][jobKey].push(slot);
  });

  var html = '';
  var sortedDates = Object.keys(grouped).sort();
  sortedDates.forEach(function (date) {
    html += '<div class="sc-date-group"><div class="sc-date-label">📅 ' + escapeHtml(formatDate(date)) + '</div>';
    Object.keys(grouped[date]).forEach(function (jobId) {
      var slots = grouped[date][jobId];
      var job = jobMap[jobId];
      if (!job) return;
      html +=
        '<div class="sc-job-slots">' +
        '  <strong>' + escapeHtml(job.title) + '</strong> — ' + slots.length + ' slots';
      slots.forEach(function (slot) {
        var startTime = new Date(slot.start_time);
        var endTime = new Date(slot.end_time);
        var timeStr = startTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) +
          ' – ' + endTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        var statusClass = slot.status === 'booked' ? 'sc-slot-booked' : 'sc-slot-available';
        var statusText = slot.status === 'booked' ? 'Booked' : 'Available';
        var roundInfo = ROUND_LABELS[slot.round_type] || ROUND_LABELS.general;
        html +=
          '<div class="sc-slot-item ' + statusClass + '">' +
          '  <span class="sc-round-badge-sm" style="background:' + roundInfo.color + '">' + roundInfo.icon + '</span>' +
          '  <span>' + timeStr + '</span>' +
          '  <span class="sc-slot-status">' + statusText + '</span>' +
          '</div>';
      });
      html += '</div>';
    });
    html += '</div>';
  });

  container.innerHTML = html;
}

// ─── Student: Slot Picker with Calendar View ─────────────────────────

function renderStudentSlotPicker(containerId, jobId, studentId) {
  var container = document.getElementById(containerId);
  if (!container) return;

  var job = getJobById(jobId);
  if (!job) {
    container.innerHTML = '<div class="scheduler-empty"><p>Job not found.</p></div>';
    return;
  }

  var existingBookings = getBookedSlotsForStudent(studentId);
  var bookingForThisJob = existingBookings.filter(function (b) { return b.job_id === jobId; });
  var hasBooking = bookingForThisJob.length > 0;

  if (hasBooking) {
    renderBookedView(container, bookingForThisJob[0], studentId, job);
    return;
  }

  var availableSlots = getInterviewSlots({ job_id: jobId, status: 'available' });
  var meta = getCompanyMeta(job.company_id);

  if (availableSlots.length === 0) {
    container.innerHTML =
      '<div class="scheduler-empty">' +
      '  <p>No available interview slots for this position. Check back later or contact the recruiter.</p>' +
      '</div>';
    return;
  }

  renderUpcomingBanner(container, studentId);

  var html =
    '<div class="student-slot-picker">' +
    '  <div class="sp-header">' +
    '    <div class="sp-header-left">' +
    '      <div class="company-logo" style="background:' + meta.color + '">' + meta.initials + '</div>' +
    '      <div>' +
    '        <h3>Schedule Interview</h3>' +
    '        <p>' + escapeHtml(job.title) + ' · ' + escapeHtml(getCompanyName(job.company_id)) + '</p>' +
    '      </div>' +
    '    </div>' +
    '  </div>' +
    '  <p class="sp-instruction">Select an available time slot below to book your interview.</p>';

  var calendarHtml = buildCalendarGrid(availableSlots, studentId, job, container);
  html += calendarHtml;
  html += '</div>';

  container.innerHTML = html;

  container.querySelectorAll('.sp-slot-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var slotId = btn.dataset.slotId;
      bookStudentSlot(slotId, studentId, job, container);
    });
  });
}

// ─── Calendar Grid Builder ───────────────────────────────────────────

function buildCalendarGrid(slots, studentId, job, container) {
  var grouped = {};
  slots.forEach(function (slot) {
    var dateKey = slot.start_time.slice(0, 10);
    if (!grouped[dateKey]) grouped[dateKey] = [];
    grouped[dateKey].push(slot);
  });

  var sortedDates = Object.keys(grouped).sort().slice(0, 7);
  if (sortedDates.length === 0) return '<div class="scheduler-empty"><p>No slots available.</p></div>';

  var allHours = {};
  slots.forEach(function (s) {
    var h = new Date(s.start_time).getHours() + ':' + new Date(s.start_time).getMinutes();
    allHours[h] = true;
  });
  var sortedHours = Object.keys(allHours).sort(function (a, b) {
    var [ah, am] = a.split(':').map(Number);
    var [bh, bm] = b.split(':').map(Number);
    return ah - bh || am - bm;
  });

  var html = '<div class="sc-calendar-wrap"><div class="sc-calendar">';
  html += '<div class="sc-cal-row sc-cal-header">';
  html += '<div class="sc-cal-timehead">Time</div>';
  sortedDates.forEach(function (dateKey) {
    var d = new Date(dateKey + 'T00:00:00');
    html += '<div class="sc-cal-dayhead">' +
      '<span class="sc-cal-dayname">' + d.toLocaleDateString([], { weekday: 'short' }) + '</span>' +
      '<span class="sc-cal-daynum">' + d.toLocaleDateString([], { month: 'short', day: 'numeric' }) + '</span>' +
      '</div>';
  });
  html += '</div>';

  sortedHours.forEach(function (hour) {
    html += '<div class="sc-cal-row">';
    html += '<div class="sc-cal-time">' + hour + '</div>';
    sortedDates.forEach(function (dateKey) {
      var slotForTime = (grouped[dateKey] || []).find(function (s) {
        var st = new Date(s.start_time);
        var sh = String(st.getHours()).padStart(2, '0') + ':' + String(st.getMinutes()).padStart(2, '0');
        return sh === hour;
      });
      if (slotForTime) {
        var roundInfo = ROUND_LABELS[slotForTime.round_type] || ROUND_LABELS.general;
        html += '<div class="sc-cal-cell">' +
          '<button type="button" class="sp-slot-btn sc-cal-btn" data-slot-id="' + slotForTime.id + '" style="border-color:' + roundInfo.color + '">' +
          '  <span class="sc-cal-btn-time">' + hour + '</span>' +
          '  <span class="sc-cal-btn-round" style="color:' + roundInfo.color + '">' + roundInfo.icon + ' ' + roundInfo.label + '</span>' +
          '</button></div>';
      } else {
        html += '<div class="sc-cal-cell sc-cal-empty">—</div>';
      }
    });
    html += '</div>';
  });

  html += '</div></div>';
  return html;
}

// ─── Student: Booked / Upcoming / Past View ──────────────────────────

function renderBookedView(container, slot, studentId, job) {
  var companyName = getCompanyName(job.company_id);
  var meta = getCompanyMeta(job.company_id);
  var startTime = new Date(slot.start_time);
  var roundInfo = ROUND_LABELS[slot.round_type] || ROUND_LABELS.general;

  var html =
    '<div class="scheduler-booked-view animate-in">' +
    '  <div class="sc-success-modal">' +
    '    <div class="sc-success-icon">🎯</div>' +
    '    <h3>Interview Scheduled!</h3>' +
    '    <p>Your slot is confirmed with ' + escapeHtml(companyName) + '</p>' +
    '    <div class="sc-booking-details">' +
    '      <div class="sc-detail-row"><span>📅 Date</span><strong>' + escapeHtml(startTime.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })) + '</strong></div>' +
    '      <div class="sc-detail-row"><span>⏰ Time</span><strong>' + escapeHtml(startTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })) + ' – ' + escapeHtml(new Date(slot.end_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })) + '</strong></div>' +
    '      <div class="sc-detail-row"><span>🏢 Role</span><strong>' + escapeHtml(job.title) + '</strong></div>' +
    '      <div class="sc-detail-row"><span>🏢 Company</span><strong>' + escapeHtml(companyName) + '</strong></div>' +
    '      <div class="sc-detail-row"><span>🎯 Round</span><strong><span class="sc-round-badge-sm" style="background:' + roundInfo.color + '">' + roundInfo.icon + ' ' + roundInfo.label + '</span></strong></div>' +
    (slot.meeting_link ? '<div class="sc-detail-row"><span>🔗 Meeting</span><strong><a href="' + escapeHtml(slot.meeting_link) + '" target="_blank">' + escapeHtml(slot.meeting_link) + '</a></strong></div>' : '') +
    '    </div>' +
    '    <div class="sc-countdown" id="sc-countdown" data-target="' + slot.start_time + '">' +
    '      <div class="sc-countdown-display"><span id="sc-countdown-text">Loading countdown...</span></div>' +
    '    </div>' +
    '    <div class="sc-booked-actions">' +
    '      <button type="button" class="btn btn-glass" id="sc-reschedule-btn">🔄 Reschedule</button>' +
    '      <button type="button" class="btn btn-ghost" id="sc-cancel-btn" style="color:#ff453a">✕ Cancel Booking</button>' +
    '    </div>' +
    '  </div>' +
    '</div>';

  container.innerHTML = html;

  startCountdown(slot.start_time);

  document.getElementById('sc-cancel-btn').addEventListener('click', function () {
    if (!confirm('Cancel this interview slot? It will be released for others.')) return;
    var result = cancelStudentInterviewSlot(slot.id, studentId);
    if (result.error) { showToast(result.error, 'error'); return; }
    showToast('Booking cancelled.', 'info');
    renderStudentSlotPicker(container.id || 'interview-picker-container', job.id, studentId);
  });

  document.getElementById('sc-reschedule-btn').addEventListener('click', function () {
    if (!confirm('Cancel current booking so you can pick a new slot?')) return;
    var result = cancelStudentInterviewSlot(slot.id, studentId);
    if (result.error) { showToast(result.error, 'error'); return; }
    showToast('Booking released. Pick a new slot below.', 'info');
    renderStudentSlotPicker(container.id || 'interview-picker-container', job.id, studentId);
  });
}

function renderUpcomingBanner(container, studentId) {
  var upcoming = getStudentUpcomingInterviews(studentId);
  var past = getStudentPastInterviews(studentId);

  if (upcoming.length === 0 && past.length === 0) return;

  var existing = container.querySelector('.sc-upcoming-banner');
  if (existing) return;

  var banner = document.createElement('div');
  banner.className = 'sc-upcoming-banner';

  if (upcoming.length > 0) {
    var next = upcoming[0];
    var job = getJobById(next.job_id);
    var companyName = job ? getCompanyName(job.company_id) : '—';
    var startTime = new Date(next.start_time);
    banner.innerHTML +=
      '<div class="sc-upcoming-item">' +
      '  <span class="sc-upcoming-dot pulse-dot"></span>' +
      '  <strong>Upcoming:</strong> ' +
      escapeHtml(companyName) + ' · ' +
      escapeHtml(startTime.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })) + ' at ' +
      escapeHtml(startTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })) +
      ' <a href="#" class="sc-upcoming-link" data-job-id="' + next.job_id + '">View</a>' +
      '</div>';
  }
  if (past.length > 0) {
    banner.innerHTML +=
      '<div class="sc-upcoming-item" style="opacity:0.6">' +
      '  <span>✓</span> <strong>' + past.length + ' past interview' + (past.length > 1 ? 's' : '') + '</strong>' +
      '</div>';
  }

  container.insertBefore(banner, container.firstChild);

  banner.querySelectorAll('.sc-upcoming-link').forEach(function (link) {
    link.addEventListener('click', function (e) {
      e.preventDefault();
      var jId = link.dataset.jobId;
      var jobs = getOpenJobs();
      var idx = jobs.findIndex(function (j) { return j.id === jId; });
      if (idx >= 0) {
        var select = document.getElementById('ats-job-select') || document.getElementById('job-select');
        if (select) { select.value = jId; select.dispatchEvent(new Event('change')); }
      }
    });
  });
}

// ─── Countdown Timer ─────────────────────────────────────────────────

function startCountdown(targetIso) {
  var el = document.getElementById('sc-countdown-text');
  if (!el) return;

  function update() {
    var now = new Date();
    var target = new Date(targetIso);
    var diff = target - now;
    if (diff <= 0) {
      el.textContent = '🎉 Interview time! Join your meeting now.';
      return;
    }
    var days = Math.floor(diff / (1000 * 60 * 60 * 24));
    var hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    var mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    var secs = Math.floor((diff % (1000 * 60)) / 1000);
    var parts = [];
    if (days > 0) parts.push(days + 'd');
    parts.push(String(hours).padStart(2, '0') + 'h');
    parts.push(String(mins).padStart(2, '0') + 'm');
    parts.push(String(secs).padStart(2, '0') + 's');
    el.textContent = parts.join(' ');
  }

  update();
  setInterval(update, 1000);
}

// ─── Student: Book Slot ──────────────────────────────────────────────

function bookStudentSlot(slotId, studentId, job, container) {
  var result = bookInterviewSlot(slotId, studentId);
  if (result.error) {
    showToast(result.error, 'error');
    return;
  }
  var slot = result.slot;
  renderBookedView(container, slot, studentId, job);
  showToast('Interview booked successfully! 🎯', 'success');
}
