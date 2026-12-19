
from winotify import Notification, audio

def show_notification(title, message):
    try:
        toast = Notification(
            app_id="TaskFlow",
            title=title,
            msg=message,
            duration="long"
        )

        toast.set_audio(audio.Default, loop=False)
        toast.show()

        print(f"Notification displayed: {title}")

    except Exception as error:
        print(f"Notification error: {error}")
