
import { useEffect, useState } from "react";
import api from "../services/api";
import socket from "../services/socket";
import {
    CheckCircle2,
    Clock,
    ListTodo,
    Flame,
    Plus,
    Bell
} from "lucide-react";

function Dashboard() {
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);

    const [form, setForm] = useState({
        title: "",
        description: "",
        category: "DSA",
        priority: "Medium",
        scheduledAt: ""
    });

    const pendingTasks = tasks.filter(
        task => task.status === "pending"
    );

    const completedTasks = tasks.filter(
        task => task.status === "completed"
    );

    const currentTask = pendingTasks[0];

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

    useEffect(() => {
        loadTasks();

        socket.connect();

        socket.on("task:created", loadTasks);
        socket.on("task:updated", loadTasks);
        socket.on("task:completed", loadTasks);
        socket.on("task:deleted", loadTasks);

        return () => {
            socket.off("task:created", loadTasks);
            socket.off("task:updated", loadTasks);
            socket.off("task:completed", loadTasks);
            socket.off("task:deleted", loadTasks);
            socket.disconnect();
        };
    }, []);

    const addTask = async (e) => {
        e.preventDefault();

        try {
            await api.post("/tasks", {
                ...form,
                scheduledAt: new Date(form.scheduledAt).toISOString()
            });

            setForm({
                title: "",
                description: "",
                category: "DSA",
                priority: "Medium",
                scheduledAt: ""
            });

            setShowForm(false);
            await loadTasks();

        } catch (error) {
            alert(error.response?.data?.message || "Unable to create task");
        }
    };

    const completeTask = async (id) => {
        try {
            await api.patch(`/tasks/${id}/complete`);
            await loadTasks();
        } catch (error) {
            alert(error.response?.data?.message || "Unable to complete task");
        }
    };

    if (loading) {
        return <div className="loading">Loading TaskFlow...</div>;
    }

    return (
        <div className="dashboard">

            <aside className="sidebar">
                <h2>TaskFlow<span>.</span></h2>

                <p className="nav-label">WORKSPACE</p>

                <div className="nav-item active">
                    <ListTodo size={18} /> Dashboard
                </div>

                <div className="nav-item">
                    <Clock size={18} /> My Tasks
                </div>

                <div className="nav-item">
                    <CheckCircle2 size={18} /> Completed
                </div>

                <div className="nav-item">
                    <Flame size={18} /> Analytics
                </div>

                <div className="sidebar-bottom">
                    Personal Productivity
                </div>
            </aside>

            <main className="main-content">

                <header className="topbar">
                    <div>
                        <h1>Dashboard</h1>
                        <p>Manage your day, one task at a time.</p>
                    </div>

                    <Bell size={22} />
                </header>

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
                                    completedTasks.length / tasks.length * 100
                                )
                                : 0}%
                        </h2>
                    </div>

                </section>

                <section className="current-task">
                    <div>
                        <p className="section-label">YOUR NEXT TASK</p>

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
                            onClick={() => completeTask(currentTask._id)}
                        >
                            <CheckCircle2 size={18} />
                            Complete Task
                        </button>
                    )}
                </section>

                <section className="tasks-section">

                    <div className="section-heading">
                        <div>
                            <h2>Today's Tasks</h2>
                            <p>Your sequential task list</p>
                        </div>

                        <button
                            className="add-button"
                            onClick={() => setShowForm(!showForm)}
                        >
                            <Plus size={18} /> Add Task
                        </button>
                    </div>

                    {showForm && (
                        <form className="task-form" onSubmit={addTask}>
                            <input
                                placeholder="Task title"
                                value={form.title}
                                onChange={e =>
                                    setForm({...form, title: e.target.value})
                                }
                                required
                            />

                            <input
                                placeholder="Description"
                                value={form.description}
                                onChange={e =>
                                    setForm({...form, description: e.target.value})
                                }
                            />

                            <select
                                value={form.category}
                                onChange={e =>
                                    setForm({...form, category: e.target.value})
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
                                    setForm({...form, priority: e.target.value})
                                }
                            >
                                <option>Low</option>
                                <option>Medium</option>
                                <option>High</option>
                            </select>

                            <label>Reminder date and time</label>

                            <input
                                type="datetime-local"
                                value={form.scheduledAt}
                                onChange={e =>
                                    setForm({...form, scheduledAt: e.target.value})
                                }
                                required
                            />

                            <button type="submit">Save Task</button>
                        </form>
                    )}

                    <div className="task-list">
                        {tasks.map((task, index) => (
                            <div className="task-card" key={task._id}>

                                <div className="task-number">
                                    {index + 1}
                                </div>

                                <div className="task-details">
                                    <h3>{task.title}</h3>
                                    <p>{task.category} · {task.priority}</p>
                                    <small>
                                        {new Date(task.scheduledAt).toLocaleString()}
                                    </small>
                                </div>

                                {task.status === "completed" ? (
                                    <span className="completed-label">
                                        Completed
                                    </span>
                                ) : (
                                    <button
                                        className="small-complete"
                                        onClick={() => completeTask(task._id)}
                                    >
                                        Mark Done
                                    </button>
                                )}

                            </div>
                        ))}
                    </div>

                </section>

            </main>
        </div>
    );
}

export default Dashboard;
