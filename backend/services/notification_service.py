from datetime import datetime, timedelta
from app import db
from models import Notification, NotificationType, Appointment, AppointmentStatus, TimeSlot


def create_notification(user_id, title, message, notif_type=NotificationType.GENERAL):
    notif = Notification(
        user_id=user_id,
        title=title,
        message=message,
        type=notif_type
    )
    db.session.add(notif)
    return notif


def send_appointment_reminders(app):
    with app.app_context():
        now = datetime.utcnow()
        reminder_window_start = now + timedelta(minutes=30)
        reminder_window_end   = now + timedelta(minutes=90)

        upcoming = Appointment.query.join(TimeSlot).filter(
            Appointment.status == AppointmentStatus.CONFIRMED,
            TimeSlot.start_time >= reminder_window_start,
            TimeSlot.start_time <= reminder_window_end
        ).all()

        for appt in upcoming:
            existing = Notification.query.filter(
                Notification.user_id == appt.patient.user_id,
                Notification.type == NotificationType.REMINDER,
                Notification.message.contains(str(appt.id))
            ).first()

            if not existing:
                create_notification(
                    user_id=appt.patient.user_id,
                    title="Upcoming Appointment Reminder",
                    message=f"Reminder: You have an appointment (#{appt.id}) in ~1 hour.",
                    notif_type=NotificationType.REMINDER
                )

        if upcoming:
            db.session.commit()


def setup_scheduler(app):
    from apscheduler.schedulers.background import BackgroundScheduler
    scheduler = BackgroundScheduler()
    scheduler.add_job(
        func=send_appointment_reminders,
        args=[app],
        trigger='interval',
        minutes=15,
        id='appointment_reminders',
        replace_existing=True
    )
    scheduler.start()
    return scheduler