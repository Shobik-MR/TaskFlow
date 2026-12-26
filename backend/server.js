
const path = require("path");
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

// ==========================================
// CORS CONFIGURATION
// ==========================================

const allowedOrigins = [
    "http://localhost:5173", // Vite development
    "http://localhost:5000", // Production frontend
    "http://127.0.0.1:5173",
    "http://127.0.0.1:5000"
];

if (process.env.CLIENT_URL) {
    allowedOrigins.push(process.env.CLIENT_URL);
}

app.use(cors({
    origin: allowedOrigins,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    credentials: true
}));

// ==========================================
// MIDDLEWARE
// ==========================================

app.use(express.json());

// ==========================================
// DATABASE CONNECTION
// ==========================================

connectDB();

// ==========================================
// API ROUTES
// ==========================================

app.use("/api/tasks", taskRoutes);

// ==========================================
// SOCKET.IO CONFIGURATION
// ==========================================

const io = new Server(server, {
    cors: {
        origin: allowedOrigins,
        methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
        credentials: true
    }
});

initializeSocket(io);

// Make Socket.IO available to controllers
app.set("io", io);

// ==========================================
// REACT PRODUCTION BUILD
// ==========================================

const frontendPath = path.join(__dirname, "../frontend/dist");

// Serve React static files
app.use(express.static(frontendPath));

// React application fallback
app.use((req, res, next) => {

    // Do not redirect unknown API requests to React
    if (
        req.method !== "GET" ||
        req.path.startsWith("/api/")
    ) {
        return next();
    }

    res.sendFile(
        path.join(frontendPath, "index.html"),
        (error) => {
            if (error) {
                console.error("Frontend loading error:", error.message);

                if (!res.headersSent) {
                    res.status(500).send(
                        "Frontend build not found. Run npm run build in the frontend folder."
                    );
                }
            }
        }
    );
});

/// ==========================================
// SERVER START
// ==========================================

const PORT = process.env.PORT || 5000;

server.listen(PORT, "0.0.0.0", () => {
    console.log("==================================");
    console.log("       TASKFLOW SERVER");
    console.log("==================================");
    console.log(`Backend running on port ${PORT}`);
    console.log(`Frontend: http://localhost:${PORT}`);
    console.log("Socket.IO initialized");
});