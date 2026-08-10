@echo off
echo ===================================================
echo Setting up Python Virtual Environment and Backend
echo ===================================================

cd %~dp0

echo Creating virtual environment (venv)...
python -m venv venv

echo Activating virtual environment and upgrading pip...
call .\venv\Scripts\activate.bat
python -m pip install --upgrade pip

echo Installing dependencies from requirements.txt...
pip install -r requirements.txt

echo Seeding database...
python seed.py

echo Running unit tests...
pytest

echo ===================================================
echo Backend setup complete!
echo ===================================================
