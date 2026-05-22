// Updated script.js - uses only localStorage for task persistence (no backend API)

document.addEventListener('DOMContentLoaded', () => {
    // --- State & DOM Nodes ---
    let todos = [];
    let dragStartIndex = null;
    let currentView = 'dashboard';
    let currentCategoryFilter = 'all';
    let searchQuery = '';
    let currentSort = 'manual';

    // Authentication removed: use guest user
    const currentUser = "Guest";

    const form = document.getElementById('todo-form');
    const input = document.getElementById('todo-input');
    const list = document.getElementById('todo-list');
    const totalCountEl = document.getElementById('total-tasks');
    const completedCountEl = document.getElementById('completed-tasks');
    const themeToggleBtn = document.getElementById('theme-toggle');
    const themeIcon = document.getElementById('theme-icon');

    // Dashboard DOM Nodes
    const userAvatarEl = document.getElementById('user-avatar');
    const userProfileNameEl = document.getElementById('user-profile-name');
    const settingsUsernameEl = document.getElementById('settings-username');
    const workspaceTitleEl = document.getElementById('workspace-title');
    const taskSectionEl = document.getElementById('task-section');
    const settingsSectionEl = document.getElementById('settings-section');
    const clearWorkspaceBtn = document.getElementById('clear-workspace-btn');
    const hamburgerBtn = document.getElementById('hamburger-btn');
    const sidebarEl = document.getElementById('sidebar');
    const sidebarOverlayEl = document.getElementById('sidebar-overlay');

    // Category & Priority Select Inputs
    const categorySelect = document.getElementById('todo-category');
    const prioritySelect = document.getElementById('todo-priority');

    // Search, Filter & Sort DOM Nodes
    const searchInput = document.getElementById('search-input');
    const clearSearchBtn = document.getElementById('clear-search-btn');
    const filterStatusSelect = document.getElementById('filter-status');
    const filterCategorySelect = document.getElementById('filter-category');
    const sortSelect = document.getElementById('sort-select');

    // --- Initialization ---
    initTheme();
    initDashboardEvents();
    initSearchAndFilterEvents();
    loadTasks();
    updateViewVisibility();

    function initTheme() {
        const savedTheme = localStorage.getItem('theme') || 'light';
        document.documentElement.setAttribute('data-theme', savedTheme);
        updateThemeIcon(savedTheme);
        themeToggleBtn.addEventListener('click', () => {
            const currentTheme = document.documentElement.getAttribute('data-theme');
            const newTheme = currentTheme === 'light' ? 'dark' : 'light';
            document.documentElement.setAttribute('data-theme', newTheme);
            localStorage.setItem('theme', newTheme);
            updateThemeIcon(newTheme);
        });
    }

    function updateThemeIcon(theme) {
        if (theme === 'dark') {
            themeIcon.innerHTML = `<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"></path>`;
        } else {
            themeIcon.innerHTML = `<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"></path>`;
        }
    }

    function initDashboardEvents() {
        if (hamburgerBtn && sidebarEl && sidebarOverlayEl) {
            hamburgerBtn.addEventListener('click', () => {
                sidebarEl.classList.toggle('active');
                sidebarOverlayEl.classList.toggle('active');
            });
            sidebarOverlayEl.addEventListener('click', () => {
                sidebarEl.classList.remove('active');
                sidebarOverlayEl.classList.remove('active');
            });
        }
        if (clearWorkspaceBtn) {
            clearWorkspaceBtn.addEventListener('click', () => {
                if (!confirm('Are you sure you want to permanently clear all tasks in this workspace? This action cannot be undone.')) return;
                todos = [];
                saveLocally();
                updateUI();
            });
        }
    }
    function updateViewVisibility() {
        const appView = document.getElementById('app-view');
        if (appView) {
            appView.style.display = 'block';
        }
    }
    function initSearchAndFilterEvents() {
        if (searchInput) {
            searchInput.addEventListener('input', () => {
                searchQuery = searchInput.value.trim();
                if (clearSearchBtn) clearSearchBtn.style.display = searchQuery ? 'flex' : 'none';
                updateUI();
            });
            searchInput.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') {
                    searchInput.value = '';
                    searchQuery = '';
                    if (clearSearchBtn) clearSearchBtn.style.display = 'none';
                    searchInput.blur();
                    updateUI();
                }
            });
        }
        if (clearSearchBtn) {
            clearSearchBtn.addEventListener('click', () => {
                if (searchInput) {
                    searchInput.value = '';
                    searchInput.focus();
                }
                searchQuery = '';
                clearSearchBtn.style.display = 'none';
                updateUI();
            });
        }
        if (filterStatusSelect) {
            filterStatusSelect.addEventListener('change', () => {
                window.switchDashboardView(filterStatusSelect.value);
            });
        }
        if (filterCategorySelect) {
            filterCategorySelect.addEventListener('change', () => {
                window.switchCategoryFilter(filterCategorySelect.value);
            });
        }
        if (sortSelect) {
            sortSelect.addEventListener('change', () => {
                currentSort = sortSelect.value;
                updateUI();
            });
        }
    }

    function updateNavStylesAndTitle(view) {
        document.querySelectorAll('.nav-item').forEach(item => {
            if (item.id === `nav-${view}`) item.classList.add('active'); else item.classList.remove('active');
        });
        const titles = {
            dashboard: 'My Dashboard',
            completed: 'Completed Tasks',
            pending: 'Pending Tasks',
            analytics: 'Productivity Analytics',
            settings: 'Settings'
        };
        workspaceTitleEl.textContent = titles[view] || 'My Dashboard';
    }

    window.switchDashboardView = (view) => {
        currentView = view;
        updateNavStylesAndTitle(view);
        const analyticsSectionEl = document.getElementById('analytics-section');
        if (view === 'settings') {
            taskSectionEl.style.display = 'none';
            settingsSectionEl.style.display = 'grid';
            if (analyticsSectionEl) analyticsSectionEl.style.display = 'none';
        } else if (view === 'analytics') {
            taskSectionEl.style.display = 'none';
            settingsSectionEl.style.display = 'none';
            if (analyticsSectionEl) {
                analyticsSectionEl.style.display = 'flex';
                updateAnalytics();
            }
        } else {
            taskSectionEl.style.display = 'block';
            settingsSectionEl.style.display = 'none';
            if (analyticsSectionEl) analyticsSectionEl.style.display = 'none';
            updateUI();
        }
        if (sidebarEl) sidebarEl.classList.remove('active');
        if (sidebarOverlayEl) sidebarOverlayEl.classList.remove('active');
    };

    window.switchCategoryFilter = (cat) => {
        currentCategoryFilter = cat;
        const catItems = document.querySelectorAll('.category-filters .nav-item');
        catItems.forEach(item => {
            if (item.id === `cat-${cat}`) item.classList.add('active'); else item.classList.remove('active');
        });
        if (currentView === 'settings') {
            window.switchDashboardView('dashboard');
        } else {
            updateUI();
        }
        if (sidebarEl) sidebarEl.classList.remove('active');
        if (sidebarOverlayEl) sidebarOverlayEl.classList.remove('active');
    };

    // --- Local Storage Persistence ---
    function loadTasks() {
        const cacheKey = `todo_cache_${currentUser}`;
        const cache = localStorage.getItem(cacheKey);
        if (cache) {
            todos = JSON.parse(cache);
        }
        updateUI();
    }

    function saveLocally() {
        const cacheKey = `todo_cache_${currentUser}`;
        localStorage.setItem(cacheKey, JSON.stringify(todos));
    }

    // --- Core Operations ---
    async function addTodo(text, category = 'Personal', priority = 'Medium') {
        const tempId = Date.now().toString();
        const newTask = {
            id: tempId,
            text,
            completed: false,
            category,
            priority,
            timestamp: new Date().toISOString()
        };
        todos.push(newTask);
        // Auto-switch view to dashboard if on completed view
        if (currentView === 'completed') {
            currentView = 'dashboard';
            updateNavStylesAndTitle('dashboard');
        }
        saveLocally();
        updateUI();
    }

    window.toggleTodo = (id) => {
        const todo = todos.find(t => t.id === id);
        if (!todo) return;
        todo.completed = !todo.completed;
        if (todo.completed) {
            todo.completedAt = new Date().toISOString();
        } else {
            delete todo.completedAt;
        }
        saveLocally();
        updateUI();
    };

    window.deleteTodo = (id) => {
        const li = [...list.children].find(el => el.dataset.id === id);
        if (li) {
            li.classList.add('deleting');
            setTimeout(() => li.remove(), 300);
        }
        todos = todos.filter(t => t.id !== id);
        saveLocally();
        updateUI();
    };

    // --- Inline Edit Functionality ---
    window.enableEdit = (id) => {
        const li = [...list.children].find(el => el.dataset.id === id);
        const todo = todos.find(t => t.id === id);
        if (!li || !todo) return;
        li.draggable = false;
        const textContainer = li.querySelector('.text-container');
        textContainer.innerHTML = `
            <form onsubmit="saveEdit(event, '${id}')" style="width: 100%;">
                <input type="text" id="edit-input-${id}" class="edit-input" value="${escapeHtml(todo.text)}" />
            </form>
        `;
        const editInput = document.getElementById(`edit-input-${id}`);
        editInput.focus();
        editInput.addEventListener('blur', () => saveEdit(null, id));
    };

    window.saveEdit = (e, id) => {
        if (e) e.preventDefault();
        const editInput = document.getElementById(`edit-input-${id}`);
        if (!editInput) return;
        const newText = editInput.value.trim();
        const todo = todos.find(t => t.id === id);
        if (newText && newText !== todo.text) {
            todo.text = newText;
            saveLocally();
            updateUI();
        } else {
            updateUI();
        }
    };

    // --- Drag and drop reordering (dashboard only) ---
    function handleDragStart() { dragStartIndex = todos.findIndex(t => t.id === this.dataset.id); this.classList.add('dragging'); }
    function handleDragOver(e) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; }
    function handleDragEnter() { this.classList.add('drag-over'); }
    function handleDragLeave() { this.classList.remove('drag-over'); }
    function handleDrop() {
        const dragEndIndex = todos.findIndex(t => t.id === this.dataset.id);
        if (dragStartIndex !== null && dragStartIndex !== dragEndIndex) {
            const draggedItem = todos[dragStartIndex];
            todos.splice(dragStartIndex, 1);
            todos.splice(dragEndIndex, 0, draggedItem);
            saveLocally();
            updateUI();
        }
    }
    function handleDragEnd() { this.classList.remove('dragging'); document.querySelectorAll('.todo-item').forEach(item => item.classList.remove('drag-over')); }

    // --- UI & Formatters ---
    function updateStats() {
        totalCountEl.textContent = todos.length;
        completedCountEl.textContent = todos.filter(t => t.completed).length;
    }

    function updateUI() {
        updateStats();
        if (currentView === 'analytics') { updateAnalytics(); return; }
        // Sync toolbar selects
        if (filterStatusSelect) filterStatusSelect.value = (currentView === 'completed' || currentView === 'pending') ? currentView : 'dashboard';
        if (filterCategorySelect) filterCategorySelect.value = currentCategoryFilter;
        if (sortSelect) sortSelect.value = currentSort;
        // Render list
        list.innerHTML = '';
        let filteredTodos = [...todos];
        if (currentCategoryFilter !== 'all') filteredTodos = filteredTodos.filter(t => t.category === currentCategoryFilter);
        if (currentView === 'completed') filteredTodos = filteredTodos.filter(t => t.completed);
        else if (currentView === 'pending') filteredTodos = filteredTodos.filter(t => !t.completed);
        if (searchQuery) {
            const q = searchQuery.toLowerCase();
            filteredTodos = filteredTodos.filter(t => t.text && t.text.toLowerCase().includes(q));
        }
        if (currentSort === 'newest') filteredTodos.sort((a, b) => new Date(b.timestamp || b.id) - new Date(a.timestamp || a.id));
        else if (currentSort === 'oldest') filteredTodos.sort((a, b) => new Date(a.timestamp || a.id) - new Date(b.timestamp || b.id));
        if (filteredTodos.length === 0) {
            renderEmptyState();
            return;
        }
        filteredTodos.forEach(todo => {
            const li = document.createElement('li');
            const prioClass = (todo.priority || 'Medium').toLowerCase();
            li.className = `todo-item ${prioClass} ${todo.completed ? 'completed' : ''}`;
            li.dataset.id = todo.id;
            const isDashboard = currentView === 'dashboard' && currentCategoryFilter === 'all' && currentSort === 'manual';
            li.draggable = isDashboard;
            if (isDashboard) {
                li.addEventListener('dragstart', handleDragStart);
                li.addEventListener('dragover', handleDragOver);
                li.addEventListener('dragenter', handleDragEnter);
                li.addEventListener('dragleave', handleDragLeave);
                li.addEventListener('drop', handleDrop);
                li.addEventListener('dragend', handleDragEnd);
            } else if (currentSort !== 'manual') {
                li.classList.add('drag-disabled');
            }
            const catClass = (todo.category || 'Personal').toLowerCase();
            const catBadge = todo.category ? `<span class="category-tag ${catClass}">${todo.category}</span>` : '';
            const prioBadge = todo.priority ? `<span class="priority-tag ${prioClass}">${todo.priority}</span>` : '';
            li.innerHTML = `
                <div class="todo-content" style="align-items: center;">
                    <div class="checkbox" onclick="toggleTodo('${todo.id}')"></div>
                    <div class="text-container" style="flex-grow: 1; min-width: 0;" ondblclick="enableEdit('${todo.id}')">
                        <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                            <span class="task-text">${escapeHtml(todo.text)}</span>
                            ${catBadge}
                            ${prioBadge}
                        </div>
                        <span class="task-time">Created ${formatDate(todo.timestamp)}</span>
                    </div>
                </div>
                <div style="display: flex; gap: 8px;">
                    <button class="delete-btn" onclick="enableEdit('${todo.id}')" aria-label="Edit task">
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"/>
                        </svg>
                    </button>
                    <button class="delete-btn" onclick="deleteTodo('${todo.id}')" aria-label="Delete task">
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                        </svg>
                    </button>
                </div>
            `;
            list.appendChild(li);
        });
    }

    function renderEmptyState() {
        if (todos.length === 0) {
            list.innerHTML = `
                <div class="empty-state-container">
                    <svg class="empty-illustration" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <defs>
                            <linearGradient id="empty-grad" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#6366f1" /><stop offset="100%" stop-color="#a855f7" /></linearGradient>
                            <linearGradient id="empty-glow" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="rgba(99, 102, 241, 0.2)" /><stop offset="100%" stop-color="rgba(168, 85, 247, 0)" /></linearGradient>
                        </defs>
                        <circle cx="60" cy="60" r="50" fill="url(#empty-glow)" />
                        <rect x="30" y="25" width="60" height="70" rx="12" fill="var(--bg-hover)" stroke="url(#empty-grad)" stroke-width="2.5" />
                        <line x1="42" y1="40" x2="62" y2="40" stroke="url(#empty-grad)" stroke-width="3" stroke-linecap="round" />
                        <line x1="42" y1="48" x2="78" y2="48" stroke="var(--text-placeholder)" stroke-width="2" stroke-linecap="round" />
                        <circle cx="46" cy="64" r="5" stroke="url(#empty-grad)" stroke-width="2" fill="none" />
                        <line x1="58" y1="64" x2="78" y2="64" stroke="var(--text-secondary)" stroke-width="2.5" stroke-linecap="round" />
                        <circle cx="46" cy="78" r="5" stroke="url(#empty-grad)" stroke-width="2" fill="none" />
                        <line x1="58" y1="78" x2="72" y2="78" stroke="var(--text-secondary)" stroke-width="2.5" stroke-linecap="round" />
                        <circle cx="85" cy="85" r="16" fill="url(#empty-grad)" />
                        <path d="M79 85L83 89L91 81" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
                    </svg>
                    <h3 class="empty-title">Your workspace is clear</h3>
                    <p class="empty-subtitle">Time to plan out your next big milestone. Create a task above to build your daily momentum!</p>
                    <button type="button" class="empty-cta-btn" id="empty-cta-btn">
                        Create Your First Task
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 4v16m8-8H4"/></svg>
                    </button>
                </div>
            `;
            const emptyCtaBtn = document.getElementById('empty-cta-btn');
            if (emptyCtaBtn) {
                emptyCtaBtn.addEventListener('click', () => {
                    const todoInput = document.getElementById('todo-input');
                    if (todoInput) {
                        todoInput.focus();
                        todoInput.classList.add('pulse-glow-focus');
                        todoInput.addEventListener('blur', () => todoInput.classList.remove('pulse-glow-focus'), { once: true });
                    }
                });
            }
        } else {
            list.innerHTML = `
                <div class="empty-state-container">
                    <svg class="empty-illustration" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <defs>
                            <linearGradient id="search-grad" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#8b5cf6" /><stop offset="100%" stop-color="#ef4444" /></linearGradient>
                            <linearGradient id="search-glow" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="rgba(139, 92, 246, 0.15)" /><stop offset="100%" stop-color="rgba(239, 68, 68, 0)" /></linearGradient>
                        </defs>
                        <circle cx="60" cy="60" r="50" fill="url(#search-glow)" />
                        <circle cx="60" cy="55" r="32" stroke="var(--border-main)" stroke-width="1.5" stroke-dasharray="4 4" />
                        <circle cx="56" cy="51" r="18" stroke="url(#search-grad)" stroke-width="3" fill="var(--bg-input)" />
                        <line x1="69" y1="64" x2="85" y2="80" stroke="url(#search-grad)" stroke-width="4.5" stroke-linecap="round" />
                        <circle cx="85" cy="35" r="2.5" fill="#f59e0b" />
                        <circle cx="32" cy="70" r="2.5" fill="#a855f7" />
                        <line x1="56" y1="46" x2="56" y2="52" stroke="var(--text-placeholder)" stroke-width="2" stroke-linecap="round" />
                        <line x1="53" y1="56" x2="59" y2="56" stroke="var(--text-placeholder)" stroke-width="2" stroke-linecap="round" />
                    </svg>
                    <h3 class="empty-title">No matching tasks found</h3>
                    <p class="empty-subtitle">We couldn't find any tasks matching your active query or filters. Try adjusting them or resetting filters below!</p>
                    <button type="button" class="empty-cta-btn empty-clear-filters-btn" id="empty-clear-filters-btn">
                        Clear All Filters
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.21 8H18"/></svg>
                    </button>
                </div>
            `;
            const emptyClearFiltersBtn = document.getElementById('empty-clear-filters-btn');
            if (emptyClearFiltersBtn) {
                emptyClearFiltersBtn.addEventListener('click', () => {
                    searchQuery = '';
                    currentCategoryFilter = 'all';
                    currentSort = 'manual';
                    currentView = 'dashboard';
                    if (searchInput) { searchInput.value = ''; if (clearSearchBtn) clearSearchBtn.style.display = 'none'; }
                    updateNavStylesAndTitle('dashboard');
                    document.querySelectorAll('.category-filters .nav-item').forEach(item => {
                        if (item.id === 'cat-all') item.classList.add('active'); else item.classList.remove('active');
                    });
                    updateUI();
                });
            }
        }
    }

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = input.value.trim();
        const category = categorySelect ? categorySelect.value : 'Personal';
        const priority = prioritySelect ? prioritySelect.value : 'Medium';
        if (text) {
            addTodo(text, category, priority);
            input.value = '';
        }
    });

    function formatDate(isoString) {
        if (!isoString) return '';
        const d = new Date(isoString);
        return d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
    }

    function escapeHtml(unsafe) {
        return unsafe.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    }

    // --- Productivity Analytics ---
    function updateAnalytics() {
        const total = todos.length;
        const completed = todos.filter(t => t.completed).length;
        const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
        const percentageEl = document.getElementById('analytics-percentage');
        const progressCircle = document.getElementById('progress-circle');
        const progressLabel = document.getElementById('analytics-progress-label');
        const motivationalText = document.getElementById('analytics-motivational-text');
        if (percentageEl) percentageEl.textContent = `${percent}%`;
        if (progressCircle) {
            const circumference = 314.16;
            const offset = circumference - (percent / 100) * circumference;
            progressCircle.style.strokeDashoffset = offset;
        }
        if (progressLabel && motivationalText) {
            if (total === 0) {
                progressLabel.textContent = "No tasks added yet.";
                motivationalText.textContent = "Create tasks to start tracking your completion metrics!";
            } else if (percent === 100) {
                progressLabel.textContent = "All tasks completed!";
                motivationalText.textContent = "Incredible job! You've achieved complete focus today.";
            } else if (percent >= 75) {
                progressLabel.textContent = "Almost there!";
                motivationalText.textContent = "You are dominating your workflow today. Keep going!";
            } else if (percent >= 40) {
                progressLabel.textContent = "Making solid progress.";
                motivationalText.textContent = "Over halfway through. Steady progress wins the day.";
            } else {
                progressLabel.textContent = "Getting started.";
                motivationalText.textContent = "Take it one task at a time. Every small win builds momentum!";
            }
        }
        const streakCountEl = document.getElementById('analytics-streak-count');
        const streakTextEl = document.getElementById('analytics-streak-text');
        const streak = calculateStreak();
        if (streakCountEl) streakCountEl.textContent = streak;
        if (streakTextEl) {
            if (streak === 0) streakTextEl.textContent = "Complete tasks daily to start a streak!";
            else if (streak === 1) streakTextEl.textContent = "First day active! Complete tasks tomorrow to extend it!";
            else if (streak < 5) streakTextEl.textContent = "Nice work! You are building a consistent rhythm.";
            else streakTextEl.textContent = "Amazing! You are in absolute high-productivity mode!";
        }
        const completedTodayEl = document.getElementById('analytics-completed-today');
        const createdTodayEl = document.getElementById('analytics-created-today');
        const topCategoryEl = document.getElementById('analytics-top-category');
        const completionRateEl = document.getElementById('analytics-completion-rate');
        const todayStr = new Date().toDateString();
        const completedToday = todos.filter(t => t.completed && t.completedAt && new Date(t.completedAt).toDateString() === todayStr).length;
        const createdToday = todos.filter(t => t.timestamp && new Date(t.timestamp).toDateString() === todayStr).length;
        if (completedTodayEl) completedTodayEl.textContent = completedToday;
        if (createdTodayEl) createdTodayEl.textContent = createdToday;
        if (completionRateEl) completionRateEl.textContent = `${percent}%`;
        if (topCategoryEl) {
            const completedTasks = todos.filter(t => t.completed);
            if (completedTasks.length === 0) topCategoryEl.textContent = '-';
            else {
                const catCounts = {};
                completedTasks.forEach(t => {
                    const cat = t.category || 'Personal';
                    catCounts[cat] = (catCounts[cat] || 0) + 1;
                });
                let topCat = '-';
                let maxCount = 0;
                for (const cat in catCounts) {
                    if (catCounts[cat] > maxCount) { maxCount = catCounts[cat]; topCat = cat; }
                }
                topCategoryEl.textContent = topCat;
            }
        }
        const barCompleted = document.getElementById('bar-completed');
        const barPending = document.getElementById('bar-pending');
        if (barCompleted) barCompleted.style.height = `${(completed / total) * 100 || 0}%`;
        if (barPending) barPending.style.height = `${((total - completed) / total) * 100 || 0}%`;
    }

    function calculateStreak() {
        // Simple streak: count consecutive days with at least one completed task ending today
        const dates = new Set();
        todos.forEach(t => {
            if (t.completed && t.completedAt) dates.add(new Date(t.completedAt).toDateString());
        });
        let streak = 0;
        let day = new Date();
        while (dates.has(day.toDateString())) {
            streak++;
            day.setDate(day.getDate() - 1);
        }
        return streak;
    }
});
