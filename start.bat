@echo off
cd /d "%~dp0"
echo Abrindo o EtiquetaJa em http://localhost:3780
start "" http://localhost:3780
node server.js
