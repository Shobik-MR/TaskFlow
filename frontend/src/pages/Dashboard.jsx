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
    X
} from "lucide-react";

const EMPTY_FORM = {
    title: "",
    description: "",
    category: "DSA",
    priority: "Medium",
    scheduledAt: ""
};

function Dashboard() {
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingTaskId, setEditingTaskId] = useState(null);
    const [saving, setSaving] = useState(false);

    const [form, setForm] = useState(EMPTY_FORM);

    // Dashboard statistics
    const pendingTasks = tasks.filter(
        task => task.status === "pending"
    );

    const completedTasks = tasks.filter(
        task => task.status === "completed"
    );

    const currentTask = pendingTasks[0];

    // Fetch tasks from backend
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

    // Real-time Socket.IO synchronization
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

    // Reset form
    const resetForm = () => {
        setForm({ ...EMPTY_FORM });
        setEditingTaskId(null);
        setShowForm(false);
    };

    // Open create form
    const openCreateForm = () => {
        setForm({ ...EMPTY_FORM });
        setEditingTaskId(null);
        setShowForm(true);
    };

    // Open edit form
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

    // Create or update task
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

    // Complete task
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

    // Delete task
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

    if (loading) {
        return (
            <div className="loading">
                Loading TaskFlow...
            </div>
        );
    }

    return (
        <div className="dashboard">

            {/* Sidebar */}
            <aside className="sidebar">

                <h2>
                    TaskFlow<span>.</span>
                </h2>

                <p className="nav-label">
                    WORKSPACE
                </p>

                <div className="nav-item active">
                    <ListTodo size={18} />
                    Dashboard
                </div>

                <div className="nav-item">
                    <Clock size={18} />
                    My Tasks
                </div>

                <div className="nav-item">
                    <CheckCircle2 size={18} />
                    Completed
                </div>

                <div className="nav-item">
                    <Flame size={18} />
                    Analytics
                </div>

                <div className="sidebar-bottom">
                    Personal Productivity
                </div>

            </aside>

            {/* Main Content */}
            <main className="main-content">

                {/* Header */}
                <header className="topbar">

                    <div>
                        <h1>Dashboard</h1>
                        <p>
                            Manage your day, one task at a time.
                        </p>
                    </div>

                    <Bell size={22} />

                </header>

                {/* Statistics */}
                <section className="stats-grid">

                    <div className="stat-card">
                        <ListTodo />
                        <p>Total Tasks</p>
                        <h2>{tasks.length}</h2>
                    </div>

                    <div className="stat-card">
                        <Clock />
                        <p>Pending Tasks</p>
                        <h2>{pendingTasks.length}</h2>
                    </div>

                    <div className="stat-card">
                        <CheckCircle2 />
                        <p>Completed</p>
                        <h2>{completedTasks.length}</h2>
                    </div>

                    <div className="stat-card">
                        <Flame />
                        <p>Completion Rate</p>

                        <h2>
                            {tasks.length
                                ? Math.round(
                                    completedTasks.length /
                                    tasks.length * 100
                                )
                                : 0}%
                        </h2>
                    </div>

                </section>

                {/* Current Task */}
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

                {/* Tasks Section */}
                <section className="tasks-section">

                    <div className="section-heading">

                        <div>
                            <h2>Today's Tasks</h2>
                            <p>Your sequential task list</p>
                        </div>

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

                    </div>

                    {/* Create / Edit Form */}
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

                    {/* Task List */}
                    <div className="task-list">

                        {tasks.length === 0 ? (

                            <p className="empty-state">
                                No tasks available. Create your first task!
                            </p>

                        ) : (

                            tasks.map((task, index) => (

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

                                    {/* Task Actions */}
                                    <div className="task-actions">

                                        <button
                                            type="button"
                                            className="small-complete"
                                            onClick={() =>
                                                editTask(task)
                                            }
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

            </main>

        </div>
    );
}

export default Dashboard;
