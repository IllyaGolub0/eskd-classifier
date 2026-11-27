@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Запуск локального сервера Класифікатора ЄСКД...
node serve.mjs --open
pause
