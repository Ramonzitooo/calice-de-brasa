@echo off
title Dark Brazilian Folklore Edition - Servidor Local
cd /d "%~dp0"
echo Iniciando Dark Brazilian Folklore Edition...
node "%~dp0server.mjs" --open
if errorlevel 1 (
  echo.
  echo Nao foi possivel iniciar o servidor. Verifique se o Node.js esta instalado.
  pause
)
