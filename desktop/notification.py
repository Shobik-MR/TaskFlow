
from winotify import Notification, audio


def show_notification(title, message):

    try:
        toast = Notification(
            app_id="TaskFlow",
            title=str(title)[:250],
            msg=str(message)[:500],
            duration="long"
        )

        toast.set_audio(audio.Default, loop=False)
        toast.show()

        print(
            f"Notification displayed: {title}",
            flush=True
        )

        return True

    except Exception as error:

        print(
            f"Notification error: {error}",
            flush=True
        )

        return False
