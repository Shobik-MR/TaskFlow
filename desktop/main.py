
import time
import logging
import threading

from apscheduler.triggers.interval import IntervalTrigger

from api_client import get_tasks
from reminder_scheduler import scheduler, sync_reminders
from socket_client import connect_socket, sio
from config import SYNC_INTERVAL_SECONDS


logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(levelname)s - %(message)s"
)

sync_lock = threading.Lock()


def sync_with_backend():

    # Prevent simultaneous Socket.IO and periodic synchronization.
    if not sync_lock.acquire(blocking=False):
        print(
            "Synchronization already running. "
            "Skipping duplicate request.",
            flush=True
        )
        return

    try:
        print(
            "\nSyncing tasks with TaskFlow backend...",
            flush=True
        )

        tasks = get_tasks()

        if tasks is None:
            print(
                "Backend unavailable. Existing reminders retained.",
                flush=True
            )
            return

        # Pause scheduled jobs while updating them.
        scheduler.pause()

        try:
            sync_reminders(tasks)

        finally:
            scheduler.resume()

        print(
            f"Synchronization completed. "
            f"Tasks found: {len(tasks)}",
            flush=True
        )

    except Exception:
        logging.exception(
            "Task synchronization failed."
        )

        # Resume only if the scheduler is paused.
        if scheduler.running and scheduler.state == 2:
            scheduler.resume()

    finally:
        sync_lock.release()


def main():

    print("=" * 45)
    print("       TASKFLOW DESKTOP REMINDER")
    print("=" * 45)

    scheduler.start()

    # Initial synchronization.
    sync_with_backend()

    # Periodic synchronization.
    scheduler.add_job(
        sync_with_backend,
        trigger=IntervalTrigger(
            seconds=SYNC_INTERVAL_SECONDS
        ),
        id="backend_sync",
        jobstore="memory",
        replace_existing=True,
        max_instances=1,
        coalesce=True
    )

    # Real-time synchronization through Socket.IO.
    connect_socket(sync_with_backend)

    print("\nTaskFlow Desktop Reminder is running.")
    print("Upcoming alerts enabled.")
    print("Overdue alerts enabled.")
    print("Daily recurring reminders enabled.")
    print("Real-time synchronization enabled.")
    print("Periodic synchronization enabled.")
    print("Press Ctrl+C to stop.")

    try:
        while True:
            time.sleep(1)

    except KeyboardInterrupt:
        print(
            "\nStopping TaskFlow Desktop Reminder...",
            flush=True
        )

    finally:

        if sio.connected:
            sio.disconnect()

        if scheduler.running:
            scheduler.shutdown(wait=False)

        print(
            "TaskFlow Desktop Reminder stopped.",
            flush=True
        )


if __name__ == "__main__":
    main()
