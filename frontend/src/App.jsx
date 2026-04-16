import { useEffect, useState } from "react";
import api from "./api";

const emptyTaskForm = {
  title: "",
  description: ""
};

function readStoredSession() {
  const token = localStorage.getItem("token");
  const user = localStorage.getItem("user");

  return {
    token,
    user: user ? JSON.parse(user) : null
  };
}

function App() {
  const [authMode, setAuthMode] = useState("login");
  const [session, setSession] = useState(() => readStoredSession());
  const [tasks, setTasks] = useState([]);
  const [status, setStatus] = useState({ text: "", tone: "" });
  const [loadingTasks, setLoadingTasks] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [loginForm, setLoginForm] = useState({ email: "", password: "" });
  const [registerForm, setRegisterForm] = useState({
    name: "",
    email: "",
    password: ""
  });
  const [taskForm, setTaskForm] = useState(emptyTaskForm);

  const isAdmin = session.user?.role === "admin";

  const setMessage = (text, tone = "") => {
    setStatus({ text, tone });
  };

  const getErrorMessage = (error) =>
    error?.response?.data?.message || error.message || "Request failed";

  const persistSession = (token, user) => {
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(user));
    setSession({ token, user });
  };

  const clearSession = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setSession({ token: null, user: null });
    setTasks([]);
    setEditingTaskId(null);
    setTaskForm(emptyTaskForm);
  };

  const resetTaskEditor = () => {
    setEditingTaskId(null);
    setTaskForm(emptyTaskForm);
  };

  const loadTasks = async () => {
    if (!session.user) return;

    setLoadingTasks(true);
    setMessage("Loading tasks...");

    try {
      const response = await api.get(isAdmin ? "/tasks/admin/all" : "/tasks/my-tasks");
      setTasks(response.data);
      setMessage("Tasks loaded successfully.", "success");
    } catch (error) {
      setTasks([]);
      setMessage(getErrorMessage(error), "error");
    } finally {
      setLoadingTasks(false);
    }
  };

  useEffect(() => {
    if (session.user) {
      loadTasks();
    }
  }, [session.user]);

  const handleLogin = async (event) => {
    event.preventDefault();
    setMessage("Logging in...");

    try {
      const response = await api.post("/auth/login", loginForm);
      const data = response.data;

      persistSession(data.token, data.user);
      setLoginForm({ email: "", password: "" });
      setMessage("Login successful.", "success");
    } catch (error) {
      setMessage(getErrorMessage(error), "error");
    }
  };

  const handleRegister = async (event) => {
    event.preventDefault();
    setMessage("Creating account...");

    try {
      const response = await api.post("/auth/register", registerForm);
      const data = response.data;

      setRegisterForm({ name: "", email: "", password: "" });
      setAuthMode("login");
      setMessage(data.message || "Registration successful. Please login.", "success");
    } catch (error) {
      setMessage(getErrorMessage(error), "error");
    }
  };

  const handleTaskSubmit = async (event) => {
    event.preventDefault();
    setMessage(editingTaskId ? "Updating task..." : "Creating task...");

    try {
      if (editingTaskId) {
        await api.put(`/tasks/${editingTaskId}`, taskForm);
      } else {
        await api.post("/tasks", taskForm);
      }

      const wasEditing = Boolean(editingTaskId);
      resetTaskEditor();
      await loadTasks();
      setMessage(
        wasEditing ? "Task updated successfully." : "Task created successfully.",
        "success"
      );
    } catch (error) {
      setMessage(getErrorMessage(error), "error");
    }
  };

  const startEditTask = (task) => {
    setEditingTaskId(task._id);
    setTaskForm({
      title: task.title || "",
      description: task.description || ""
    });
    setMessage("Task loaded into editor.", "success");
  };

  const handleDeleteTask = async (taskId) => {
    const confirmed = window.confirm("Are you sure you want to delete this task?");
    if (!confirmed) return;

    setMessage("Deleting task...");

    try {
      await api.delete(`/tasks/${taskId}`);

      if (editingTaskId === taskId) {
        resetTaskEditor();
      }

      await loadTasks();
      setMessage("Task deleted successfully.", "success");
    } catch (error) {
      setMessage(getErrorMessage(error), "error");
    }
  };

  const totalUsers = isAdmin
    ? new Set(tasks.map((task) => task.user?._id || task.user)).size
    : 1;

  const statusClassName =
    status.tone === "success"
      ? "text-sky-700"
      : status.tone === "error"
        ? "text-rose-700"
        : "text-stone-500";

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(249,115,22,0.22),transparent_28%),radial-gradient(circle_at_bottom_right,rgba(14,165,233,0.18),transparent_28%),linear-gradient(135deg,#fff7ed,#f8fafc_45%,#ecfeff)] px-4 py-6 text-stone-900">
      <div className="mx-auto grid w-full max-w-7xl gap-6 lg:grid-cols-[0.95fr_1.25fr]">
        <aside className="flex flex-col justify-between rounded-[28px] border border-orange-200/60 bg-[linear-gradient(180deg,rgba(255,247,237,0.96),rgba(255,255,255,0.82)),repeating-linear-gradient(-45deg,transparent,transparent_16px,rgba(249,115,22,0.04)_16px,rgba(249,115,22,0.04)_32px)] p-8 shadow-[0_24px_60px_rgba(120,53,15,0.12)] backdrop-blur">
          <div>
            {/* <p className="text-xs font-bold uppercase tracking-[0.28em] text-orange-700">
              React + Tailwind
            </p> */}
            <h1 className="mt-3 max-w-lg text-4xl font-bold leading-none sm:text-5xl">
              Task dashboard for users and admins
            </h1>
            <p className="mt-4 max-w-xl text-base leading-7 text-stone-600">
              Login as a user to manage your own tasks, or login as an admin to see,
              edit, and delete tasks from every user.
            </p>
          </div>

          <div className="mt-8 grid gap-4">
            <div className="rounded-3xl border border-white/70 bg-white/70 p-5 shadow-sm">
              <span className="text-xs font-bold uppercase tracking-[0.24em] text-orange-700">
                User Workflow
              </span>
              <p className="mt-2 text-sm leading-6 text-stone-600">
                Create, update, delete, and review only your own tasks.
              </p>
            </div>
            <div className="rounded-3xl border border-white/70 bg-white/70 p-5 shadow-sm">
              <span className="text-xs font-bold uppercase tracking-[0.24em] text-sky-700">
                Admin Workflow
              </span>
              <p className="mt-2 text-sm leading-6 text-stone-600">
                See all users' tasks and manage any of them from one place.
              </p>
            </div>
          </div>
        </aside>

        <main className="grid gap-5">
          {!session.user ? (
            <section className="rounded-[28px] border border-stone-200/70 bg-white/75 p-6 shadow-[0_22px_60px_rgba(15,23,42,0.08)] backdrop-blur">
              <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.28em] text-stone-500">
                    Authentication
                  </p>
                  <h2 className="mt-2 text-2xl font-bold text-stone-900">
                    Login or register
                  </h2>
                </div>

                <div className="inline-flex rounded-full bg-stone-100 p-1">
                  <button
                    className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                      authMode === "login"
                        ? "bg-white text-stone-900 shadow-sm"
                        : "text-stone-500 hover:text-stone-900"
                    }`}
                    type="button"
                    onClick={() => setAuthMode("login")}
                  >
                    Login
                  </button>
                  <button
                    className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                      authMode === "register"
                        ? "bg-white text-stone-900 shadow-sm"
                        : "text-stone-500 hover:text-stone-900"
                    }`}
                    type="button"
                    onClick={() => setAuthMode("register")}
                  >
                    Register
                  </button>
                </div>
              </div>

              {authMode === "login" ? (
                <form className="grid gap-4" onSubmit={handleLogin}>
                  <label className="grid gap-2">
                    <span className="text-sm font-medium text-stone-700">Email</span>
                    <input
                      type="email"
                      value={loginForm.email}
                      onChange={(event) =>
                        setLoginForm((current) => ({
                          ...current,
                          email: event.target.value
                        }))
                      }
                      placeholder="Enter email"
                      required
                      className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 outline-none transition focus:border-orange-300 focus:bg-white focus:ring-4 focus:ring-orange-100"
                    />
                  </label>

                  <label className="grid gap-2">
                    <span className="text-sm font-medium text-stone-700">Password</span>
                    <input
                      type="password"
                      value={loginForm.password}
                      onChange={(event) =>
                        setLoginForm((current) => ({
                          ...current,
                          password: event.target.value
                        }))
                      }
                      placeholder="Enter password"
                      required
                      className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 outline-none transition focus:border-orange-300 focus:bg-white focus:ring-4 focus:ring-orange-100"
                    />
                  </label>

                  <button
                    className="rounded-full bg-orange-600 px-5 py-3 text-sm font-bold text-white transition hover:-translate-y-0.5 hover:bg-orange-700"
                    type="submit"
                  >
                    Login
                  </button>
                </form>
              ) : (
                <form className="grid gap-4" onSubmit={handleRegister}>
                  <label className="grid gap-2">
                    <span className="text-sm font-medium text-stone-700">Name</span>
                    <input
                      type="text"
                      value={registerForm.name}
                      onChange={(event) =>
                        setRegisterForm((current) => ({
                          ...current,
                          name: event.target.value
                        }))
                      }
                      placeholder="Enter name"
                      required
                      className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 outline-none transition focus:border-orange-300 focus:bg-white focus:ring-4 focus:ring-orange-100"
                    />
                  </label>

                  <label className="grid gap-2">
                    <span className="text-sm font-medium text-stone-700">Email</span>
                    <input
                      type="email"
                      value={registerForm.email}
                      onChange={(event) =>
                        setRegisterForm((current) => ({
                          ...current,
                          email: event.target.value
                        }))
                      }
                      placeholder="Enter email"
                      required
                      className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 outline-none transition focus:border-orange-300 focus:bg-white focus:ring-4 focus:ring-orange-100"
                    />
                  </label>

                  <label className="grid gap-2">
                    <span className="text-sm font-medium text-stone-700">Password</span>
                    <input
                      type="password"
                      value={registerForm.password}
                      onChange={(event) =>
                        setRegisterForm((current) => ({
                          ...current,
                          password: event.target.value
                        }))
                      }
                      placeholder="Enter password"
                      required
                      className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 outline-none transition focus:border-orange-300 focus:bg-white focus:ring-4 focus:ring-orange-100"
                    />
                  </label>

                  <button
                    className="rounded-full bg-orange-600 px-5 py-3 text-sm font-bold text-white transition hover:-translate-y-0.5 hover:bg-orange-700"
                    type="submit"
                  >
                    Register
                  </button>
                </form>
              )}

              <p className={`mt-5 min-h-6 text-sm font-medium ${statusClassName}`}>
                {status.text}
              </p>
            </section>
          ) : (
            <>
              <section className="flex flex-col gap-4 rounded-[28px] border border-stone-200/70 bg-white/75 p-6 shadow-[0_22px_60px_rgba(15,23,42,0.08)] backdrop-blur sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.28em] text-stone-500">
                    Dashboard
                  </p>
                  <h2 className="mt-2 text-2xl font-bold text-stone-900">
                    Welcome, {session.user.name}
                  </h2>
                  <p className="mt-1 text-sm text-stone-500">
                    {isAdmin ? "Admin access" : "User access"} | {session.user.email}
                  </p>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <button
                    className="rounded-full bg-stone-100 px-5 py-3 text-sm font-semibold text-stone-700 transition hover:-translate-y-0.5 hover:bg-stone-200"
                    type="button"
                    onClick={loadTasks}
                  >
                    {loadingTasks ? "Refreshing..." : "Refresh"}
                  </button>
                  <button
                    className="rounded-full bg-stone-900 px-5 py-3 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-stone-800"
                    type="button"
                    onClick={clearSession}
                  >
                    Logout
                  </button>
                </div>
              </section>

              {!isAdmin && (
                <section className="rounded-[28px] border border-stone-200/70 bg-white/75 p-6 shadow-[0_22px_60px_rgba(15,23,42,0.08)] backdrop-blur">
                  <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.28em] text-stone-500">
                        Task Editor
                      </p>
                      <h3 className="mt-2 text-xl font-bold text-stone-900">
                        {editingTaskId ? "Edit your task" : "Create task"}
                      </h3>
                    </div>

                    {editingTaskId && (
                      <button
                        className="rounded-full bg-stone-100 px-5 py-3 text-sm font-semibold text-stone-700 transition hover:-translate-y-0.5 hover:bg-stone-200"
                        type="button"
                        onClick={resetTaskEditor}
                      >
                        Cancel edit
                      </button>
                    )}
                  </div>

                  <form className="grid gap-4" onSubmit={handleTaskSubmit}>
                    <label className="grid gap-2">
                      <span className="text-sm font-medium text-stone-700">Title</span>
                      <input
                        type="text"
                        value={taskForm.title}
                        onChange={(event) =>
                          setTaskForm((current) => ({
                            ...current,
                            title: event.target.value
                          }))
                        }
                        placeholder="Task title"
                        required
                        className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 outline-none transition focus:border-orange-300 focus:bg-white focus:ring-4 focus:ring-orange-100"
                      />
                    </label>

                    <label className="grid gap-2">
                      <span className="text-sm font-medium text-stone-700">
                        Description
                      </span>
                      <textarea
                        value={taskForm.description}
                        onChange={(event) =>
                          setTaskForm((current) => ({
                            ...current,
                            description: event.target.value
                          }))
                        }
                        placeholder="Task description"
                        className="min-h-32 w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 outline-none transition focus:border-orange-300 focus:bg-white focus:ring-4 focus:ring-orange-100"
                      />
                    </label>

                    <button
                      className="rounded-full bg-orange-600 px-5 py-3 text-sm font-bold text-white transition hover:-translate-y-0.5 hover:bg-orange-700"
                      type="submit"
                    >
                      {editingTaskId ? "Update task" : "Save task"}
                    </button>
                  </form>
                </section>
              )}

              {isAdmin && editingTaskId && (
                <section className="rounded-[28px] border border-stone-200/70 bg-white/75 p-6 shadow-[0_22px_60px_rgba(15,23,42,0.08)] backdrop-blur">
                  <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.28em] text-stone-500">
                        Admin Editor
                      </p>
                      <h3 className="mt-2 text-xl font-bold text-stone-900">
                        Edit selected task
                      </h3>
                    </div>

                    <button
                      className="rounded-full bg-stone-100 px-5 py-3 text-sm font-semibold text-stone-700 transition hover:-translate-y-0.5 hover:bg-stone-200"
                      type="button"
                      onClick={resetTaskEditor}
                    >
                      Cancel edit
                    </button>
                  </div>

                  <form className="grid gap-4" onSubmit={handleTaskSubmit}>
                    <label className="grid gap-2">
                      <span className="text-sm font-medium text-stone-700">Title</span>
                      <input
                        type="text"
                        value={taskForm.title}
                        onChange={(event) =>
                          setTaskForm((current) => ({
                            ...current,
                            title: event.target.value
                          }))
                        }
                        placeholder="Task title"
                        required
                        className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 outline-none transition focus:border-orange-300 focus:bg-white focus:ring-4 focus:ring-orange-100"
                      />
                    </label>

                    <label className="grid gap-2">
                      <span className="text-sm font-medium text-stone-700">
                        Description
                      </span>
                      <textarea
                        value={taskForm.description}
                        onChange={(event) =>
                          setTaskForm((current) => ({
                            ...current,
                            description: event.target.value
                          }))
                        }
                        placeholder="Task description"
                        className="min-h-32 w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 outline-none transition focus:border-orange-300 focus:bg-white focus:ring-4 focus:ring-orange-100"
                      />
                    </label>

                    <button
                      className="rounded-full bg-orange-600 px-5 py-3 text-sm font-bold text-white transition hover:-translate-y-0.5 hover:bg-orange-700"
                      type="submit"
                    >
                      Update task
                    </button>
                  </form>
                </section>
              )}

              <section className="rounded-[28px] border border-stone-200/70 bg-white/75 p-6 shadow-[0_22px_60px_rgba(15,23,42,0.08)] backdrop-blur">
                <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.28em] text-stone-500">
                      Tasks
                    </p>
                    <h3 className="mt-2 text-xl font-bold text-stone-900">
                      {isAdmin ? "All users' tasks" : "Your tasks"}
                    </h3>
                  </div>

                  <div className="flex flex-wrap gap-2 sm:justify-end">
                    <div className="rounded-full border border-stone-200 bg-white/80 px-4 py-2 text-sm text-stone-600">
                      Total tasks: {tasks.length}
                    </div>
                    <div className="rounded-full border border-stone-200 bg-white/80 px-4 py-2 text-sm text-stone-600">
                      {isAdmin
                        ? `Users covered: ${totalUsers}`
                        : `Signed in as: ${session.user.name}`}
                    </div>
                  </div>
                </div>

                <p className={`mb-4 min-h-6 text-sm font-medium ${statusClassName}`}>
                  {status.text}
                </p>

                {!tasks.length ? (
                  <div className="rounded-3xl border border-dashed border-stone-300 bg-white/60 px-6 py-10 text-center">
                    <h4 className="text-lg font-semibold text-stone-900">
                      No tasks found
                    </h4>
                    <p className="mt-2 text-sm leading-6 text-stone-500">
                      {isAdmin
                        ? "There are no tasks from any user yet."
                        : "Create your first task to get started."}
                    </p>
                  </div>
                ) : (
                  <div className="grid gap-4">
                    {tasks.map((task) => (
                      <article
                        className="relative overflow-hidden rounded-3xl border border-stone-200 bg-white/80 p-5 shadow-sm"
                        key={task._id}
                      >
                        <div className="mb-3 flex flex-wrap gap-2">
                         
                          <span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-bold text-sky-700">
                            Owner: {task.user?.name || task.name || "Unknown user"}
                          </span>
                          {task.user?.email && (
                            <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-bold text-stone-600">
                              {task.user.email}
                            </span>
                          )}
                        </div>

                        <h4 className="text-lg font-semibold text-stone-900">
                          {task.title}
                        </h4>
                        <p className="mt-2 text-sm leading-6 text-stone-600">
                          {task.description || "No description added."}
                        </p>
                        {task.createdAt && (
                          <p className="mt-3 text-xs font-medium uppercase tracking-[0.18em] text-stone-400">
                            Created: {new Date(task.createdAt).toLocaleString()}
                          </p>
                        )}

                        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                          <button
                            className="rounded-full bg-sky-100 px-4 py-2.5 text-sm font-bold text-sky-700 transition hover:-translate-y-0.5 hover:bg-sky-200"
                            type="button"
                            onClick={() => startEditTask(task)}
                          >
                            Edit
                          </button>
                          <button
                            className="rounded-full bg-rose-100 px-4 py-2.5 text-sm font-bold text-rose-700 transition hover:-translate-y-0.5 hover:bg-rose-200"
                            type="button"
                            onClick={() => handleDeleteTask(task._id)}
                          >
                            Delete
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
