
import socketio

from config import API_BASE_URL

SERVER_URL = API_BASE_URL.replace("/api", "")

sio = socketio.Client(
    reconnection=True,
    reconnection_attempts=0,
    reconnection_delay=2,
    reconnection_delay_max=10
)


def connect_socket(on_task_change):
    @sio.event
    def connect():
        print("Connected to TaskFlow Socket.IO server")

    @sio.event
    def disconnect():
        print("Disconnected from TaskFlow server")

    @sio.on("task:created")
    def task_created(task):
        print("New task received:", task.get("title"))
        on_task_change()

    @sio.on("task:updated")
    def task_updated(task):
        print("Task updated:", task.get("title"))
        on_task_change()

    @sio.on("task:completed")
    def task_completed(task):
        print("Task completed:", task.get("title"))
        on_task_change()

    @sio.on("task:deleted")
    def task_deleted(data):
        print("Task deleted:", data.get("taskId"))
        on_task_change()

    try:
        sio.connect(SERVER_URL)
    except Exception as error:
        print("Socket connection failed:", error)

    return sio
