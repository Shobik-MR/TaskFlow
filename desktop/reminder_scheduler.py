
from datetime import date, datetime, time
from zoneinfo import ZoneInfo
from apscheduler.jobstores.memory import MemoryJobStore
from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.jobstores.sqlalchemy import SQLAlchemyJobStore
from apscheduler.triggers.cron import CronTrigger

from config import TIMEZONE, REMINDERS_START_DATE
from notification import show_notification

timezone = ZoneInfo(TIMEZONE)

# Store scheduled jobs permanently in a local SQLite database.
jobstores = {
    "default": SQLAlchemyJobStore(url="sqlite:///taskflow_jobs.sqlite"),
    "memory": MemoryJobStore()
}

scheduler = BackgroundScheduler(
    jobstores=jobstores,
    timezone=timezone
)


def send_task_reminder(task):
    title = task.get("title", "Untitled Task")
    description = task.get("description") or "You have a task to complete."

    show_notification(
        f"TaskFlow: {title}",
        description
    )


def schedule_task(task):
    task_id = str(task["_id"])
    job_id = f"task_{task_id}"

    scheduled_at = datetime.fromisoformat(
        task["scheduledAt"].replace("Z", "+00:00")
    )

    local_time = scheduled_at.astimezone(timezone)

    start_date = date.fromisoformat(REMINDERS_START_DATE)

    start_datetime = datetime.combine(
        start_date,
        time.min,
        tzinfo=timezone
    )

    # Do not recreate an unchanged job every minute.
    existing_job = scheduler.get_job(job_id)

    if existing_job:
        old_task = existing_job.args[0]

        if (
            old_task.get("scheduledAt") == task.get("scheduledAt")
            and old_task.get("title") == task.get("title")
            and old_task.get("description") == task.get("description")
        ):
            return

    trigger = CronTrigger(
        hour=local_time.hour,
        minute=local_time.minute,
        timezone=timezone,
        start_date=start_datetime
    )

    scheduler.add_job(
        send_task_reminder,
        trigger=trigger,
        args=[task],
        id=job_id,
        replace_existing=True,
        misfire_grace_time=None,
        coalesce=True
    )

    print(
        f"Scheduled: {task.get('title')} "
        f"at {local_time.strftime('%H:%M')} every day"
    )


def sync_reminders(tasks):
    if tasks is None:
        print("Backend unavailable. Existing reminders retained.")
        return

    # Include every task, even if its status is completed.
    valid_tasks = [
        task for task in tasks
        if task.get("_id") and task.get("scheduledAt")
    ]

    current_ids = {
        str(task["_id"]) for task in valid_tasks
    }

    # Remove reminders belonging to deleted tasks.
    for job in scheduler.get_jobs():
        if job.id.startswith("task_"):
            task_id = job.id.removeprefix("task_")

            if task_id not in current_ids:
                scheduler.remove_job(job.id)
                print(f"Removed deleted task reminder: {task_id}")

    # Add new tasks and update changed tasks.
    for task in valid_tasks:
        schedule_task(task)
