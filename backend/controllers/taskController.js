
const Task = require("../models/Task");

// Create a new task
exports.createTask = async (req, res) => {
    try {
        const {
            title,
            description,
            category,
            priority,
            scheduledAt
        } = req.body;

        if (!title || !scheduledAt) {
            return res.status(400).json({
                message: "Title and scheduled time are required"
            });
        }

        const scheduledDate = new Date(scheduledAt);

        if (Number.isNaN(scheduledDate.getTime())) {
            return res.status(400).json({
                message: "Invalid scheduled date"
            });
        }

        const lastTask = await Task.findOne().sort({ order: -1 });
        const nextOrder = lastTask ? lastTask.order + 1 : 1;

        const task = await Task.create({
            title,
            description,
            category,
            priority,
            scheduledAt: scheduledDate,
            order: nextOrder
        });

        const io = req.app.get("io");
        io.emit("task:created", task);

        res.status(201).json({
            message: "Task created successfully",
            task
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};


// Get all tasks
exports.getTasks = async (req, res) => {
    try {
        const tasks = await Task.find().sort({ order: 1 });
        res.status(200).json(tasks);

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};


// Get next pending task
exports.getNextTask = async (req, res) => {
    try {
        const task = await Task.findOne({
            status: "pending"
        }).sort({ order: 1 });

        res.status(200).json({
            message: task
                ? "Next task retrieved successfully"
                : "No pending tasks",
            task
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};


// Complete a task
exports.completeTask = async (req, res) => {
    try {
        const task = await Task.findById(req.params.id);

        if (!task) {
            return res.status(404).json({
                message: "Task not found"
            });
        }

        if (task.status === "completed") {
            return res.status(400).json({
                message: "Task is already completed"
            });
        }

        task.status = "completed";
        task.completedAt = new Date();

        await task.save();

        const nextTask = await Task.findOne({
            status: "pending"
        }).sort({ order: 1 });

        const io = req.app.get("io");

        io.emit("task:completed", task);
        io.emit("task:next", nextTask);

        res.status(200).json({
            message: "Task completed successfully",
            completedTask: task,
            nextTask
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};


// Update a task
exports.updateTask = async (req, res) => {
    try {
        const allowedFields = [
            "title",
            "description",
            "category",
            "priority",
            "scheduledAt",
            "order"
        ];

        const updates = {};

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        const task = await Task.findByIdAndUpdate(
            req.params.id,
            updates,
            {
                new: true,
                runValidators: true
            }
        );

        if (!task) {
            return res.status(404).json({
                message: "Task not found"
            });
        }

        const io = req.app.get("io");
        io.emit("task:updated", task);

        res.status(200).json({
            message: "Task updated successfully",
            task
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};


// Delete a task
exports.deleteTask = async (req, res) => {
    try {
        const task = await Task.findByIdAndDelete(req.params.id);

        if (!task) {
            return res.status(404).json({
                message: "Task not found"
            });
        }

        const nextTask = await Task.findOne({
            status: "pending"
        }).sort({ order: 1 });

        const io = req.app.get("io");

        io.emit("task:deleted", {
            taskId: task._id,
            nextTask
        });

        res.status(200).json({
            message: "Task deleted successfully",
            nextTask
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
