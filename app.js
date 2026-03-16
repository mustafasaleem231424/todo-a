/* ===========================
   Todo App — Core Logic
   =========================== */
(() => {
  'use strict';

  // --- State ---
  let todos = JSON.parse(localStorage.getItem('todos') || '[]');
  let filter = 'all'; // 'all' | 'active' | 'completed'
  let dragSrcIndex = null;

  // --- DOM refs ---
  const form       = document.getElementById('todo-form');
  const input      = document.getElementById('todo-input');
  const list       = document.getElementById('todo-list');
  const itemsLeft  = document.getElementById('items-left');
  const clearBtn   = document.getElementById('clear-completed');
  const filtersEl  = document.getElementById('filters');

  // --- Helpers ---
  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function save() {
    localStorage.setItem('todos', JSON.stringify(todos));
  }

  function getFiltered() {
    if (filter === 'active')    return todos.filter(t => !t.completed);
    if (filter === 'completed') return todos.filter(t => t.completed);
    return todos;
  }

  // --- Render ---
  function render(newItemId) {
    const visible = getFiltered();
    list.innerHTML = '';

    visible.forEach((todo, i) => {
      const li = document.createElement('li');
      li.className = 'todo-item' + (todo.completed ? ' completed' : '');
      li.draggable = true;
      li.dataset.id = todo.id;
      li.dataset.index = i;

      if (todo.id === newItemId) {
        li.classList.add('adding');
        li.addEventListener('animationend', () => li.classList.remove('adding'), { once: true });
      }

      // Checkbox
      const check = document.createElement('button');
      check.className = 'todo-check';
      check.setAttribute('aria-label', todo.completed ? 'Mark incomplete' : 'Mark complete');
      check.addEventListener('click', () => toggleTodo(todo.id));

      // Text
      const span = document.createElement('span');
      span.className = 'todo-text';
      span.textContent = todo.text;

      // Delete
      const del = document.createElement('button');
      del.className = 'todo-delete';
      del.setAttribute('aria-label', 'Delete task');
      del.innerHTML = `<svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <path d="M4 4L12 12M12 4L4 12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
      </svg>`;
      del.addEventListener('click', () => removeTodo(todo.id, li));

      // Drag events
      li.addEventListener('dragstart', onDragStart);
      li.addEventListener('dragover', onDragOver);
      li.addEventListener('dragenter', onDragEnter);
      li.addEventListener('dragleave', onDragLeave);
      li.addEventListener('drop', onDrop);
      li.addEventListener('dragend', onDragEnd);

      li.appendChild(check);
      li.appendChild(span);
      li.appendChild(del);
      list.appendChild(li);
    });

    updateFooter();
  }

  function updateFooter() {
    const active = todos.filter(t => !t.completed).length;
    itemsLeft.textContent = `${active} item${active !== 1 ? 's' : ''} left`;
    clearBtn.style.display = todos.some(t => t.completed) ? '' : 'none';
  }

  // --- Actions ---
  function addTodo(text) {
    const trimmed = text.trim();
    if (!trimmed) return;
    const todo = { id: uid(), text: trimmed, completed: false };
    todos.unshift(todo);
    save();
    render(todo.id);
  }

  function toggleTodo(id) {
    const todo = todos.find(t => t.id === id);
    if (todo) {
      todo.completed = !todo.completed;
      save();
      render();
    }
  }

  function removeTodo(id, liElement) {
    liElement.classList.add('removing');
    liElement.addEventListener('animationend', () => {
      todos = todos.filter(t => t.id !== id);
      save();
      render();
    }, { once: true });
  }

  function clearCompleted() {
    const completedEls = list.querySelectorAll('.todo-item.completed');
    if (completedEls.length === 0) return;

    let pending = completedEls.length;
    completedEls.forEach(el => {
      el.classList.add('removing');
      el.addEventListener('animationend', () => {
        pending--;
        if (pending === 0) {
          todos = todos.filter(t => !t.completed);
          save();
          render();
        }
      }, { once: true });
    });
  }

  // --- Drag & Drop ---
  function getRealIndex(filteredIndex) {
    const visible = getFiltered();
    const todo = visible[filteredIndex];
    return todos.indexOf(todo);
  }

  function onDragStart(e) {
    dragSrcIndex = getRealIndex(parseInt(e.currentTarget.dataset.index));
    e.currentTarget.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
  }

  function onDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  }

  function onDragEnter(e) {
    e.currentTarget.classList.add('drag-over');
  }

  function onDragLeave(e) {
    e.currentTarget.classList.remove('drag-over');
  }

  function onDrop(e) {
    e.preventDefault();
    e.currentTarget.classList.remove('drag-over');
    const targetIndex = getRealIndex(parseInt(e.currentTarget.dataset.index));
    if (dragSrcIndex !== null && dragSrcIndex !== targetIndex) {
      const [moved] = todos.splice(dragSrcIndex, 1);
      todos.splice(targetIndex, 0, moved);
      save();
      render();
    }
  }

  function onDragEnd(e) {
    e.currentTarget.classList.remove('dragging');
    dragSrcIndex = null;
  }

  // --- Events ---
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    addTodo(input.value);
    input.value = '';
    input.focus();
  });

  clearBtn.addEventListener('click', clearCompleted);

  filtersEl.addEventListener('click', (e) => {
    if (!e.target.classList.contains('filter-btn')) return;
    filter = e.target.dataset.filter;
    filtersEl.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    e.target.classList.add('active');
    render();
  });

  // --- Init ---
  render();
})();
