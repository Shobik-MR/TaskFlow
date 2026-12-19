const { io } = require("socket.io-client");

const socket = io("http://localhost:5000");

socket.on("connect", () => {
    console.log("Connected to TaskFlow server!");

    socket.emit("task:getCurrent");
});

socket.on("task:current", (task) => {
    console.log("\nCurrent Task:");

    if (task) {
        console.log(task.title);
        console.log("Status:", task.status);
    } else {
        console.log("No pending tasks");
    }
});

socket.on("task:created", (task) => {
    console.log("\nNew task received:", task.title);
});

socket.on("task:completed", (task) => {
    console.log("\nCompleted task:", task.title);
});

socket.on("task:next", (task) => {
    console.log(
        "\nNext task:",
        task ? task.title : "No pending tasks"
    );
});

socket.on("task:updated", (task) => {
    console.log("\nUpdated task:", task.title);
});

socket.on("task:deleted", (data) => {
    console.log("\nTask deleted:", data.taskId);
});

socket.on("task:error", (error) => {
    console.error("Socket error:", error.message);
});

socket.on("connect_error", (error) => {
    console.error("Connection error:", error.message);
});