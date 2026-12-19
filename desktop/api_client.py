
import requests
from config import TASKS_ENDPOINT

def get_tasks():
    try:
        response = requests.get(
            TASKS_ENDPOINT,
            timeout=10
        )

        response.raise_for_status()
        data = response.json()

        # Support either a direct array or { "tasks": [...] }
        if isinstance(data, list):
            return data

        if isinstance(data, dict) and isinstance(data.get("tasks"), list):
            return data["tasks"]

        raise ValueError("Unexpected task API response format")

    except requests.exceptions.RequestException as error:
        print(f"Backend connection error: {error}")
        return None

    except ValueError as error:
        print(f"Invalid API response: {error}")
        return None
    
def get_task_by_id(task_id):
    tasks = get_tasks()

    if tasks is None:
        return None

    for task in tasks:
        if str(task.get("_id")) == str(task_id):
            return task

    return None

