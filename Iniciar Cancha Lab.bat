@echo off
setlocal
cd /d "%~dp0"
py -3 -c "import sys; sys.exit(sys.version_info < (3,10))" >nul 2>&1
if not errorlevel 1 (
    py -3 app.py --abrir
    goto fin
)
python -c "import sys; sys.exit(sys.version_info < (3,10))" >nul 2>&1
if not errorlevel 1 (
    python app.py --abrir
    goto fin
)
echo Instala Python 3.10 o posterior desde https://www.python.org/downloads/
echo Despues vuelve a abrir este archivo.
:fin
pause
