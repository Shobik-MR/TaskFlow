
from datetime import date, datetime, time, timedelta
from zoneinfo import ZoneInfo

from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.jobstores.sqlalchemy import SQLAlchemyJobStore
from apscheduler.jobstores.memory import MemoryJobStore
from apscheduler.triggers.date import DateTrigger
from apscheduler.triggers.cron import CronTrigger

from config import TIMEZONE
from notification import show_notification

timezone = ZoneInfo(TIMEZONE)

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


def send_daily_reminder(task):
    send_task_reminder(task)


def schedule_task(task):
    task_id = str(task["_id"])
    job_id = f"task_{task_id}"

    scheduled_at = datetime.fromisoformat(
        task["scheduledAt"].replace("Z", "+00:00")
    )

    local_time = scheduled_at.astimezone(timezone)
    now = datetime.now(timezone)

    # Avoid unnecessary rescheduling when task details are unchanged.
    existing_job = scheduler.get_job(job_id)

    if existing_job:
        old_task = existing_job.args[0]

        if (
            old_task.get("scheduledAt") == task.get("scheduledAt")
            and old_task.get("title") == task.get("title")
            and old_task.get("description") == task.get("description")
        ):
            return

    # Remove the old job before creating the replacement.
    if existing_job:
        scheduler.remove_job(job_id)

    # First notification: exact scheduled date and time.
    first_run = local_time

    # If the scheduled time has already passed, start tomorrow.
    if first_run <= now:
        first_run = datetime.combine(
            now.date() + timedelta(days=1),
            time(
                local_time.hour,
                local_time.minute,
                local_time.second
            ),
            tzinfo=timezone
        )

    scheduler.add_job(
        send_task_reminder,
        trigger=DateTrigger(
            run_date=first_run,
            timezone=timezone
        ),
        args=[task],
        id=f"{job_id}_first",
        replace_existing=True,
        misfire_grace_time=60
    )

    # Subsequent notifications: daily at the same local time.
    scheduler.add_job(
        send_daily_reminder,
        trigger=CronTrigger(
            hour=local_time.hour,
            minute=local_time.minute,
            second=local_time.second,
            timezone=timezone,
            start_date=first_run + timedelta(days=1)
        ),
        args=[task],
        id=f"{job_id}_daily",
        replace_existing=True,
        misfire_grace_time=60
    )

    print(
        f"Scheduled: {task.get('title')} "
        f"at {local_time.strftime('%H:%M:%S')} every day"
    )

    print(f"First notification: {first_run}")


def sync_reminders(tasks):
    if tasks is None:
        print("Backend unavailable. Existing reminders retained.")
        return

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

            task_id = job.id.split("_")[1]

            if task_id not in current_ids:
                scheduler.remove_job(job.id)
                print(f"Removed deleted task reminder: {task_id}")

    # Schedule or update reminders.
    for task in valid_tasks:
        schedule_task(task)
