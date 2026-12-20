# TaskFlow – Task Management & Desktop Reminder System

TaskFlow is a full-stack task management application with a Windows desktop reminder system. It allows users to manage tasks through a web dashboard while receiving desktop notifications for scheduled tasks.

## Features

### Task Management
- Create new tasks.
- Edit existing tasks.
- Delete tasks.
- Mark tasks as completed.
- Organize tasks using categories.
- Set task priorities.
- Schedule tasks with date and time.

### Desktop Reminder System
- Windows desktop notifications.
- Daily recurring reminders at the scheduled time.
- Automatic synchronization with the backend.
- Real-time task synchronization using Socket.IO.
- Automatic removal of reminders when tasks are deleted.
- Persistent scheduler storage using SQLite.

### Web Application
- React-based dashboard.
- REST API integration.
- Real-time updates using Socket.IO.
- MongoDB Atlas data persistence.

## Technology Stack

| Component | Technologies |
|---|---|
| Frontend | React, Vite, JavaScript |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas |
| Real-time communication | Socket.IO |
| Desktop application | Python |
| Scheduler | APScheduler |
| Local scheduler storage | SQLite |
| Desktop packaging | PyInstaller |

## Project Structure

```text
TaskFlow/
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   ├── socket/
│   ├── server.js
│   ├── package.json
│   └── .env
│
├── frontend/
│   ├── public/
│   ├── src/
│   ├── package.json
│   └── vite.config.js
│
├── desktop/
│   ├── main.py
│   ├── reminder_scheduler.py
│   ├── notification.py
│   ├── api_client.py
│   ├── socket_client.py
│   ├── config.py
│   ├── requirements.txt
│   └── TaskFlow.spec
│
├── docs/
├── installer/
├── .gitignore
├── start-taskflow.bat
└── README.md
```

## Prerequisites

Install the following:

- Node.js and npm
- Python 3.11
- MongoDB Atlas account
- Git

## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/Shobik-MR/TaskFlow.git
cd TaskFlow
```

### 2. Configure the backend

```bash
cd backend
npm install
```

Create a `.env` file inside the `backend` folder:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
CLIENT_URL=http://localhost:5173
```

Replace the MongoDB connection string with your own credentials. Never commit this file to GitHub.

### 3. Configure the frontend

Open another terminal:

```bash
cd frontend
npm install
npm run build
```

The production frontend is generated in `frontend/dist`.

The backend serves this production build.

### 4. Configure the desktop application

Open another terminal:

```powershell
cd desktop
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

To run the desktop application from source:

```powershell
python main.py
```

### 5. Build the Windows executable

From the desktop directory:

```powershell
python -m pip install pyinstaller
python -m PyInstaller --clean --noconfirm TaskFlow.spec
```

The generated executable is available at:

```text
desktop/dist/TaskFlow.exe
```

## Running TaskFlow

After installing dependencies, configuring the backend environment, and building the frontend:

Run the root startup script:

```powershell
.\start-taskflow.bat
```

The script starts the backend if it is not already running, waits for it to become available, and launches the desktop reminder application.

Open the web application:

```text
http://localhost:5000
```

## Application Architecture

```text
             React Frontend
                   |
                   | HTTP / Socket.IO
                   |
             Express Backend
                   |
                   | Mongoose
                   |
               MongoDB Atlas
                   |
                   | REST API / Socket.IO
                   |
          Python Desktop Application
                   |
             APScheduler
                   |
          Windows Notifications
```

The web application communicates with the backend through REST APIs and Socket.IO. The desktop application retrieves tasks from the backend and schedules notifications locally.

## Reminder Workflow

1. A task is created through the web dashboard.
2. The backend stores the task in MongoDB.
3. The desktop application synchronizes tasks with the backend.
4. APScheduler schedules the notification.
5. The desktop application displays a Windows notification at the scheduled time.
6. Daily reminders continue until the task is deleted.

## Important Notes

- The backend requires a valid MongoDB connection.
- The production frontend must be built before using the root startup script.
- The desktop reminder application requires Windows.
- The SQLite database stores local scheduler information.
- Do not commit `.env`, credentials, or local database files.

## Future Enhancements

- Public backend deployment.
- Windows installer distribution.
- User authentication and task ownership.
- Cross-device notification support.
- Improved analytics and productivity reports.

## Author

**Shobik M R**

GitHub: https://github.com/Shobik-MR

LinkedIn: https://linkedin.com/in/shobik-m-r
