@echo off
cd /d "%~dp0"

start "API" cmd /k "set DATABASE_URL=postgresql://postgres:DAWI@localhost:5432/smartcommune&& set PORT=5000&& set AI_INTEGRATIONS_OPENAI_BASE_URL=https://api.openai.com/v1&& set AI_INTEGRATIONS_OPENAI_API_KEY=dummy&& pnpm --filter @workspace/api-server run build && pnpm --filter @workspace/api-server run start"

start "WEB" cmd /k "set PORT=5173&& set BASE_PATH=/&& pnpm --filter @workspace/smart-commune run dev"

timeout /t 15 >nul
start http://localhost:5173