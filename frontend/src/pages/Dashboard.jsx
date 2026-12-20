
import "../App.css";
import { useEffect, useState } from "react";
import api from "../services/api";
import socket from "../services/socket";

import {
    CheckCircle2,
    Clock,
    ListTodo,
    Flame,
    Plus,
    Bell,
    Pencil,
    Trash2,
    X,
    BarChart3
} from "lucide-react";

const EMPTY_FORM = {
    title: "",
    description: "",
    category: "DSA",
    priority: "Medium",
    scheduledAt: ""
};

// =====================================
// ANIMATED NUMBER COUNTER
// =====================================

function useCountUp(target, duration = 800) {
    const [count, setCount] = useState(0);

    useEffect(() => {
        let animationFrame;

        if (target <= 0) {
            setCount(0);
            return;
        }

        setCount(0);

        const startTime = performance.now();

        const animate = (currentTime) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const easedProgress = 1 - Math.pow(1 - progress, 3);

            setCount(Math.round(target * easedProgress));

            if (progress < 1) {
                animationFrame = requestAnimationFrame(animate);
            }
        };

        animationFrame = requestAnimationFrame(animate);

        return () => {
            if (animationFrame) {
                cancelAnimationFrame(animationFrame);
            }
        };
    }, [target, duration]);

    return count;
}

// =====================================
// DASHBOARD COMPONENT
// =====================================

function Dashboard() {
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingTaskId, setEditingTaskId] = useState(null);
    const [saving, setSaving] = useState(false);
    const [activeView, setActiveView] = useState("dashboard");

    const [form, setForm] = useState(EMPTY_FORM);

    // =====================================
    // DASHBOARD STATISTICS
    // =====================================

    const pendingTasks = tasks.filter(
        task => task.status === "pending"
    );

    const completedTasks = tasks.filter(
        task => task.status === "completed"
    );

    const currentTask = pendingTasks[0];

    const completionRate = tasks.length
        ? Math.round(
            (completedTasks.length / tasks.length) * 100
        )
        : 0;

    const animatedTotal = useCountUp(tasks.length);
    const animatedPending = useCountUp(pendingTasks.length);
    const animatedCompleted = useCountUp(completedTasks.length);
    const animatedRate = useCountUp(completionRate);

    // =====================================
    // VIEW CONFIGURATION
    // =====================================

    const viewConfig = {
        dashboard: {
            title: "Dashboard",
            subtitle: "Manage your day, one task at a time.",
            sectionTitle: "Today's Tasks",
            sectionSubtitle: "Your complete task overview"
        },
        mytasks: {
            title: "My Tasks",
            subtitle: "Focus on the tasks you still need to complete.",
            sectionTitle: "Pending Tasks",
            sectionSubtitle: "Your remaining tasks"
        },
        completed: {
            title: "Completed Tasks",
            subtitle: "Review everything you have accomplished.",
            sectionTitle: "Completed Tasks",
            sectionSubtitle: "Your completed work"
        },
        analytics: {
            title: "Analytics",
            subtitle: "Your productivity overview.",
            sectionTitle: "Productivity Analytics",
            sectionSubtitle: "Detailed analytics will be available in the next stage."
        }
    };

    const currentView = viewConfig[activeView];

    const visibleTasks = activeView === "mytasks"
        ? pendingTasks
        : activeView === "completed"
            ? completedTasks
            : tasks;

    // =====================================
    // FETCH TASKS FROM BACKEND
    // =====================================

    const loadTasks = async () => {
        try {
            const response = await api.get("/tasks");
            setTasks(response.data);
        } catch (error) {
            console.error("Unable to load tasks:", error);
        } finally {
            setLoading(false);
        }
    };

    // =====================================
    // SOCKET.IO REAL-TIME SYNCHRONIZATION
    // =====================================

    useEffect(() => {
        loadTasks();

        socket.connect();

        const handleTaskChange = () => {
            loadTasks();
        };

        socket.on("task:created", handleTaskChange);
        socket.on("task:updated", handleTaskChange);
        socket.on("task:completed", handleTaskChange);
        socket.on("task:deleted", handleTaskChange);

        return () => {
            socket.off("task:created", handleTaskChange);
            socket.off("task:updated", handleTaskChange);
            socket.off("task:completed", handleTaskChange);
            socket.off("task:deleted", handleTaskChange);

            socket.disconnect();
        };
    }, []);

    // =====================================
    // RESET FORM
    // =====================================

    const resetForm = () => {
        setForm({ ...EMPTY_FORM });
        setEditingTaskId(null);
        setShowForm(false);
    };

    // =====================================
    // NAVIGATION
    // =====================================

    const navigateTo = (view) => {
        setActiveView(view);
        resetForm();

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    };

    // =====================================
    // OPEN CREATE FORM
    // =====================================

    const openCreateForm = () => {
        setForm({ ...EMPTY_FORM });
        setEditingTaskId(null);
        setShowForm(true);
    };

    // =====================================
    // EDIT TASK
    // =====================================

    const editTask = (task) => {
        const date = new Date(task.scheduledAt);

        const localDateTime = new Date(
            date.getTime() -
            date.getTimezoneOffset() * 60000
        ).toISOString().slice(0, 16);

        setForm({
            title: task.title || "",
            description: task.description || "",
            category: task.category || "DSA",
            priority: task.priority || "Medium",
            scheduledAt: localDateTime
        });

        setEditingTaskId(task._id);
        setShowForm(true);

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    };

    // =====================================
    // CREATE OR UPDATE TASK
    // =====================================

    const saveTask = async (e) => {
        e.preventDefault();

        if (saving) return;

        try {
            setSaving(true);

            const taskData = {
                ...form,
                scheduledAt: new Date(
                    form.scheduledAt
                ).toISOString()
            };

            if (editingTaskId) {
                await api.patch(
                    `/tasks/${editingTaskId}`,
                    taskData
                );

                alert("Task updated successfully!");
            } else {
                await api.post("/tasks", taskData);

                alert("Task created successfully!");
            }

            resetForm();
            await loadTasks();

        } catch (error) {
            alert(
                error.response?.data?.message ||
                "Unable to save task"
            );
        } finally {
            setSaving(false);
        }
    };

    // =====================================
    // COMPLETE TASK
    // =====================================

    const completeTask = async (id) => {
        try {
            await api.patch(`/tasks/${id}/complete`);
            await loadTasks();
        } catch (error) {
            alert(
                error.response?.data?.message ||
                "Unable to complete task"
            );
        }
    };

    // =====================================
    // DELETE TASK
    // =====================================

    const deleteTask = async (id) => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this task? This action cannot be undone."
        );

        if (!confirmed) return;

        try {
            await api.delete(`/tasks/${id}`);

            if (editingTaskId === id) {
                resetForm();
            }

            await loadTasks();

            alert("Task deleted successfully!");
        } catch (error) {
            alert(
                error.response?.data?.message ||
                "Unable to delete task"
            );
        }
    };

    // =====================================
    // 3D MOUSE FOLLOW EFFECT
    // =====================================

    const handleTilt = (event) => {
        const card = event.currentTarget;
        const rect = card.getBoundingClientRect();

        const x = (event.clientX - rect.left) / rect.width;
        const y = (event.clientY - rect.top) / rect.height;

        const rotateX = (0.5 - y) * 14;
        const rotateY = (x - 0.5) * 14;

        card.style.setProperty("--rotate-x", `${rotateX}deg`);
        card.style.setProperty("--rotate-y", `${rotateY}deg`);
        card.style.setProperty("--mouse-x", `${x * 100}%`);
        card.style.setProperty("--mouse-y", `${y * 100}%`);
    };

    const resetTilt = (event) => {
        const card = event.currentTarget;

        card.style.setProperty("--rotate-x", "0deg");
        card.style.setProperty("--rotate-y", "0deg");
        card.style.setProperty("--mouse-x", "50%");
        card.style.setProperty("--mouse-y", "50%");
    };

    // =====================================
    // LOADING
    // =====================================

    if (loading) {
        return (
            <div className="loading">
                Loading TaskFlow...
            </div>
        );
    }

    // =====================================
    // DASHBOARD UI
    // =====================================

    return (
        <div className="dashboard">

            {/* SIDEBAR */}

            <aside className="sidebar">
                <h2>
                    TaskFlow<span>.</span>
                </h2>

                <p className="nav-label">
                    WORKSPACE
                </p>

                <div
                    className={`nav-item ${activeView === "dashboard" ? "active" : ""}`}
                    onClick={() => navigateTo("dashboard")}
                    role="button"
                    tabIndex={0}
                    onKeyDown={e => {
                        if (e.key === "Enter" || e.key === " ") {
                            navigateTo("dashboard");
                        }
                    }}
                >
                    <ListTodo size={18} />
                    Dashboard
                </div>

                <div
                    className={`nav-item ${activeView === "mytasks" ? "active" : ""}`}
                    onClick={() => navigateTo("mytasks")}
                    role="button"
                    tabIndex={0}
                    onKeyDown={e => {
                        if (e.key === "Enter" || e.key === " ") {
                            navigateTo("mytasks");
                        }
                    }}
                >
                    <Clock size={18} />
                    My Tasks
                </div>

                <div
                    className={`nav-item ${activeView === "completed" ? "active" : ""}`}
                    onClick={() => navigateTo("completed")}
                    role="button"
                    tabIndex={0}
                    onKeyDown={e => {
                        if (e.key === "Enter" || e.key === " ") {
                            navigateTo("completed");
                        }
                    }}
                >
                    <CheckCircle2 size={18} />
                    Completed
                </div>

                <div
                    className={`nav-item ${activeView === "analytics" ? "active" : ""}`}
                    onClick={() => navigateTo("analytics")}
                    role="button"
                    tabIndex={0}
                    onKeyDown={e => {
                        if (e.key === "Enter" || e.key === " ") {
                            navigateTo("analytics");
                        }
                    }}
                >
                    <Flame size={18} />
                    Analytics
                </div>

                <div className="sidebar-bottom">
                    Personal Productivity
                </div>
            </aside>

            {/* MAIN CONTENT */}

            <main className="main-content">

                {/* HEADER */}

                <header className="topbar">
                    <div>
                        <h1>{currentView.title}</h1>

                        <p>{currentView.subtitle}</p>
                    </div>

                    <Bell size={22} />
                </header>

                {/* DASHBOARD STATISTICS */}

                {activeView === "dashboard" && (
                    <>
                        <section className="stats-grid">

                            <div
                                className="stat-card"
                                onMouseMove={handleTilt}
                                onMouseLeave={resetTilt}
                            >
                                <ListTodo />
                                <p>Total Tasks</p>
                                <h2>{animatedTotal}</h2>
                            </div>

                            <div
                                className="stat-card"
                                onMouseMove={handleTilt}
                                onMouseLeave={resetTilt}
                            >
                                <Clock />
                                <p>Pending Tasks</p>
                                <h2>{animatedPending}</h2>
                            </div>

                            <div
                                className="stat-card"
                                onMouseMove={handleTilt}
                                onMouseLeave={resetTilt}
                            >
                                <CheckCircle2 />
                                <p>Completed</p>
                                <h2>{animatedCompleted}</h2>
                            </div>

                            <div
                                className="stat-card"
                                onMouseMove={handleTilt}
                                onMouseLeave={resetTilt}
                            >
                                <Flame />
                                <p>Completion Rate</p>
                                <h2>{animatedRate}%</h2>
                            </div>

                        </section>

                        {/* CURRENT TASK */}

                        <section className="current-task">
                            <div>
                                <p className="section-label">
                                    YOUR NEXT TASK
                                </p>

                                <h2>
                                    {currentTask
                                        ? currentTask.title
                                        : "All tasks completed!"}
                                </h2>

                                <p>
                                    {currentTask
                                        ? currentTask.description
                                        : "Enjoy your free time."}
                                </p>
                            </div>

                            {currentTask && (
                                <button
                                    className="complete-button"
                                    onClick={() =>
                                        completeTask(currentTask._id)
                                    }
                                >
                                    <CheckCircle2 size={18} />
                                    Complete Task
                                </button>
                            )}
                        </section>
                    </>
                )}

                {/* ANALYTICS PLACEHOLDER */}

                {activeView === "analytics" && (
                    <section className="tasks-section">
                        <div className="section-heading">
                            <div>
                                <h2>Analytics coming next</h2>
                                <p>
                                    We will build charts, productivity trends,
                                    and completion reports in Stage 3.
                                </p>
                            </div>
                            <BarChart3 size={28} />
                        </div>
                    </section>
                )}

                {/* TASKS SECTION */}

                {activeView !== "analytics" && (
                    <section className="tasks-section">

                        <div className="section-heading">
                            <div>
                                <h2>{currentView.sectionTitle}</h2>
                                <p>{currentView.sectionSubtitle}</p>
                            </div>

                            {activeView !== "completed" && (
                                <button
                                    className="add-button"
                                    onClick={
                                        showForm
                                            ? resetForm
                                            : openCreateForm
                                    }
                                >
                                    {showForm ? (
                                        <>
                                            <X size={18} />
                                            Close Form
                                        </>
                                    ) : (
                                        <>
                                            <Plus size={18} />
                                            Add Task
                                        </>
                                    )}
                                </button>
                            )}
                        </div>

                        {/* CREATE / EDIT FORM */}

                        {showForm && (
                            <form
                                className="task-form"
                                onSubmit={saveTask}
                            >
                                <h3>
                                    {editingTaskId
                                        ? "Edit Task"
                                        : "Create New Task"}
                                </h3>

                                <input
                                    type="text"
                                    placeholder="Task title"
                                    value={form.title}
                                    onChange={e =>
                                        setForm({
                                            ...form,
                                            title: e.target.value
                                        })
                                    }
                                    required
                                />

                                <input
                                    type="text"
                                    placeholder="Description"
                                    value={form.description}
                                    onChange={e =>
                                        setForm({
                                            ...form,
                                            description: e.target.value
                                        })
                                    }
                                />

                                <select
                                    value={form.category}
                                    onChange={e =>
                                        setForm({
                                            ...form,
                                            category: e.target.value
                                        })
                                    }
                                >
                                    <option>DSA</option>
                                    <option>Java</option>
                                    <option>Project</option>
                                    <option>Academics</option>
                                    <option>Personal</option>
                                    <option>Other</option>
                                </select>

                                <select
                                    value={form.priority}
                                    onChange={e =>
                                        setForm({
                                            ...form,
                                            priority: e.target.value
                                        })
                                    }
                                >
                                    <option>Low</option>
                                    <option>Medium</option>
                                    <option>High</option>
                                </select>

                                <label>
                                    Reminder date and time
                                </label>

                                <input
                                    type="datetime-local"
                                    value={form.scheduledAt}
                                    onChange={e =>
                                        setForm({
                                            ...form,
                                            scheduledAt: e.target.value
                                        })
                                    }
                                    required
                                />

                                <div className="task-form-actions">
                                    <button
                                        type="submit"
                                        disabled={saving}
                                    >
                                        {saving
                                            ? "Saving..."
                                            : editingTaskId
                                                ? "Update Task"
                                                : "Save Task"}
                                    </button>

                                    <button
                                        type="button"
                                        onClick={resetForm}
                                        disabled={saving}
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </form>
                        )}

                        {/* TASK LIST */}

                        <div className="task-list">
                            {visibleTasks.length === 0 ? (
                                <p className="empty-state">
                                    {activeView === "completed"
                                        ? "No completed tasks yet."
                                        : activeView === "mytasks"
                                            ? "No pending tasks. Great work!"
                                            : "No tasks available. Create your first task!"}
                                </p>
                            ) : (
                                visibleTasks.map((task, index) => (
                                    <div
                                        className="task-card"
                                        key={task._id}
                                    >
                                        <div className="task-number">
                                            {index + 1}
                                        </div>

                                        <div className="task-details">
                                            <h3>{task.title}</h3>

                                            <p>
                                                {task.category} · {task.priority}
                                            </p>

                                            <small>
                                                {new Date(
                                                    task.scheduledAt
                                                ).toLocaleString()}
                                            </small>
                                        </div>

                                        {/* TASK ACTIONS */}

                                        <div className="task-actions">
                                            <button
                                                type="button"
                                                className="small-complete"
                                                onClick={() => editTask(task)}
                                                title="Edit task"
                                            >
                                                <Pencil size={14} />
                                                Edit
                                            </button>

                                            {task.status === "completed" ? (
                                                <span className="completed-label">
                                                    Completed
                                                </span>
                                            ) : (
                                                <button
                                                    type="button"
                                                    className="small-complete"
                                                    onClick={() =>
                                                        completeTask(task._id)
                                                    }
                                                >
                                                    <CheckCircle2 size={14} />
                                                    Mark Done
                                                </button>
                                            )}

                                            <button
                                                type="button"
                                                className="small-complete delete-button"
                                                onClick={() =>
                                                    deleteTask(task._id)
                                                }
                                                title="Delete task"
                                            >
                                                <Trash2 size={14} />
                                                Delete
                                            </button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </section>
                )}
            </main>
        </div>
    );
}

export default Dashboard;
