@echo off
echo Starting FaceTrack Locally...

echo Installing Python dependencies for AI Service...
cd ai-service
py -m venv venv
call venv\Scripts\activate.bat
pip install -r requirements.txt

echo Starting AI Service...
start "AI Service" cmd /k "call venv\Scripts\activate.bat && uvicorn main:app --host 0.0.0.0 --port 8000"
cd ..

echo Starting Spring Boot Backend...
cd backend
start "Spring Boot Backend" cmd /k "mvn spring-boot:run"
cd ..

echo Starting React Frontend...
cd frontend
if not exist "node_modules\" (
    echo Installing React dependencies...
    call npm install
)
start "React Frontend" cmd /k "npm run dev"
cd ..

echo All services are starting up in new windows!
pause
