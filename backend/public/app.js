const authSection = document.getElementById("authSection");
const dashboardSection = document.getElementById("dashboardSection");
const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");
const taskForm = document.getElementById("taskForm");
const taskList = document.getElementById("taskList");
const statusMessage = document.getElementById("statusMessage");
const taskStats = document.getElementById("taskStats");
const welcomeText = document.getElementById("welcomeText");
const roleText = document.getElementById("roleText");
const taskListTitle = document.getElementById("taskListTitle");
const taskFormHeading = document.getElementById("taskFormHeading");
const taskSubmitBtn = document.getElementById("taskSubmitBtn");
const cancelEditBtn = document.getElementById("cancelEditBtn");
const taskFormCard = document.getElementById("taskFormCard");

const showLoginBtn = document.getElementById("showLoginBtn");
const showRegisterBtn = document.getElementById("showRegisterBtn");
const logoutBtn = document.getElementById("logoutBtn");
const refreshBtn = document.getElementById("refreshBtn");

const API = {
    login: "/api/v1/auth/login",
    register: "/api/v1/auth/register",
    tasks: "/api/v1/tasks",
    myTasks: "/api/v1/tasks/my-tasks",
    allTasks: "/api/v1/tasks/admin/all"
};

let session = loadSession();
let editingTaskId = null;
let currentTasks = [];

function loadSession() {
    const token = localStorage.getItem("token");
    const storedUser = localStorage.getItem("user");

    return {
        token,
        user: storedUser ? JSON.parse(storedUser) : null
    };
}

function saveSession(token, user) {
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(user));
    session = { token, user };
}

function clearSession() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    session = { token: null, user: null };
}

function setMessage(message, type = "") {
    statusMessage.textContent = message;
    statusMessage.className = `status-message${type ? ` ${type}` : ""}`;
}

function switchAuthMode(mode) {
    const isLogin = mode === "login";
    loginForm.classList.toggle("hidden", !isLogin);
    registerForm.classList.toggle("hidden", isLogin);
    showLoginBtn.classList.toggle("active", isLogin);
    showRegisterBtn.classList.toggle("active", !isLogin);
}

function resetTaskForm() {
    editingTaskId = null;
    taskForm.reset();
    taskFormHeading.textContent = "Create task";
    taskSubmitBtn.textContent = "Save task";
    cancelEditBtn.classList.add("hidden");
}

function escapeHtml(value = "") {
    return value
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

function updateStats(tasks) {
    if (!session.user) {
        taskStats.innerHTML = "";
        return;
    }

    const total = tasks.length;
    const owners = new Set(tasks.map((task) => task.user?._id || task.user)).size;

    const chips = [
        `Total tasks: ${total}`,
        session.user.role === "admin" ? `Users covered: ${owners}` : `Signed in as: ${session.user.name}`
    ];

    taskStats.innerHTML = chips.map((chip) => `<div class="stat-chip">${chip}</div>`).join("");
}

function renderTasks(tasks) {
    currentTasks = tasks;
    updateStats(tasks);

    if (!tasks.length) {
        taskList.innerHTML = `
            <div class="empty-state">
                <h4>No tasks found</h4>
                <p>${session.user?.role === "admin" ? "There are no tasks from any user yet." : "Create your first task to get started."}</p>
            </div>
        `;
        return;
    }

    taskList.innerHTML = tasks.map((task) => {
        const ownerName = task.user?.name || task.name || "Unknown user";
        const ownerEmail = task.user?.email || "";
        const createdAt = task.createdAt ? new Date(task.createdAt).toLocaleString() : "";

        return `
            <article class="task-card">
                <div class="task-meta">
                    <span class="meta-pill">Task ID: ${escapeHtml(task._id)}</span>
                    <span class="meta-pill">Owner: ${escapeHtml(ownerName)}</span>
                    ${ownerEmail ? `<span class="meta-pill">${escapeHtml(ownerEmail)}</span>` : ""}
                </div>
                <h4>${escapeHtml(task.title)}</h4>
                <p>${escapeHtml(task.description || "No description added.")}</p>
                ${createdAt ? `<p class="muted-text">Created: ${escapeHtml(createdAt)}</p>` : ""}
                <div class="task-actions">
                    <button class="action-btn edit" type="button" data-action="edit" data-id="${task._id}">Edit</button>
                    <button class="action-btn delete" type="button" data-action="delete" data-id="${task._id}">Delete</button>
                </div>
            </article>
        `;
    }).join("");
}

async function apiRequest(url, options = {}) {
    const headers = {
        "Content-Type": "application/json",
        ...(options.headers || {})
    };

    if (session.token) {
        headers.Authorization = `Bearer ${session.token}`;
    }

    const response = await fetch(url, { ...options, headers });
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.message || "Request failed");
    }

    return data;
}

async function fetchTasks() {
    if (!session.user) return;

    setMessage("Loading tasks...");

    try {
        const url = session.user.role === "admin"
            ? API.allTasks
            : API.myTasks;

        const tasks = await apiRequest(url, { method: "GET" });
        renderTasks(tasks);
        setMessage("Tasks loaded successfully.", "success");
    } catch (error) {
        renderTasks([]);
        setMessage(error.message, "error");
    }
}

function updateDashboard() {
    const isLoggedIn = Boolean(session.token && session.user);
    authSection.classList.toggle("hidden", isLoggedIn);
    dashboardSection.classList.toggle("hidden", !isLoggedIn);

    if (!isLoggedIn) {
        resetTaskForm();
        return;
    }

    welcomeText.textContent = `Welcome, ${session.user.name}`;
    roleText.textContent = `${session.user.role === "admin" ? "Admin access" : "User access"} | ${session.user.email}`;
    taskListTitle.textContent = session.user.role === "admin" ? "All users' tasks" : "Your tasks";
    taskFormCard.classList.toggle("hidden", session.user.role === "admin");

    if (session.user.role === "admin") {
        resetTaskForm();
    }

    fetchTasks();
}

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    setMessage("Logging in...");

    const payload = {
        email: document.getElementById("loginEmail").value.trim(),
        password: document.getElementById("loginPassword").value
    };

    try {
        const response = await apiRequest(API.login, {
            method: "POST",
            body: JSON.stringify(payload)
        });

        saveSession(response.token, response.user);
        loginForm.reset();
        setMessage("Login successful.", "success");
        updateDashboard();
    } catch (error) {
        setMessage(error.message, "error");
    }
});

registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    setMessage("Creating your account...");

    const payload = {
        name: document.getElementById("registerName").value.trim(),
        email: document.getElementById("registerEmail").value.trim(),
        password: document.getElementById("registerPassword").value
    };

    try {
        const response = await apiRequest(API.register, {
            method: "POST",
            body: JSON.stringify(payload)
        });

        registerForm.reset();
        switchAuthMode("login");
        setMessage(response.message || "Registration successful. Please login.", "success");
    } catch (error) {
        setMessage(error.message, "error");
    }
});

taskForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const payload = {
        title: document.getElementById("taskTitle").value.trim(),
        description: document.getElementById("taskDescription").value.trim()
    };

    const isEditing = Boolean(editingTaskId);
    setMessage(isEditing ? "Updating task..." : "Creating task...");

    try {
        const url = isEditing ? `${API.tasks}/${editingTaskId}` : API.tasks;
        const method = isEditing ? "PUT" : "POST";

        await apiRequest(url, {
            method,
            body: JSON.stringify(payload)
        });

        resetTaskForm();
        await fetchTasks();
        setMessage(isEditing ? "Task updated successfully." : "Task created successfully.", "success");
    } catch (error) {
        setMessage(error.message, "error");
    }
});

taskList.addEventListener("click", async (event) => {
    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const { action, id } = button.dataset;
    const task = currentTasks.find((item) => item._id === id);

    if (!task) {
        setMessage("Task not found.", "error");
        return;
    }

    if (action === "edit") {
        editingTaskId = task._id;
        document.getElementById("taskTitle").value = task.title || "";
        document.getElementById("taskDescription").value = task.description || "";
        taskFormHeading.textContent = session.user.role === "admin" ? "Edit selected task" : "Edit your task";
        taskSubmitBtn.textContent = "Update task";
        cancelEditBtn.classList.remove("hidden");

        if (session.user.role === "admin") {
            taskFormCard.classList.remove("hidden");
        }

        window.scrollTo({ top: 0, behavior: "smooth" });
        setMessage("Task loaded into editor.", "success");
    }

    if (action === "delete") {
        const confirmed = window.confirm("Are you sure you want to delete this task?");
        if (!confirmed) return;

        setMessage("Deleting task...");

        try {
            await apiRequest(`${API.tasks}/${id}`, { method: "DELETE" });
            if (editingTaskId === id) {
                resetTaskForm();
                if (session.user.role === "admin") {
                    taskFormCard.classList.add("hidden");
                }
            }
            await fetchTasks();
            setMessage("Task deleted successfully.", "success");
        } catch (error) {
            setMessage(error.message, "error");
        }
    }
});

cancelEditBtn.addEventListener("click", () => {
    resetTaskForm();
    if (session.user?.role === "admin") {
        taskFormCard.classList.add("hidden");
    }
    setMessage("Edit canceled.");
});

logoutBtn.addEventListener("click", () => {
    clearSession();
    renderTasks([]);
    setMessage("Logged out successfully.", "success");
    updateDashboard();
});

refreshBtn.addEventListener("click", () => {
    fetchTasks();
});

showLoginBtn.addEventListener("click", () => switchAuthMode("login"));
showRegisterBtn.addEventListener("click", () => switchAuthMode("register"));

updateDashboard();
