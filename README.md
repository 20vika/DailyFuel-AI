# DailyFuel AI

## Overview

DailyFuel AI is an AI-powered personalized nutrition and meal planning web application developed as an academic diploma project.

The application combines personalized nutritional calculations, artificial intelligence, and progress tracking to help users manage their nutrition and fitness goals.

## Features

- User registration and authentication
- JWT-based authentication
- Secure password hashing
- Personalized calorie and macronutrient calculations
- AI-generated meal plans
- Personalized food preferences
- AI-powered meal replacement
- AI nutrition coach
- Weight and calorie progress tracking
- Water intake and physical activity tracking
- Progress visualization and statistics
- Personal profile management
- Light and dark mode

## Technologies Used

### Frontend

- HTML5
- CSS3
- JavaScript
- Fetch API

### Backend

- Python
- FastAPI
- SQLAlchemy
- Pydantic
- Uvicorn

### Database

- PostgreSQL

### Artificial Intelligence

- OpenAI API

### Authentication and Security

- JSON Web Tokens (JWT)
- Password hashing
- Environment variables
- Protected API endpoints

## Application Architecture

The application follows a client-server architecture.

The frontend communicates with the FastAPI backend through REST API requests. The backend handles application logic, authentication, database operations, and AI integration.

PostgreSQL is used to store user information and progress data.

## Project Structure

```text
DailyFuel/
├── assets/
├── backend/
│   ├── app/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── schemas/
│   │   ├── utils/
│   │   ├── database.py
│   │   └── main.py
│   ├── .env.example
│   └── requirements.txt
├── pages/
├── .gitignore
├── index.html
├── script.js
├── styles.css
└── README.md
```

## Installation and Setup

### Prerequisites

Before running the application, make sure you have:

- Python 3.13
- PostgreSQL
- OpenAI API key
- Git
- Visual Studio Code with Live Server extension

### 1. Clone the repository

```bash
git clone https://github.com/20vika/DailyFuel-AI.git
cd DailyFuel-AI
```

### 2. Navigate to the backend

```bash
cd backend
```

### 3. Create a virtual environment

```bash
python -m venv venv
```

Activate the virtual environment on Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

On Linux or macOS:

```bash
source venv/bin/activate
```

### 4. Install dependencies

```bash
pip install -r requirements.txt
```

### 5. Configure PostgreSQL

Create a PostgreSQL database named `dailyfuel`.

```sql
CREATE DATABASE dailyfuel;
```

### 6. Configure environment variables

Create a `.env` file inside the backend directory using `.env.example` as a template.

```env
DATABASE_URL=postgresql://username:password@localhost:5432/dailyfuel
OPENAI_API_KEY=your_openai_api_key
SECRET_KEY=your_secret_key
```

Replace the placeholder values with your own configuration.

Use a strong, randomly generated secret key.

Never commit your `.env` file or expose your API keys and database credentials.

### 7. Start the backend

```bash
python -m uvicorn app.main:app --reload
```

The backend will be available at:

http://127.0.0.1:8000

Interactive API documentation:

- Swagger UI: http://127.0.0.1:8000/docs
- ReDoc: http://127.0.0.1:8000/redoc

### 8. Start the frontend

Open the main project folder in Visual Studio Code and launch `index.html` using the Live Server extension.

## Learning Outcomes

Through the development of this project, I gained practical experience in:

- Full-stack application development
- Python backend development
- REST API design and integration
- Relational database management
- User authentication and authorization
- AI API integration
- Debugging and technical problem-solving
- Environment-based configuration
- Modular application architecture
- Frontend and backend communication

## Future Improvements

- Automated unit and integration testing
- Enhanced server-side input validation
- Improved authentication security
- Docker containerization
- CI/CD integration
- API rate limiting
- Production deployment

## Project Status

Academic diploma project developed for educational purposes.

The application is a prototype and is not intended to provide professional medical or nutritional advice.

## Author

Developed by Vika Vardanyan.

GitHub: [20vika](https://github.com/20vika)
