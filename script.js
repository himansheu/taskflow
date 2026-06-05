(() => {
  const STORAGE_KEY = 'taskflow.tasks.v1';
  const THEME_KEY = 'taskflow.theme';

  const $ = (id) => document.getElementById(id);
  const taskInput = $('taskInput');
  const categorySelect = $('categorySelect');
  const prioritySelect = $('prioritySelect');
  const dueInput = $('dueInput');
  const addBtn = $('addBtn');
  const taskList = $('taskList');
  const emptyState = $('emptyState');
  const searchInput = $('searchInput');
  const themeToggle = $('themeToggle');
  const toasts = $('toasts');
  const editDialog = $('editDialog');
  const editForm = $('editForm');
  const editTitle = $('editTitle');
  const editCategory = $('editCategory');
  const editPriority = $('editPriority');
  const editDue = $('editDue');

  let tasks = load();
  let filter = 'all';
  let query = '';
  let editingId = null;

  // Theme
  const savedTheme = localStorage.getItem(THEME_KEY) || 'light';
  document.documentElement.dataset.theme = savedTheme;
  themeToggle.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem(THEME_KEY, next);
    toast(`Switched to ${next} mode`, 'info');
  });

  function load() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
    catch { return []; }
  }
  function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks)); }

  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  function addTask() {
    const title = taskInput.value.trim();
    if (!title) {
      taskInput.focus();
      toast('Please enter a task title', 'danger');
      return;
    }
    tasks.unshift({
      id: uid(),
      title,
      category: categorySelect.value,
      priority: prioritySelect.value,
      due: dueInput.value || null,
      done: false,
      createdAt: Date.now(),
    });
    save(); render();
    taskInput.value = ''; dueInput.value = '';
    toast('Task added', 'success');
  }

  addBtn.addEventListener('click', addTask);
  taskInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') addTask(); });

  searchInput.addEventListener('input', (e) => {
    query = e.target.value.toLowerCase().trim();
    render();
  });

  document.querySelectorAll('.filter').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      filter = btn.dataset.filter;
      render();
    });
  });

  function toggleDone(id) {
    const t = tasks.find(t => t.id === id);
    if (!t) return;
    t.done = !t.done;
    save(); render();
    toast(t.done ? 'Task completed' : 'Task reopened', 'success');
  }

  function deleteTask(id) {
    const el = taskList.querySelector(`[data-id="${id}"]`);
    if (el) {
      el.classList.add('removing');
      setTimeout(() => {
        tasks = tasks.filter(t => t.id !== id);
        save(); render();
        toast('Task deleted', 'danger');
      }, 280);
    }
  }

  function openEdit(id) {
    const t = tasks.find(t => t.id === id);
    if (!t) return;
    editingId = id;
    editTitle.value = t.title;
    editCategory.value = t.category;
    editPriority.value = t.priority;
    editDue.value = t.due || '';
    editDialog.showModal();
  }

  editForm.addEventListener('submit', (e) => {
    const action = e.submitter && e.submitter.value;
    if (action === 'save' && editingId) {
      const t = tasks.find(t => t.id === editingId);
      if (t) {
        const title = editTitle.value.trim();
        if (!title) { e.preventDefault(); return; }
        t.title = title;
        t.category = editCategory.value;
        t.priority = editPriority.value;
        t.due = editDue.value || null;
        save(); render();
        toast('Task updated', 'info');
      }
    }
    editingId = null;
  });

  function isOverdue(t) {
    if (!t.due || t.done) return false;
    const today = new Date(); today.setHours(0,0,0,0);
    return new Date(t.due) < today;
  }
  function formatDue(d) {
    if (!d) return '';
    const date = new Date(d);
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }

  function filtered() {
    return tasks.filter(t => {
      if (filter === 'active' && t.done) return false;
      if (filter === 'completed' && !t.done) return false;
      if (query && !t.title.toLowerCase().includes(query)) return false;
      return true;
    });
  }

  function render() {
    const list = filtered();
    taskList.innerHTML = '';
    emptyState.hidden = tasks.length !== 0;
    if (tasks.length && list.length === 0) {
      const msg = document.createElement('div');
      msg.className = 'empty glass';
      msg.innerHTML = `<h3>No matching tasks</h3><p>Try a different filter or search term.</p>`;
      taskList.appendChild(msg);
    }
    for (const t of list) taskList.appendChild(renderTask(t));
    renderStats();
  }

  function renderTask(t) {
    const el = document.createElement('div');
    el.className = 'task' + (t.done ? ' done' : '');
    el.dataset.id = t.id;
    el.draggable = true;

    const overdue = isOverdue(t);
    el.innerHTML = `
      <div class="checkbox" role="checkbox" tabindex="0" aria-checked="${t.done}" aria-label="Mark complete">
        <svg viewBox="0 0 24 24" fill="none"><path d="M4 12l5 5L20 6" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </div>
      <div class="task-body">
        <span class="task-title">${escape(t.title)}</span>
        <div class="task-meta">
          <span class="badge cat-${t.category}">${t.category}</span>
          <span class="badge pri pri-${t.priority}">${cap(t.priority)}</span>
          ${t.due ? `<span class="badge due ${overdue ? 'overdue' : ''}">${overdue ? 'Overdue · ' : ''}${formatDue(t.due)}</span>` : ''}
        </div>
      </div>
      <div class="task-actions">
        <button class="edit" aria-label="Edit task" title="Edit">
          <svg viewBox="0 0 24 24" fill="none"><path d="M4 20h4l10-10-4-4L4 16v4z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>
        </button>
        <button class="del" aria-label="Delete task" title="Delete">
          <svg viewBox="0 0 24 24" fill="none"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </button>
      </div>
    `;
    const cb = el.querySelector('.checkbox');
    cb.addEventListener('click', () => toggleDone(t.id));
    cb.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toggleDone(t.id); }});
    el.querySelector('.edit').addEventListener('click', () => openEdit(t.id));
    el.querySelector('.del').addEventListener('click', () => deleteTask(t.id));

    el.addEventListener('dragstart', (e) => { el.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', t.id); });
    el.addEventListener('dragend', () => el.classList.remove('dragging'));
    el.addEventListener('dragover', (e) => { e.preventDefault(); });
    el.addEventListener('drop', (e) => {
      e.preventDefault();
      const draggedId = e.dataTransfer.getData('text/plain');
      if (!draggedId || draggedId === t.id) return;
      const from = tasks.findIndex(x => x.id === draggedId);
      const to = tasks.findIndex(x => x.id === t.id);
      if (from < 0 || to < 0) return;
      const [moved] = tasks.splice(from, 1);
      tasks.splice(to, 0, moved);
      save(); render();
    });

    return el;
  }

  function renderStats() {
    const total = tasks.length;
    const done = tasks.filter(t => t.done).length;
    const left = total - done;
    const pct = total ? Math.round((done / total) * 100) : 0;
    $('statTotal').textContent = total;
    $('statDone').textContent = done;
    $('statLeft').textContent = left;
    $('statPct').textContent = pct + '%';
    $('progressText').textContent = pct + '%';
    $('progressFill').style.width = pct + '%';
  }

  function toast(msg, type = 'info') {
    const t = document.createElement('div');
    t.className = 'toast ' + type;
    t.textContent = msg;
    toasts.appendChild(t);
    setTimeout(() => t.remove(), 2900);
  }

  function escape(s) { return s.replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c])); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  render();
})();
