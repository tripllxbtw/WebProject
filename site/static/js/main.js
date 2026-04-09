// static/js/main.js

document.addEventListener('DOMContentLoaded', () => {

    // --- Auth Logic ---
    const authForm = document.getElementById('auth-form');
    if (authForm) {
        let isLoginMode = true;
        const toggleBtn = document.getElementById('toggle-auth-mode');
        const title = document.getElementById('auth-title');
        const submitBtn = document.getElementById('submit-btn');
        const errorMsg = document.getElementById('auth-error');

        toggleBtn.addEventListener('click', () => {
            isLoginMode = !isLoginMode;
            title.textContent = isLoginMode ? 'С возвращением' : 'Создать аккаунт';
            submitBtn.textContent = isLoginMode ? 'Войти' : 'Зарегистрироваться';
            toggleBtn.textContent = isLoginMode ? 'Создать' : 'Войти';
            errorMsg.textContent = '';
        });

        authForm.addEventListener('submit', async(e) => {
            e.preventDefault();
            const username = document.getElementById('username').value;
            const password = document.getElementById('password').value;

            submitBtn.disabled = true;
            submitBtn.innerHTML = 'Загрузка...';

            try {
                const res = await fetch('/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        action: isLoginMode ? 'login' : 'register',
                        username,
                        password
                    })
                });

                const data = await res.json();
                if (data.success) {
                    window.location.href = data.redirect;
                } else {
                    errorMsg.textContent = data.error;
                }
            } catch (err) {
                errorMsg.textContent = 'Ошибка соединения сервера.';
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = isLoginMode ? 'Войти' : 'Зарегистрироваться';
            }
        });
    }

    // --- Dashboard Tasks Logic ---
    const taskList = document.getElementById('task-list');
    const addTaskForm = document.getElementById('add-task-form');
    const taskLoader = document.getElementById('task-loader');

    if (taskList) {
        loadTasks();

        addTaskForm.addEventListener('submit', async(e) => {
            e.preventDefault();
            const input = document.getElementById('new-task-input');
            const title = input.value.trim();
            if (!title) return;

            input.value = ''; // clear immediately for UX

            const res = await fetch('/api/tasks', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ title })
            });
            const newTask = await res.json();
            renderTask(newTask, true); // prepend
        });
    }

    async function loadTasks() {
        taskLoader.style.display = 'block';
        const res = await fetch('/api/tasks');
        const tasks = await res.json();
        taskLoader.style.display = 'none';

        taskList.innerHTML = '';
        tasks.forEach(task => renderTask(task));
    }

    function renderTask(task, prepend = false) {
        const li = document.createElement('li');
        li.className = `task-item glass-panel animate-slide-up ${task.status ? 'completed' : ''}`;
        li.dataset.id = task.id;

        li.innerHTML = `
            <div class="task-content">
                <input type="checkbox" class="task-checkbox" ${task.status ? 'checked' : ''}>
                <span class="task-title">${escapeHTML(task.title)}</span>
            </div>
            <button class="delete-btn">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"></path>
                </svg>
            </button>
        `;

        // Checkbox Toggle
        const checkbox = li.querySelector('.task-checkbox');
        checkbox.addEventListener('change', async(e) => {
            const isCompleted = e.target.checked;
            li.classList.toggle('completed', isCompleted);
            await fetch(`/api/tasks/${task.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: isCompleted })
            });
        });

        // Delete Logic with animation
        const deleteBtn = li.querySelector('.delete-btn');
        deleteBtn.addEventListener('click', async() => {
            li.style.opacity = '0';
            li.style.transform = 'scale(0.9)';
            setTimeout(() => li.remove(), 400); // wait for CSS transition
            await fetch(`/api/tasks/${task.id}`, { method: 'DELETE' });
        });

        if (prepend) {
            taskList.prepend(li);
        } else {
            taskList.appendChild(li);
        }
    }

    // Helper to prevent XSS
    function escapeHTML(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }
});