@echo off
echo ========================================
echo   AI 数据洞察平台 - 启动脚本
echo ========================================
echo.

echo [1/3] 启动后端服务 (FastAPI)...
start "AI-Backend" cmd /k "cd /d %~dp0backend && python main.py"

echo [2/3] 启动用户端前端 (Vite :3000)...
timeout /t 3 /nobreak >nul
start "AI-UserFrontend" cmd /k "cd /d %~dp0frontend && npx vite --host"

echo [3/3] 启动管理后台前端 (Vite :3001)...
start "AI-AdminFrontend" cmd /k "cd /d %~dp0frontend-admin && npx vite --host"

echo.
echo ========================================
echo   服务启动完成！
echo   用户端前端: http://localhost:3000
echo   管理后台:   http://localhost:3001
echo   后端:       http://localhost:8001
echo   API文档:    http://localhost:8001/docs
echo ========================================
pause
