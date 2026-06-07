var KANBAN_DRAGGED_CARD = null;

var KANBAN_COLUMN_CONFIG = [
  { id: 'applied', label: 'Applied', icon: '📋', color: '#6366f1' },
  { id: 'test_shortlist', label: 'Aptitude Test', icon: '📝', color: '#f59e0b' },
  { id: 'interviewing', label: 'Technical Interview', icon: '💻', color: '#06b6d4' },
  { id: 'selected', label: 'Selected', icon: '🎉', color: '#10b981' },
];

function renderKanbanBoard(containerId, companyId) {
  var container = document.getElementById(containerId);
  if (!container) return;

  var allApps = getKanbanApplications(companyId);
  // Group by status
  var columns = {};
  allApps.forEach(function (app) {
    if (!columns[app.status]) columns[app.status] = [];
    columns[app.status].push(app);
  });

  container.innerHTML =
    '<div class="kanban-toolbar">' +
    '  <h3>Recruitment Pipeline</h3>' +
    '  <p>Drag cards between columns to update application status</p>' +
    '</div>' +
    '<div class="kanban-board" id="kanban-board">';

  KANBAN_COLUMN_CONFIG.forEach(function (config) {
    var cards = columns[config.id] || [];
    container.innerHTML +=
      '<div class="kanban-column" data-column="' + config.id + '">' +
      '  <div class="kanban-column-header" style="border-top-color:' + config.color + '">' +
      '    <span class="kanban-col-icon">' + config.icon + '</span>' +
      '    <h4>' + config.label + '</h4>' +
      '    <span class="kanban-col-count">' + cards.length + '</span>' +
      '  </div>' +
      '  <div class="kanban-cards-container" data-column="' + config.id + '">';
    cards.forEach(function (card) {
      container.innerHTML += buildKanbanCard(card);
    });
    container.innerHTML +=
    '  </div>' +
    '</div>';
  });

  container.innerHTML += '</div>';

  initKanbanDragDrop(companyId);
}

function buildKanbanCard(card) {
  var initials = (card.full_name || '?').split(' ').map(function (n) { return n[0]; }).join('').slice(0, 2).toUpperCase();
  var cgpaColor = parseFloat(card.cgpa) >= 8 ? '#30d158' : parseFloat(card.cgpa) >= 6 ? '#ff9f0a' : '#ff453a';
  return '' +
    '<div class="kanban-card" draggable="true" data-app-id="' + card.id + '" data-student="' + escapeHtml(card.full_name) + '">' +
    '  <div class="kanban-card-top">' +
    '    <div class="kanban-card-avatar" style="background:' + cgpaColor + '">' + initials + '</div>' +
    '    <div class="kanban-card-info">' +
    '      <strong>' + escapeHtml(card.full_name) + '</strong>' +
    '      <span class="kanban-card-email">' + escapeHtml(card.email) + '</span>' +
    '    </div>' +
    '  </div>' +
    '  <div class="kanban-card-meta">' +
    '    <span class="kanban-meta-item">🎓 ' + escapeHtml(card.branch) + '</span>' +
    '    <span class="kanban-meta-item" style="color:' + cgpaColor + '">⭐ ' + card.cgpa + ' CGPA</span>' +
    '  </div>' +
    '</div>';
}

function initKanbanDragDrop(companyId) {
  var containers = document.querySelectorAll('.kanban-cards-container');
  var cards = document.querySelectorAll('.kanban-card');

  cards.forEach(function (card) {
    card.addEventListener('dragstart', function (e) {
      KANBAN_DRAGGED_CARD = card;
      card.classList.add('kanban-dragging');
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', card.dataset.appId);
    });

    card.addEventListener('dragend', function () {
      card.classList.remove('kanban-dragging');
      containers.forEach(function (c) { c.classList.remove('kanban-drop-target'); });
    });
  });

  containers.forEach(function (container) {
    container.addEventListener('dragover', function (e) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      container.classList.add('kanban-drop-target');
    });

    container.addEventListener('dragleave', function () {
      container.classList.remove('kanban-drop-target');
    });

    container.addEventListener('drop', function (e) {
      e.preventDefault();
      container.classList.remove('kanban-drop-target');
      if (!KANBAN_DRAGGED_CARD) return;

      var targetColumn = container.dataset.column;
      var appId = KANBAN_DRAGGED_CARD.dataset.appId;
      var studentName = KANBAN_DRAGGED_CARD.dataset.student;

      var currentColumnEl = KANBAN_DRAGGED_CARD.closest('.kanban-cards-container');
      var sourceColumn = currentColumnEl ? currentColumnEl.dataset.column : null;

      if (sourceColumn === targetColumn) return;

      var validTransition = isValidKanbanTransition(sourceColumn, targetColumn);
      if (!validTransition) {
        showToast('Cannot move backward in the pipeline.', 'error');
        return;
      }

      var cardClone = KANBAN_DRAGGED_CARD.cloneNode(true);
      KANBAN_DRAGGED_CARD.remove();
      container.appendChild(cardClone);

      updateColumnCounts();

      initKanbanDragDrop(companyId);

      var result = moveKanbanCard(appId, targetColumn, companyId);
      if (result.error) {
        container.removeChild(cardClone);
        if (currentColumnEl) currentColumnEl.appendChild(KANBAN_DRAGGED_CARD.cloneNode(true));
        updateColumnCounts();
        showToast('Failed to update: ' + result.error, 'error');
        return;
      }

          var statusLabels = {
            'applied': 'Applied',
            'test_shortlist': 'Aptitude Test',
            'interviewing': 'Technical Interview',
            'selected': 'Selected'
          };
      showToast(studentName + ' → ' + (statusLabels[targetColumn] || targetColumn), 'success');
    });
  });
}

function isValidKanbanTransition(from, to) {
  var order = { 'applied': 0, 'test_shortlist': 1, 'interviewing': 2, 'selected': 3 };
  var fromIdx = order[from] !== undefined ? order[from] : -1;
  var toIdx = order[to] !== undefined ? order[to] : -1;
  return toIdx > fromIdx;
}

function updateColumnCounts() {
  document.querySelectorAll('.kanban-column').forEach(function (col) {
    var cardsContainer = col.querySelector('.kanban-cards-container');
    var countEl = col.querySelector('.kanban-col-count');
    if (cardsContainer && countEl) {
      var count = cardsContainer.querySelectorAll('.kanban-card').length;
      countEl.textContent = count;
    }
  });
}
