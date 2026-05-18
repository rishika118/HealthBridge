🏥 HealthBridge

A modern full-stack healthcare management platform designed to simplify doctor-patient interactions through appointment booking, medical records management, triage-based prioritization, and video consultation support.

📌 Overview

HealthBridge is a smart healthcare web application developed to improve communication and workflow between patients and doctors. The system allows patients to book appointments, view medical history, request video consultations, and manage their healthcare details online.

Doctors can manage appointments, prioritize patients based on urgency, maintain medical notes, and access patient records efficiently through a dedicated dashboard.

The platform combines usability, security, and modern UI design to create a seamless digital healthcare experience.

✨ Features

👨‍⚕️ Doctor Module

- Doctor registration and login

- Manage appointment slots

- View patient queue by priority

- Add diagnosis and prescriptions

- Maintain medical records

- Send video consultation links

- Access patient history instantly

🧑‍💻 Patient Module

- Patient registration and login

- Book in-person appointments

- Request video consultations

- View appointment status

- Access medical history

- Search previous records

- View prescriptions and diagnosis

🧠 Smart Features

- Triage-based patient prioritization

- Priority classification (High / Medium / Low)

- JWT authentication

- Responsive dashboard UI

- Notification support

- Secure API integration

🛠️ Tech Stack

### Frontend

- React.js

- Axios

- Date-fns

### Backend

- Flask

- Flask JWT Extended

- SQLAlchemy

- Bcrypt

- REST APIs

### Database

- PostgreSQL

🧩 System Architecture

Patient / Doctor
        ↓
React Frontend
        ↓
Flask REST API
        ↓
PostgreSQL Database

📸 Screenshots

🔹 Login Page

![Login Page](screenshots/loginPage.png)

🔹 Patient Dashboard

![Dashboard](screenshots/patientDashboard.png)

🔹 Book Appointment

![Book](screenshots/bookAppointment.png)

🔹 Doctor Dashboard

![Doctor](screenshots/docDashboard.png)

🔹 Patient Queue-Doctor's dashboard

![Doctor](screenshots/docDashboard1.png)

🔹 Medical History Module

![Doctor](screenshots/medicalHistory.png)


🔐 Authentication & Security

- JWT-based authentication

- Password hashing using Bcrypt

- Protected API routes

- Role-based access control

📈 Future Enhancements

- AI symptom prediction

- Online payment integration

- Real-time chat system

- Email/SMS notifications

- Multi-hospital integration

🎯 Project Outcome

HealthBridge successfully streamlines healthcare appointment management by combining scheduling, patient prioritization, digital medical records, and virtual consultation support into a single unified platform.


