/* ==========================================================================
   TaskFlow Application Engine (script.js)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  // --- DOM Element Selections ---
  const todoForm = document.getElementById('todo-form');
  const todoInput = document.getElementById('todo-input');
  const todoList = document.getElementById('todo-list');
  const themeToggleBtn = document.getElementById('theme-toggle');
  const themeIcon = document.getElementById('theme-icon');
  
  // Dashboard Elements
  const activeCountEl = document.getElementById('active-count');
  const progressFillEl = document.getElementById('progress-fill');
  const completionRateEl = document.getElementById('completion-rate');
  
  // Filtering & Action Elements
  const filterBtns = document.querySelectorAll('.filter-btn');
  const clearCompletedBtn = document.getElementById('clear-completed-btn');
  const emptyStateEl = document.getElementById('empty-state');

  // --- App State ---
  let todos = JSON.parse(localStorage.getItem('taskflow_todos')) || [];
  let currentFilter = 'all'; // 'all', 'active', 'completed'

  // --- Theme Controller ---
  const initTheme = () => {
    // Check local storage or fallback to system preference
    const savedTheme = localStorage.getItem('taskflow_theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    
    const activeTheme = savedTheme || (prefersDark ? 'dark' : 'light');
    setTheme(activeTheme);
  };

  const setTheme = (theme) => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('taskflow_theme', theme);
    
    // Update theme toggle icon
    if (theme === 'dark') {
      themeIcon.textContent = 'light_mode';
      themeToggleBtn.setAttribute('title', '라이트 모드로 전환');
    } else {
      themeIcon.textContent = 'dark_mode';
      themeToggleBtn.setAttribute('title', '다크 모드로 전환');
    }
  };

  // Toggle Theme Event Listener
  themeToggleBtn.addEventListener('click', () => {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
  });

  // --- Core Todo Operations ---
  
  // Save to LocalStorage
  const saveTodos = () => {
    localStorage.setItem('taskflow_todos', JSON.stringify(todos));
  };

  // Update Stats Dashboard Widget
  const updateStats = () => {
    const totalCount = todos.length;
    const completedCount = todos.filter(todo => todo.completed).length;
    const activeCount = totalCount - completedCount;
    
    // Active tasks count
    activeCountEl.textContent = activeCount;
    
    // Progress bar & Percentage calculation
    const percentage = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
    progressFillEl.style.width = `${percentage}%`;
    completionRateEl.textContent = `${percentage}%`;
  };

  // Create & Inject Task Item DOM Element
  const createTaskDOMElement = (todo) => {
    const li = document.createElement('li');
    li.className = `todo-item ${todo.completed ? 'checked' : ''}`;
    li.setAttribute('data-id', todo.id);

    // Left container (Checkbox + Text)
    const leftDiv = document.createElement('div');
    leftDiv.className = 'todo-left';

    // Custom Checkbox Label
    const label = document.createElement('label');
    label.className = 'checkbox-container';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = todo.completed;
    checkbox.addEventListener('change', () => toggleTodoComplete(todo.id));

    const customCheck = document.createElement('span');
    customCheck.className = 'custom-checkbox';

    label.appendChild(checkbox);
    label.appendChild(customCheck);

    // Todo Text
    const textSpan = document.createElement('span');
    textSpan.className = 'todo-text';
    textSpan.textContent = todo.text;
    textSpan.setAttribute('title', todo.text); // Tooltip for overflow text

    leftDiv.appendChild(label);
    leftDiv.appendChild(textSpan);

    // Delete Button
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'delete-btn';
    deleteBtn.setAttribute('aria-label', '할 일 삭제');
    deleteBtn.innerHTML = '<span class="material-icons-round">delete_outline</span>';
    deleteBtn.addEventListener('click', () => deleteTodoWithAnimation(todo.id, li));

    li.appendChild(leftDiv);
    li.appendChild(deleteBtn);

    return li;
  };

  // Render Dashboard & Todo List
  const render = () => {
    // Clear list
    todoList.innerHTML = '';

    // Filter todos
    const filteredTodos = todos.filter(todo => {
      if (currentFilter === 'active') return !todo.completed;
      if (currentFilter === 'completed') return todo.completed;
      return true; // 'all'
    });

    // Handle Empty State Display
    if (filteredTodos.length === 0) {
      emptyStateEl.classList.remove('hidden');
      updateEmptyStateMessage();
    } else {
      emptyStateEl.classList.add('hidden');
      
      // Inject Todo items
      filteredTodos.forEach(todo => {
        const todoElement = createTaskDOMElement(todo);
        todoList.appendChild(todoElement);
      });
    }

    updateStats();
  };

  // Update empty state text dynamically based on filters
  const updateEmptyStateMessage = () => {
    const titleEl = emptyStateEl.querySelector('h3');
    const descEl = emptyStateEl.querySelector('p');
    const iconEl = emptyStateEl.querySelector('.empty-icon');

    if (todos.length === 0) {
      iconEl.textContent = 'assignment_turned_in';
      titleEl.textContent = '오늘 계획을 시작해보세요!';
      descEl.textContent = '새로운 할 일을 추가하고 알차게 하루를 관리하세요.';
    } else if (currentFilter === 'active' && todos.filter(t => !t.completed).length === 0) {
      iconEl.textContent = 'sentiment_very_satisfied';
      titleEl.textContent = '모든 할 일을 마쳤습니다!';
      descEl.textContent = '정말 훌륭한 하루군요! 완료된 항목을 비우거나 새 할 일을 만들어보세요.';
    } else if (currentFilter === 'completed' && todos.filter(t => t.completed).length === 0) {
      iconEl.textContent = 'hourglass_empty';
      titleEl.textContent = '완료된 할 일이 없네요';
      descEl.textContent = '오늘 계획한 할 일을 해내고 리스트에 체크마크를 새겨보세요!';
    }
  };

  // Add Todo Item
  const addTodo = (text) => {
    const newTodo = {
      id: Date.now().toString(),
      text: text.trim(),
      completed: false
    };
    
    todos.unshift(newTodo); // Add new item to the top
    saveTodos();
    render();
  };

  // Toggle Todo Completed State
  const toggleTodoComplete = (id) => {
    todos = todos.map(todo => {
      if (todo.id === id) {
        return { ...todo, completed: !todo.completed };
      }
      return todo;
    });

    saveTodos();
    
    // Animate item checked state without redrawing all list instantly for clean visual feedback
    const itemEl = todoList.querySelector(`[data-id="${id}"]`);
    if (itemEl) {
      const isChecked = itemEl.classList.toggle('checked');
      const textEl = itemEl.querySelector('.todo-text');
      const checkbox = itemEl.querySelector('input[type="checkbox"]');
      
      checkbox.checked = isChecked;
      
      // Sync state and then schedule standard re-render in case of filter change
      setTimeout(() => {
        render();
      }, 350); // Delay re-render slightly to let bounce animation play out
    } else {
      render();
    }
  };

  // Delete Todo with premium slide-out & shrink animation
  const deleteTodoWithAnimation = (id, itemElement) => {
    itemElement.classList.add('deleting');
    
    // Wait for the transition to finish before removing from state and DOM
    itemElement.addEventListener('animationend', (e) => {
      // Ensure only the slideOut animation finishes trigger this
      if (e.animationName === 'slideOut') {
        todos = todos.filter(todo => todo.id !== id);
        saveTodos();
        render();
      }
    });

    // Fallback timer if animation fails/is disabled
    setTimeout(() => {
      if (todos.some(todo => todo.id === id)) {
        todos = todos.filter(todo => todo.id !== id);
        saveTodos();
        render();
      }
    }, 450);
  };

  // --- Event Listeners ---

  // Form Submit (Add Task)
  todoForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const taskText = todoInput.value;
    if (taskText.trim() === '') return;
    
    addTodo(taskText);
    todoInput.value = ''; // Reset input field
    todoInput.focus();
  });

  // Filter Buttons Select
  filterBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      filterBtns.forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
      
      currentFilter = e.target.getAttribute('data-filter');
      render();
    });
  });

  // Clear Completed Tasks
  clearCompletedBtn.addEventListener('click', () => {
    const completedTasks = todos.filter(t => t.completed);
    
    if (completedTasks.length === 0) return;

    // Premium visual deletion of all completed elements simultaneously before DOM wipe
    const completedElements = todoList.querySelectorAll('.todo-item.checked');
    let animationsCount = 0;

    if (completedElements.length > 0) {
      completedElements.forEach(el => {
        el.classList.add('deleting');
        el.addEventListener('animationend', (e) => {
          if (e.animationName === 'slideOut') {
            animationsCount++;
            if (animationsCount === completedElements.length) {
              todos = todos.filter(todo => !todo.completed);
              saveTodos();
              render();
            }
          }
        });
      });

      // Fallback
      setTimeout(() => {
        todos = todos.filter(todo => !todo.completed);
        saveTodos();
        render();
      }, 450);
    } else {
      todos = todos.filter(todo => !todo.completed);
      saveTodos();
      render();
    }
  });

  // --- App Initialization ---
  initTheme();
  render();
});
