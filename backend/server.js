const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const http = require("http");
const { Server } = require("socket.io");

const connectDB = require("./config/db");
const taskRoutes = require("./routes/taskRoutes");
const initializeSocket = require("./socket/socketHandler");
dotenv.config();

const app = express();

const server = http.createServer(app);

// Middleware
app.use(cors({
    origin: [
        process.env.CLIENT_URL || "http://localhost:5173"
    ]
}));

app.use(express.json());

// Connect database
connectDB();

// API routes
app.get("/", (req, res) => {
    res.send("TaskFlow Backend is running");
});

app.use("/api/tasks", taskRoutes);

// Socket.IO setup
const io = new Server(server, {
    cors: {
        origin: process.env.CLIENT_URL || "http://localhost:5173",
        methods: ["GET", "POST", "PATCH", "DELETE"]
    }
});

initializeSocket(io);

app.set("io", io);

// Make io available to controllers
app.set("io", io);

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
    console.log(`TaskFlow server running on port ${PORT}`);
});