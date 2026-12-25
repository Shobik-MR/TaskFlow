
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
# CONFIGURATION
# ==========================================

timezone = ZoneInfo(TIMEZONE)

UPCOMING_MINUTES = 15
OVERDUE_DELAY_MINUTES = 1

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
# GENERAL HELPERS
# ==========================================

def get_task_title(task):
    return task.get("title") or "Untitled Task"


def get_task_description(task):
    return (
        task.get("description")
        or "You have a task to complete."
    )


def is_pending(task):
    return task.get("status", "pending") == "pending"


def notification_marker(_scheduled_key=None):
    """
    Persistent marker jobs use this function.
    They are scheduled far into the future and
    exist only to remember that an alert was sent.
    """
    pass

def parse_scheduled_time(task):
    scheduled_at = task.get("scheduledAt")

    if not scheduled_at:
        raise ValueError("Task has no scheduledAt value")

    if isinstance(scheduled_at, datetime):
        parsed = scheduled_at
    else:
        parsed = datetime.fromisoformat(
            str(scheduled_at).replace("Z", "+00:00")
        )

    # Treat naive timestamps as local application time.
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone)

    return parsed.astimezone(timezone)


def remove_job_if_exists(job_id, store_name="default"):
    if scheduler.get_job(job_id, jobstore=store_name):
        scheduler.remove_job(
            job_id,
            jobstore=store_name
        )


# ==========================================
# EXISTING DAILY REMINDER
# ==========================================

def send_task_reminder(task):
    title = get_task_title(task)
    description = get_task_description(task)

    show_notification(
        f"TaskFlow: {title}",
        description
    )


def send_daily_reminder(task):
    send_task_reminder(task)


# ==========================================
# UPCOMING AND OVERDUE ALERTS
# ==========================================

def get_alert_job_id(task_id, alert_type):
    return f"task_{task_id}_{alert_type}"


def get_marker_job_id(task_id, alert_type):
    return f"task_{task_id}_{alert_type}_sent"


def mark_alert_as_sent(task, alert_type, scheduled_key):
    """
    Save a persistent marker after a successful notification.

    The marker survives application restarts and prevents
    the same alert from being scheduled repeatedly.
    """

    task_id = str(task["_id"])
    marker_id = get_marker_job_id(task_id, alert_type)

    marker_run_time = (
        datetime.now(timezone) + timedelta(days=3650)
    )

    scheduler.add_job(
        notification_marker,
        trigger=DateTrigger(
            run_date=marker_run_time,
            timezone=timezone
        ),
        id=marker_id,
        args=[scheduled_key],
        jobstore="default",
        replace_existing=True
    )


def send_upcoming_reminder(task):
    title = get_task_title(task)

    success = show_notification(
        f"TaskFlow: Upcoming - {title}",
        f"This task is scheduled in {UPCOMING_MINUTES} minutes."
    )

    if success:
        scheduled_key = parse_scheduled_time(task).isoformat()

        mark_alert_as_sent(
            task,
            "upcoming",
            scheduled_key
        )


def send_overdue_reminder(task):
    title = get_task_title(task)

    success = show_notification(
        f"TaskFlow: Overdue - {title}",
        "This task is still pending after its scheduled time."
    )

    if success:
        scheduled_key = parse_scheduled_time(task).isoformat()

        mark_alert_as_sent(
            task,
            "overdue",
            scheduled_key
        )


def ensure_alert_job(task, alert_type, trigger_time, scheduled_key):
    """
    Schedule an upcoming or overdue alert.

    A persistent marker prevents duplicate alerts after
    the original one-shot job has executed.
    """

    task_id = str(task["_id"])

    alert_job_id = get_alert_job_id(
        task_id,
        alert_type
    )

    marker_job_id = get_marker_job_id(
        task_id,
        alert_type
    )

    now = datetime.now(timezone)

    # Check whether this alert was already sent.
    marker_job = scheduler.get_job(
        marker_job_id,
        jobstore="default"
    )

    if marker_job:
        marker_schedule = (
            marker_job.args[0]
            if marker_job.args
            else None
        )

        if marker_schedule == scheduled_key:
            remove_job_if_exists(alert_job_id)
            return

        # The task was rescheduled.
        remove_job_if_exists(marker_job_id)

    # Check whether the alert is already scheduled.
    existing_job = scheduler.get_job(
        alert_job_id,
        jobstore="default"
    )

    if existing_job and existing_job.args:
        old_task = existing_job.args[0]

        try:
            old_schedule = parse_scheduled_time(
                old_task
            ).isoformat()
        except (TypeError, ValueError):
            old_schedule = None

        if (
            old_schedule == scheduled_key
            and old_task.get("title") == task.get("title")
            and old_task.get("description") == task.get("description")
        ):
            return

        remove_job_if_exists(alert_job_id)

    # If the alert time has passed but the task is
    # still eligible, send the alert shortly after sync.
    actual_run_time = trigger_time

    if actual_run_time <= now:
        actual_run_time = now + timedelta(seconds=2)

    alert_function = (
        send_upcoming_reminder
        if alert_type == "upcoming"
        else send_overdue_reminder
    )

    scheduler.add_job(
        alert_function,
        trigger=DateTrigger(
            run_date=actual_run_time,
            timezone=timezone
        ),
        args=[task],
        id=alert_job_id,
        jobstore="default",
        replace_existing=True,
        misfire_grace_time=300
    )

    print(
        f"{alert_type.capitalize()} alert scheduled "
        f"for task: {get_task_title(task)}",
        flush=True
    )


def remove_pending_alert_jobs(task_id):
    """
    Remove alerts when a task is completed.

    Daily reminders are deliberately not removed.
    """

    for alert_type in ["upcoming", "overdue"]:
        alert_job_id = get_alert_job_id(
            task_id,
            alert_type
        )

        remove_job_if_exists(alert_job_id)


def synchronize_task_alerts(task):
    task_id = str(task["_id"])

    try:
        local_time = parse_scheduled_time(task)
    except (TypeError, ValueError) as error:
        print(
            f"Cannot schedule alerts for {task_id}: {error}",
            flush=True
        )
        return

    # Completed tasks retain daily reminders,
    # but do not receive pending-task alerts.
    if not is_pending(task):
        remove_pending_alert_jobs(task_id)
        return

    now = datetime.now(timezone)
    scheduled_key = local_time.isoformat()

    upcoming_time = (
        local_time - timedelta(minutes=UPCOMING_MINUTES)
    )

    overdue_time = (
        local_time + timedelta(minutes=OVERDUE_DELAY_MINUTES)
    )

    # Upcoming alert is only relevant before the task is due.
    if now < local_time:
        ensure_alert_job(
            task,
            "upcoming",
            upcoming_time,
            scheduled_key
        )
    else:
        remove_job_if_exists(
            get_alert_job_id(task_id, "upcoming")
        )

    # Overdue alert is scheduled one minute after the due time.
    ensure_alert_job(
        task,
        "overdue",
        overdue_time,
        scheduled_key
    )


# ==========================================
# SCHEDULE DAILY REMINDERS
# ==========================================

def schedule_task(task):

    task_id = str(task["_id"])

    first_job_id = f"task_{task_id}_first"
    daily_job_id = f"task_{task_id}_daily"

    try:
        local_time = parse_scheduled_time(task)
    except (TypeError, ValueError) as error:
        print(
            f"Invalid schedule for task {task_id}: {error}",
            flush=True
        )
        return

    now = datetime.now(timezone)

    existing_daily_job = scheduler.get_job(
        daily_job_id,
        jobstore="default"
    )

    daily_schedule_unchanged = False

    if existing_daily_job and existing_daily_job.args:

        old_task = existing_daily_job.args[0]

        try:
            old_schedule = parse_scheduled_time(
                old_task
            )
        except (TypeError, ValueError):
            old_schedule = None

        daily_schedule_unchanged = (
            old_schedule == local_time
            and old_task.get("title") == task.get("title")
            and old_task.get("description") == task.get("description")
        )

    # Rebuild daily jobs only when the task's schedule
    # or notification details have changed.
    if not daily_schedule_unchanged:

        remove_job_if_exists(first_job_id)
        remove_job_if_exists(daily_job_id)

        first_run = local_time

        # If today's scheduled time has passed,
        # the first reminder will occur tomorrow.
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

        # First scheduled reminder.
        scheduler.add_job(
            send_task_reminder,
            trigger=DateTrigger(
                run_date=first_run,
                timezone=timezone
            ),
            args=[task],
            id=first_job_id,
            jobstore="default",
            replace_existing=True,
            misfire_grace_time=60
        )

        # Daily recurring reminder.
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
            jobstore="default",
            replace_existing=True,
            misfire_grace_time=60
        )

        print(
            f"Daily reminder scheduled: {get_task_title(task)} "
            f"at {local_time.strftime('%H:%M:%S')}",
            flush=True
        )

        print(
            f"First daily reminder: {first_run}",
            flush=True
        )

    # Keep daily reminders independent from upcoming
    # and overdue alert scheduling.
    synchronize_task_alerts(task)


# ==========================================
# REMOVE DELETED TASK REMINDERS
# ==========================================

def remove_deleted_task_reminders(current_ids):

    current_ids = {
        str(task_id)
        for task_id in current_ids
    }

    job_store_names = ["default", "memory"]

    suffixes = [
        "_first",
        "_daily",
        "_upcoming",
        "_overdue",
        "_upcoming_sent",
        "_overdue_sent"
    ]

    deleted_task_ids = set()

    for store_name in job_store_names:

        for job in scheduler.get_jobs(
            jobstore=store_name
        ):

            if not job.id.startswith("task_"):
                continue

            matched_suffix = next(
                (
                    suffix
                    for suffix in suffixes
                    if job.id.endswith(suffix)
                ),
                None
            )

            if not matched_suffix:
                continue

            task_id = job.id[
                len("task_"):-len(matched_suffix)
            ]

            if task_id not in current_ids:
                deleted_task_ids.add(task_id)

    # Remove every reminder and alert belonging
    # to tasks deleted from the backend.
    for task_id in deleted_task_ids:

        for store_name in job_store_names:

            for suffix in suffixes:

                job_id = f"task_{task_id}{suffix}"

                remove_job_if_exists(
                    job_id,
                    store_name
                )

        print(
            f"Removed deleted task jobs: {task_id}",
            flush=True
        )


# ==========================================
# SYNCHRONIZE WITH BACKEND
# ==========================================

def sync_reminders(tasks):

    if tasks is None:
        print(
            "Backend unavailable. Existing reminders retained.",
            flush=True
        )
        return

    valid_tasks = [
        task
        for task in tasks
        if (
            isinstance(task, dict)
            and task.get("_id")
            and task.get("scheduledAt")
        )
    ]

    current_ids = {
        str(task["_id"])
        for task in valid_tasks
    }

    # Schedule both pending and completed tasks.
    # Completed tasks still receive daily reminders.
    for task in valid_tasks:

        try:
            schedule_task(task)

        except Exception as error:
            print(
                f"Unable to schedule task "
                f"{task.get('_id')}: {error}",
                flush=True
            )

    # Remove all jobs for tasks deleted from backend.
    remove_deleted_task_reminders(current_ids)

    print(
        f"Reminder synchronization complete. "
        f"Tasks checked: {len(valid_tasks)}",
        flush=True
    )
