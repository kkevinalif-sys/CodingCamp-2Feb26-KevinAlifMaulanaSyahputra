document.addEventListener('DOMContentLoaded', function() {
    // DOM Elements
    const todoForm = document.getElementById('todo-form');
    const taskInput = document.getElementById('task-input');
    const dateInput = document.getElementById('date-input');
    const todoList = document.getElementById('todo-list');
    const searchInput = document.getElementById('search-input');
    const filterButtons = document.querySelectorAll('.filter-btn');
    const clearCompletedBtn = document.getElementById('clear-completed-btn');
    const clearAllBtn = document.getElementById('clear-all-btn');
    const taskError = document.getElementById('task-error');
    const dateError = document.getElementById('date-error');
    const totalCount = document.getElementById('total-count');
    const pendingCount = document.getElementById('pending-count');
    
    // Modal Elements
    const modal = document.getElementById('confirmation-modal');
    const modalMessage = document.getElementById('modal-message');
    const modalCancel = document.getElementById('modal-cancel');
    const modalConfirm = document.getElementById('modal-confirm');
    
    // State variables
    let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
    let currentFilter = 'all';
    let taskToDelete = null;
    let deleteAllMode = false;
    
    // Set minimum date to today
    const today = new Date().toISOString().split('T')[0];
    dateInput.min = today;
    
    // Initialize the app
    initApp();
    
    // Event Listeners
    todoForm.addEventListener('submit', addTask);
    searchInput.addEventListener('input', filterTasks);
    clearCompletedBtn.addEventListener('click', clearCompletedTasks);
    clearAllBtn.addEventListener('click', showClearAllConfirmation);
    modalCancel.addEventListener('click', closeModal);
    modalConfirm.addEventListener('click', handleModalConfirm);
    
    // Filter buttons
    filterButtons.forEach(button => {
        button.addEventListener('click', function() {
            // Remove active class from all buttons
            filterButtons.forEach(btn => btn.classList.remove('active'));
            // Add active class to clicked button
            this.classList.add('active');
            currentFilter = this.getAttribute('data-filter');
            filterTasks();
        });
    });
    
    // Initialize the application
    function initApp() {
        renderTasks();
        updateTaskCount();
        
        // Load saved filter from localStorage if available
        const savedFilter = localStorage.getItem('currentFilter');
        if (savedFilter) {
            currentFilter = savedFilter;
            const filterBtn = document.querySelector(`.filter-btn[data-filter="${savedFilter}"]`);
            if (filterBtn) {
                filterButtons.forEach(btn => btn.classList.remove('active'));
                filterBtn.classList.add('active');
            }
        }
    }
    
    // Add a new task
    function addTask(e) {
        e.preventDefault();
        
        // Reset error messages
        taskError.textContent = '';
        dateError.textContent = '';
        
        // Get values
        const taskText = taskInput.value.trim();
        const taskDate = dateInput.value;
        
        // Validate inputs
        let isValid = true;
        
        if (!taskText) {
            taskError.textContent = 'Task description is required';
            isValid = false;
        } else if (taskText.length > 100) {
            taskError.textContent = 'Task description must be 100 characters or less';
            isValid = false;
        }
        
        if (!taskDate) {
            dateError.textContent = 'Due date is required';
            isValid = false;
        }
        
        if (!isValid) return;
        
        // Create task object
        const task = {
            id: Date.now(),
            text: taskText,
            date: taskDate,
            completed: false,
            createdAt: new Date().toISOString()
        };
        
        // Add task to array
        tasks.push(task);
        
        // Save to localStorage
        saveTasks();
        
        // Clear form
        taskInput.value = '';
        dateInput.value = '';
        
        // Update UI
        renderTasks();
        updateTaskCount();
        
        // Show success message (visual feedback)
        const addButton = document.getElementById('add-btn');
        const originalText = addButton.innerHTML;
        addButton.innerHTML = '<i class="fas fa-check"></i> Task Added!';
        addButton.style.backgroundColor = '#2ecc71';
        
        setTimeout(() => {
            addButton.innerHTML = originalText;
            addButton.style.backgroundColor = '';
        }, 1500);
    }
    
    // Render tasks based on current filter and search
    function renderTasks() {
        // Get filtered tasks
        let filteredTasks = filterTasksByCriteria();
        
        // Clear the list
        todoList.innerHTML = '';
        
        // If no tasks, show message
        if (filteredTasks.length === 0) {
            const noTasksMessage = document.createElement('li');
            noTasksMessage.className = 'no-tasks';
            noTasksMessage.innerHTML = `
                <i class="fas fa-clipboard-list"></i>
                <p>${getNoTasksMessage()}</p>
            `;
            todoList.appendChild(noTasksMessage);
            return;
        }
        
        // Render each task
        filteredTasks.forEach(task => {
            const taskElement = createTaskElement(task);
            todoList.appendChild(taskElement);
        });
    }
    
    // Filter tasks based on current filter and search term
    function filterTasksByCriteria() {
        const searchTerm = searchInput.value.toLowerCase();
        
        return tasks.filter(task => {
            // Apply search filter
            if (searchTerm && !task.text.toLowerCase().includes(searchTerm)) {
                return false;
            }
            
            // Apply current filter
            const taskDate = new Date(task.date);
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            
            switch (currentFilter) {
                case 'pending':
                    return !task.completed;
                case 'completed':
                    return task.completed;
                case 'today':
                    return taskDate.toDateString() === today.toDateString();
                case 'upcoming':
                    return taskDate > today && !task.completed;
                case 'all':
                default:
                    return true;
            }
        });
    }
    
    // Get appropriate message when no tasks are shown
    function getNoTasksMessage() {
        const searchTerm = searchInput.value;
        
        if (searchTerm) {
            return `No tasks found for "${searchTerm}". Try a different search.`;
        }
        
        switch (currentFilter) {
            case 'pending':
                return 'No pending tasks. Great job!';
            case 'completed':
                return 'No completed tasks yet. Complete some tasks!';
            case 'today':
                return 'No tasks due today.';
            case 'upcoming':
                return 'No upcoming tasks.';
            default:
                return tasks.length === 0 
                    ? 'No tasks yet. Add your first task above!' 
                    : 'All tasks are hidden by the current filter.';
        }
    }
    
    // Create task element
    function createTaskElement(task) {
        const li = document.createElement('li');
        
        // Check if task is overdue
        const taskDate = new Date(task.date);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const isOverdue = taskDate < today && !task.completed;
        
        // Set class based on status
        if (task.completed) {
            li.classList.add('completed');
        } else if (isOverdue) {
            li.classList.add('overdue');
        }
        
        // Format date for display
        const formattedDate = formatDate(task.date);
        
        li.innerHTML = `
            <div class="task-content">
                <p class="task-text ${task.completed ? 'completed' : ''}">${escapeHtml(task.text)}</p>
                <p class="task-date ${isOverdue ? 'overdue' : ''}">
                    <i class="fas fa-calendar-day"></i>
                    Due: ${formattedDate}
                    ${isOverdue ? ' (Overdue)' : ''}
                </p>
            </div>
            <div class="task-actions">
                <button class="task-btn complete-btn" data-id="${task.id}" title="${task.completed ? 'Mark as pending' : 'Mark as complete'}">
                    <i class="fas ${task.completed ? 'fa-undo' : 'fa-check'}"></i>
                </button>
                <button class="task-btn delete-btn" data-id="${task.id}" title="Delete task">
                    <i class="fas fa-trash-alt"></i>
                </button>
            </div>
        `;
        
        // Add event listeners to buttons
        li.querySelector('.complete-btn').addEventListener('click', toggleTaskStatus);
        li.querySelector('.delete-btn').addEventListener('click', () => showDeleteConfirmation(task));
        
        // Allow marking task as complete by clicking on it
        li.querySelector('.task-content').addEventListener('click', (e) => {
            if (e.target.classList.contains('task-text') || e.target.classList.contains('task-date')) {
                toggleTaskStatus({ target: li.querySelector('.complete-btn') });
            }
        });
        
        return li;
    }
    
    // Toggle task completion status
    function toggleTaskStatus(e) {
        const taskId = parseInt(e.target.closest('button').getAttribute('data-id'));
        const taskIndex = tasks.findIndex(task => task.id === taskId);
        
        if (taskIndex !== -1) {
            tasks[taskIndex].completed = !tasks[taskIndex].completed;
            saveTasks();
            renderTasks();
            updateTaskCount();
            
            // Visual feedback
            const button = e.target.closest('button');
            button.style.transform = 'scale(1.2)';
            setTimeout(() => {
                button.style.transform = '';
            }, 300);
        }
    }
    
    // Show confirmation modal for deleting a single task
    function showDeleteConfirmation(task) {
        taskToDelete = task.id;
        deleteAllMode = false;
        modalMessage.textContent = `Are you sure you want to delete the task: "${task.text}"?`;
        modal.style.display = 'flex';
    }
    
    // Show confirmation modal for clearing all tasks
    function showClearAllConfirmation() {
        if (tasks.length === 0) return;
        
        taskToDelete = null;
        deleteAllMode = true;
        modalMessage.textContent = `Are you sure you want to delete all ${tasks.length} tasks? This action cannot be undone.`;
        modal.style.display = 'flex';
    }
    
    // Handle modal confirmation
    function handleModalConfirm() {
        if (deleteAllMode) {
            // Delete all tasks
            tasks = [];
        } else {
            // Delete single task
            tasks = tasks.filter(task => task.id !== taskToDelete);
        }
        
        saveTasks();
        renderTasks();
        updateTaskCount();
        closeModal();
        
        // Visual feedback
        if (deleteAllMode) {
            const container = document.querySelector('.container');
            container.style.transform = 'scale(0.98)';
            setTimeout(() => {
                container.style.transform = '';
            }, 300);
        }
    }
    
    // Close modal
    function closeModal() {
        modal.style.display = 'none';
        taskToDelete = null;
        deleteAllMode = false;
    }
    
    // Clear completed tasks
    function clearCompletedTasks() {
        const completedCount = tasks.filter(task => task.completed).length;
        if (completedCount === 0) return;
        
        tasks = tasks.filter(task => !task.completed);
        saveTasks();
        renderTasks();
        updateTaskCount();
        
        // Visual feedback
        clearCompletedBtn.innerHTML = '<i class="fas fa-check"></i> Cleared!';
        clearCompletedBtn.style.backgroundColor = '#2ecc71';
        clearCompletedBtn.style.color = 'white';
        
        setTimeout(() => {
            clearCompletedBtn.innerHTML = '<i class="fas fa-trash-alt"></i> Clear Completed Tasks';
            clearCompletedBtn.style.backgroundColor = '';
            clearCompletedBtn.style.color = '';
        }, 1500);
    }
    
    // Filter tasks based on search input
    function filterTasks() {
        renderTasks();
        localStorage.setItem('currentFilter', currentFilter);
    }
    
    // Update task count display
    function updateTaskCount() {
        const total = tasks.length;
        const pending = tasks.filter(task => !task.completed).length;
        
        totalCount.textContent = total;
        pendingCount.textContent = pending;
    }
    
    // Save tasks to localStorage
    function saveTasks() {
        localStorage.setItem('tasks', JSON.stringify(tasks));
    }
    
    // Format date for display
    function formatDate(dateString) {
        const date = new Date(dateString);
        const options = { 
            weekday: 'short', 
            year: 'numeric', 
            month: 'short', 
            day: 'numeric' 
        };
        return date.toLocaleDateString('en-US', options);
    }
    
    // Escape HTML to prevent XSS
    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    
    // Close modal when clicking outside
    window.addEventListener('click', function(e) {
        if (e.target === modal) {
            closeModal();
        }
    });
});