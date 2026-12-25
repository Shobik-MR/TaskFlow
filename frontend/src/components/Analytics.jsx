
import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    PieChart,
    Pie,
    Cell,
    Legend
} from "recharts";

import {
    ListTodo,
    CheckCircle2,
    Clock,
    Target
} from "lucide-react";

const COLORS = {
    gold: "#D4AF37",
    violet: "#8B5CF6",
    green: "#22C55E",
    red: "#EF4444",
    muted: "#A1A1AA",
    grid: "rgba(255,255,255,0.08)"
};

const TOOLTIP_STYLE = {
    backgroundColor: "#171321",
    border: "1px solid rgba(212,175,55,0.35)",
    borderRadius: "10px",
    color: "#ffffff"
};

// Convert date into YYYY-MM-DD format using local time.
function getDateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

// Get Monday of the week for a given date.
function getWeekStart(date) {
    const result = new Date(date);

    result.setHours(0, 0, 0, 0);

    const day = result.getDay();
    const difference = day === 0 ? -6 : 1 - day;

    result.setDate(result.getDate() + difference);

    return result;
}

function Analytics({ tasks = [] }) {

    // =====================================
    // TASK STATISTICS
    // =====================================

    const totalTasks = tasks.length;

    const completedTasks = tasks.filter(
        task => task.status === "completed"
    );

    const pendingTasks = tasks.filter(
        task => task.status === "pending"
    );

    const skippedTasks = tasks.filter(
        task => task.status === "skipped"
    );

    const completionRate = totalTasks > 0
        ? Math.round(
            (completedTasks.length / totalTasks) * 100
        )
        : 0;

    // =====================================
    // CATEGORY DISTRIBUTION
    // =====================================

    const categories = [
        "DSA",
        "Java",
        "Project",
        "Academics",
        "Personal",
        "Other"
    ];

    const categoryData = categories.map(category => ({
        name: category,
        tasks: tasks.filter(
            task => task.category === category
        ).length
    }));

    // =====================================
    // PRIORITY DISTRIBUTION
    // =====================================

    const priorities = ["High", "Medium", "Low"];

    const priorityData = priorities.map(priority => ({
        name: priority,
        tasks: tasks.filter(
            task => task.priority === priority
        ).length
    }));

    // =====================================
    // STATUS DISTRIBUTION
    // =====================================

    const statusData = [
        {
            name: "Completed",
            value: completedTasks.length,
            color: COLORS.green
        },
        {
            name: "Pending",
            value: pendingTasks.length,
            color: COLORS.gold
        },
        {
            name: "Skipped",
            value: skippedTasks.length,
            color: COLORS.violet
        }
    ].filter(item => item.value > 0);

    // =====================================
    // LAST 7 DAYS PRODUCTIVITY
    // =====================================

    const today = new Date();

    const lastSevenDays = [];

    for (let i = 6; i >= 0; i--) {
        const date = new Date(today);

        date.setHours(0, 0, 0, 0);
        date.setDate(date.getDate() - i);

        lastSevenDays.push({
            key: getDateKey(date),
            day: date.toLocaleDateString("en-IN", {
                weekday: "short"
            }),
            completed: 0
        });
    }

    const dailyMap = {};

    lastSevenDays.forEach(day => {
        dailyMap[day.key] = day;
    });

    completedTasks.forEach(task => {
        if (!task.completedAt) return;

        const completedDate = new Date(task.completedAt);

        if (Number.isNaN(completedDate.getTime())) return;

        const key = getDateKey(completedDate);

        if (dailyMap[key]) {
            dailyMap[key].completed++;
        }
    });

    const dailyData = lastSevenDays.map(day => ({
        day: day.day,
        completed: day.completed
    }));

    // =====================================
    // VALID COMPLETION TIMESTAMPS
    // =====================================

    const datedCompletions = completedTasks.filter(
        task =>
            task.completedAt &&
            !Number.isNaN(new Date(task.completedAt).getTime())
    ).length;

    // =====================================
    // LAST 4 WEEKS PRODUCTIVITY
    // =====================================

    const currentWeekStart = getWeekStart(today);

    const lastFourWeeks = Array.from(
        { length: 4 },
        (_, index) => {
            const start = new Date(currentWeekStart);

            start.setDate(
                start.getDate() - (3 - index) * 7
            );

            const end = new Date(start);

            end.setDate(end.getDate() + 6);

            const formatDate = date =>
                date.toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short"
                });

            return {
                key: getDateKey(start),
                week: `${formatDate(start)} - ${formatDate(end)}`,
                completed: 0
            };
        }
    );

    const weeklyMap = {};

    lastFourWeeks.forEach(week => {
        weeklyMap[week.key] = week;
    });

    completedTasks.forEach(task => {
        if (!task.completedAt) return;

        const completedDate = new Date(task.completedAt);

        if (Number.isNaN(completedDate.getTime())) return;

        const weekStart = getWeekStart(completedDate);
        const key = getDateKey(weekStart);

        if (weeklyMap[key]) {
            weeklyMap[key].completed++;
        }
    });

    const weeklyData = lastFourWeeks.map(week => ({
        week: week.week,
        completed: week.completed
    }));

    // =====================================
    // SUMMARY CARDS
    // =====================================

    const summaryCards = [
        {
            title: "Total Tasks",
            value: totalTasks,
            icon: ListTodo,
            color: COLORS.gold
        },
        {
            title: "Completed",
            value: completedTasks.length,
            icon: CheckCircle2,
            color: COLORS.green
        },
        {
            title: "Pending",
            value: pendingTasks.length,
            icon: Clock,
            color: COLORS.violet
        },
        {
            title: "Completion Rate",
            value: `${completionRate}%`,
            icon: Target,
            color: COLORS.gold
        }
    ];

    // =====================================
    // EMPTY CHART MESSAGE
    // =====================================

    const EmptyChart = () => (
        <div
            style={{
                height: "220px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: COLORS.muted,
                textAlign: "center"
            }}
        >
            No task data available yet.
        </div>
    );

    // =====================================
    // ANALYTICS UI
    // =====================================

    return (
        <div
            style={{
                display: "flex",
                flexDirection: "column",
                gap: "24px"
            }}
        >

            {/* SUMMARY CARDS */}

            <section className="stats-grid">
                {summaryCards.map(card => {
                    const Icon = card.icon;

                    return (
                        <div className="stat-card" key={card.title}>
                            <Icon style={{ color: card.color }} />

                            <p>{card.title}</p>

                            <h2>{card.value}</h2>
                        </div>
                    );
                })}
            </section>

            {/* CHART GRID */}

            <section
                style={{
                    display: "grid",
                    gridTemplateColumns:
                        "repeat(auto-fit, minmax(min(100%, 340px), 1fr))",
                    gap: "20px"
                }}
            >

                {/* DAILY PRODUCTIVITY */}

                <div
                    className="task-card"
                    style={{ display: "block", padding: "22px" }}
                >
                    <h2>Daily Productivity</h2>

                    <p style={{
                        color: COLORS.muted,
                        marginBottom: "20px"
                    }}>
                        Completed tasks over the last 7 days
                    </p>

                    {dailyData.every(day => day.completed === 0) ? (
                        <EmptyChart />
                    ) : (
                        <ResponsiveContainer width="100%" height={260}>
                            <BarChart data={dailyData}>
                                <CartesianGrid
                                    stroke={COLORS.grid}
                                    strokeDasharray="3 3"
                                />

                                <XAxis
                                    dataKey="day"
                                    stroke={COLORS.muted}
                                />

                                <YAxis
                                    allowDecimals={false}
                                    stroke={COLORS.muted}
                                />

                                <Tooltip contentStyle={TOOLTIP_STYLE} />

                                <Bar
                                    dataKey="completed"
                                    name="Completed Tasks"
                                    fill={COLORS.gold}
                                    radius={[6, 6, 0, 0]}
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    )}
                </div>

                {/* WEEKLY PRODUCTIVITY */}

                <div
                    className="task-card"
                    style={{ display: "block", padding: "22px" }}
                >
                    <h2>Weekly Productivity</h2>

                    <p style={{
                        color: COLORS.muted,
                        marginBottom: "20px"
                    }}>
                        Completed tasks over the last 4 weeks
                    </p>

                   {weeklyData.every(week => week.completed === 0) ? (
                        <EmptyChart />
                    ) : (
                        <ResponsiveContainer width="100%" height={260}>
                            <BarChart data={weeklyData}>
                                <CartesianGrid
                                    stroke={COLORS.grid}
                                    strokeDasharray="3 3"
                                />

                                <XAxis
                                    dataKey="week"
                                    stroke={COLORS.muted}
                                    tick={{ fontSize: 11 }}
                                />

                                <YAxis
                                    allowDecimals={false}
                                    stroke={COLORS.muted}
                                />

                                <Tooltip contentStyle={TOOLTIP_STYLE} />

                                <Bar
                                    dataKey="completed"
                                    name="Completed Tasks"
                                    fill={COLORS.violet}
                                    radius={[6, 6, 0, 0]}
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    )}
                </div>

                {/* STATUS DISTRIBUTION */}

                <div
                    className="task-card"
                    style={{ display: "block", padding: "22px" }}
                >
                    <h2>Task Status</h2>

                    <p style={{
                        color: COLORS.muted,
                        marginBottom: "20px"
                    }}>
                        Pending, completed and skipped tasks
                    </p>

                    {totalTasks === 0 ? (
                        <EmptyChart />
                    ) : (
                        <ResponsiveContainer width="100%" height={260}>
                            <PieChart>
                                <Pie
                                    data={statusData}
                                    dataKey="value"
                                    nameKey="name"
                                    cx="50%"
                                    cy="45%"
                                    outerRadius={85}
                                    innerRadius={48}
                                    paddingAngle={4}
                                >
                                    {statusData.map(entry => (
                                        <Cell
                                            key={entry.name}
                                            fill={entry.color}
                                        />
                                    ))}
                                </Pie>

                                <Tooltip contentStyle={TOOLTIP_STYLE} />

                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    )}
                </div>

                {/* CATEGORY DISTRIBUTION */}

                <div
                    className="task-card"
                    style={{ display: "block", padding: "22px" }}
                >
                    <h2>Category Distribution</h2>

                    <p style={{
                        color: COLORS.muted,
                        marginBottom: "20px"
                    }}>
                        Tasks grouped by category
                    </p>

                    {totalTasks === 0 ? (
                        <EmptyChart />
                    ) : (
                        <ResponsiveContainer width="100%" height={280}>
                            <BarChart
                                data={categoryData}
                                layout="vertical"
                                margin={{ left: 10, right: 20 }}
                            >
                                <CartesianGrid
                                    stroke={COLORS.grid}
                                    strokeDasharray="3 3"
                                />

                                <XAxis
                                    type="number"
                                    allowDecimals={false}
                                    stroke={COLORS.muted}
                                />

                                <YAxis
                                    type="category"
                                    dataKey="name"
                                    width={85}
                                    stroke={COLORS.muted}
                                />

                                <Tooltip contentStyle={TOOLTIP_STYLE} />

                                <Bar
                                    dataKey="tasks"
                                    name="Tasks"
                                    fill={COLORS.violet}
                                    radius={[0, 6, 6, 0]}
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    )}
                </div>

                {/* PRIORITY DISTRIBUTION */}

                <div
                    className="task-card"
                    style={{ display: "block", padding: "22px" }}
                >
                    <h2>Priority Distribution</h2>

                    <p style={{
                        color: COLORS.muted,
                        marginBottom: "20px"
                    }}>
                        Tasks grouped by priority
                    </p>

                    {totalTasks === 0 ? (
                        <EmptyChart />
                    ) : (
                        <ResponsiveContainer width="100%" height={280}>
                            <BarChart data={priorityData}>
                                <CartesianGrid
                                    stroke={COLORS.grid}
                                    strokeDasharray="3 3"
                                />

                                <XAxis
                                    dataKey="name"
                                    stroke={COLORS.muted}
                                />

                                <YAxis
                                    allowDecimals={false}
                                    stroke={COLORS.muted}
                                />

                                <Tooltip contentStyle={TOOLTIP_STYLE} />

                                <Bar
                                    dataKey="tasks"
                                    name="Tasks"
                                    radius={[6, 6, 0, 0]}
                                >
                                    {priorityData.map(entry => (
                                        <Cell
                                            key={entry.name}
                                            fill={
                                                entry.name === "High"
                                                    ? COLORS.red
                                                    : entry.name === "Medium"
                                                        ? COLORS.gold
                                                        : COLORS.green
                                            }
                                        />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    )}
                </div>

            </section>

            {/* DATA ACCURACY NOTE */}

            <div
                className="task-card"
                style={{ display: "block", padding: "20px" }}
            >
                <h3>Productivity Insights</h3>

                <p style={{ marginTop: "12px" }}>
                    Tasks completed with recorded timestamps:{" "}
                    <strong>{datedCompletions}</strong> / {completedTasks.length}
                </p>

                <p style={{
                    color: COLORS.muted,
                    marginTop: "8px"
                }}>
                    Daily and weekly productivity use completedAt timestamps.
                    Older completed tasks without timestamps are excluded
                    from date-based charts.
                </p>
            </div>

        </div>
    );
}

export default Analytics;
