
from datetime import datetime, time, timedelta
from zoneinfo import ZoneInfo

from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.jobstores.sqlalchemy import SQLAlchemyJobStore
from apscheduler.jobstores.memory import MemoryJobStore
from apscheduler.triggers.date import DateTrigger
from apscheduler.triggers.cron import CronTrigger

from config import TIMEZONE
from notification import show_notification


# ==========================================
# TIMEZONE CONFIGURATION
# ==========================================

timezone = ZoneInfo(TIMEZONE)


# ==========================================
# SCHEDULER CONFIGURATION
# ==========================================

jobstores = {
    "default": SQLAlchemyJobStore(
        url="sqlite:///taskflow_jobs.sqlite"
    ),
    "memory": MemoryJobStore()
}

scheduler = BackgroundScheduler(
    jobstores=jobstores,
    timezone=timezone
)


# ==========================================
# NOTIFICATION FUNCTIONS
# ==========================================

def send_task_reminder(task):
    title = task.get("title", "Untitled Task")
    description = (
        task.get("description")
        or "You have a task to complete."
    )

    show_notification(
        f"TaskFlow: {title}",
        description
    )


def send_daily_reminder(task):
    send_task_reminder(task)


# ==========================================
# SCHEDULE A TASK
# ==========================================

def schedule_task(task):

    task_id = str(task["_id"])

    first_job_id = f"task_{task_id}_first"
    daily_job_id = f"task_{task_id}_daily"

    scheduled_at = datetime.fromisoformat(
        task["scheduledAt"].replace("Z", "+00:00")
    )

    local_time = scheduled_at.astimezone(timezone)
    now = datetime.now(timezone)

    # Check whether an existing daily reminder
    # already contains the same task details.
    existing_daily_job = scheduler.get_job(daily_job_id)

    if existing_daily_job:

        old_task = existing_daily_job.args[0]

        if (
            old_task.get("scheduledAt") == task.get("scheduledAt")
            and old_task.get("title") == task.get("title")
            and old_task.get("description") == task.get("description")
        ):
            return

    # Remove previous reminder jobs if task details changed.
    for job_id in [first_job_id, daily_job_id]:

        if scheduler.get_job(job_id):
            scheduler.remove_job(job_id)

    # Calculate the first notification time.
    first_run = local_time

    # If the scheduled time has passed,
    # schedule the first notification for tomorrow.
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

    # --------------------------------------
    # FIRST NOTIFICATION
    # --------------------------------------

    scheduler.add_job(
        send_task_reminder,
        trigger=DateTrigger(
            run_date=first_run,
            timezone=timezone
        ),
        args=[task],
        id=first_job_id,
        replace_existing=True,
        misfire_grace_time=60
    )

    # --------------------------------------
    # DAILY RECURRING NOTIFICATION
    # --------------------------------------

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
        id=daily_job_id,
        replace_existing=True,
        misfire_grace_time=60
    )

    print(
        f"Scheduled: {task.get('title')} "
        f"at {local_time.strftime('%H:%M:%S')} every day"
    )

    print(f"First notification: {first_run}")


# ==========================================
# SYNCHRONIZE REMINDERS WITH BACKEND
# ==========================================

def sync_reminders(tasks):

    if tasks is None:
        print("Backend unavailable. Existing reminders retained.")
        return

    # Include both pending and completed tasks.
    # Reminders stop only when a task is deleted.
    valid_tasks = [
        task
        for task in tasks
        if task.get("_id") and task.get("scheduledAt")
    ]

    current_ids = {
        str(task["_id"])
        for task in valid_tasks
    }

    # --------------------------------------
    # REMOVE DELETED TASK REMINDERS
    # --------------------------------------
    # --------------------------------------
    # REMOVE DELETED TASK REMINDERS
    # --------------------------------------

    deleted_task_ids = set()

# Check both persistent and memory job stores.
job_store_names = ["default", "memory"]

for store_name in job_store_names:

    for job in scheduler.get_jobs(jobstore=store_name):

        if not job.id.startswith("task_"):
            continue

        if job.id.endswith("_first"):
            task_id = job.id[len("task_"):-len("_first")]

        elif job.id.endswith("_daily"):
            task_id = job.id[len("task_"):-len("_daily")]

        else:
            continue

        if task_id not in current_ids:
            deleted_task_ids.add(task_id)


# Remove every matching job from both stores.
for task_id in deleted_task_ids:

    removed = False

    for store_name in job_store_names:

        for suffix in ["_first", "_daily"]:

            job_id = f"task_{task_id}{suffix}"

            if scheduler.get_job(
                job_id,
                jobstore=store_name
            ):
                scheduler.remove_job(
                    job_id,
                    jobstore=store_name
                )
                removed = True

    if removed:
        print(f"Removed deleted task reminder: {task_id}")