const initializeSocket = (io) => {

    io.on("connection", (socket) => {

        console.log("Client connected:", socket.id);

        // Client requests current task
        socket.on("task:getCurrent", async () => {
            try {
                const Task = require("../models/Task");

                const nextTask = await Task.findOne({
                    status: "pending"
                }).sort({ order: 1 });

                socket.emit("task:current", nextTask);

            } catch (error) {
                socket.emit("task:error", {
                    message: error.message
                });
            }
        });

        socket.on("disconnect", () => {
            console.log("Client disconnected:", socket.id);
        });

    });

};

module.exports = initializeSocket;