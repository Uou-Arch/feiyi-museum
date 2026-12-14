@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ==========================================
echo   非遗数字馆 · 后端启动
echo ==========================================

rem 1. 检查 3306 是否在监听
netstat -ano | findstr ":3306" | findstr LISTENING >nul
if errorlevel 1 (
  echo [1/2] MySQL 未运行，正在启动...
  start "" "C:\Program Files\MySQL\MySQL Server 8.4\bin\mysqld.exe" --defaults-file="C:\Users\ASUS\mysql\my.ini"
  timeout /t 6 >nul
) else (
  echo [1/2] MySQL 已在运行
)

rem 2. 启动后端
echo [2/2] 启动 Express： http://localhost:3000/api/v1
echo      健康检查：      http://localhost:3000/health
echo      停止服务：      Ctrl + C
echo.
npm start
