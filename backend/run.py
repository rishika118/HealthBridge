from app import create_app, db
from services.notification_service import setup_scheduler

app = create_app()

with app.app_context():
    db.create_all()
    print("Database tables created")

scheduler = setup_scheduler(app)
print("Notification scheduler started")

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)