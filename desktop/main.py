
import time
import threading

from apscheduler.triggers.interval import IntervalTrigger

from api_client import get_tasks
from reminder_scheduler import scheduler, sync_reminders
from socket_client import connect_socket
from config import SYNC_INTERVAL_SECONDS


def sync_with_backend():
    print("\nSyncing tasks with TaskFlow backend...")

    tasks = get_tasks()

    if tasks is None:
        print("Backend unavailable. Existing reminders retained.")
        return

    sync_reminders(tasks)

    print(f"Synchronization completed. Tasks found: {len(tasks)}")


def main():
    print("=" * 45)
    print("       TASKFLOW DESKTOP REMINDER")
    print("=" * 45)

    scheduler.start()

    # Initial synchronization
    sync_with_backend()

    # Periodic fallback synchronization
    scheduler.add_job(
        sync_with_backend,
        trigger=IntervalTrigger(seconds=SYNC_INTERVAL_SECONDS),
        id="backend_sync",
        jobstore="memory",
        replace_existing=True
    )

    # Real-time synchronization
    connect_socket(sync_with_backend)

    print("\nTaskFlow Desktop Reminder is running.")
    print("Real-time synchronization enabled.")
    print("Press Ctrl+C to stop.")

    try:
        while True:
            time.sleep(1)

    except KeyboardInterrupt:
        print("\nStopping TaskFlow Desktop Reminder...")

        from socket_client import sio

        if sio.connected:
            sio.disconnect()

        scheduler.shutdown(wait=False)


if __name__ == "__main__":
    main()
