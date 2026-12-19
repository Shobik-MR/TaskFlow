const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true
        },

        description: {
            type: String,
            default: ""
        },

        category: {
            type: String,
            enum: ["DSA", "Java", "Project", "Academics", "Personal", "Other"],
            default: "Other"
        },

        priority: {
            type: String,
            enum: ["Low", "Medium", "High"],
            default: "Medium"
        },

        scheduledAt: {
            type: Date,
            required: true
        },

        status: {
            type: String,
            enum: ["pending", "completed", "skipped"],
            default: "pending"
        },

        order: {
            type: Number,
            required: true
        },

        completedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

taskSchema.index({ status: 1, order: 1 });

module.exports = mongoose.model("Task", taskSchema);