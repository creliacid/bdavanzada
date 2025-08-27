@echo off
echo 🎯 Starting MongoDB Replica Set...

REM Stop any existing MongoDB processes
taskkill /F /IM mongod.exe >nul 2>&1

REM Wait a moment
timeout /t 2 >nul

REM Create directories
if not exist "data\rs0-0" mkdir "data\rs0-0"
if not exist "data\rs0-1" mkdir "data\rs0-1"
if not exist "data\rs0-2" mkdir "data\rs0-2"
if not exist "logs" mkdir "logs"

echo 🚀 Starting MongoDB instances...

REM Start MongoDB instances in background
start "MongoDB-27017" /MIN "D:\Program Files\MongoDB\Server\8.0\bin\mongod.exe" --replSet rs0 --port 27017 --dbpath "data\rs0-0" --logpath "logs\rs0-0.log" --logappend --bind_ip localhost

timeout /t 3 >nul

start "MongoDB-27018" /MIN "D:\Program Files\MongoDB\Server\8.0\bin\mongod.exe" --replSet rs0 --port 27018 --dbpath "data\rs0-1" --logpath "logs\rs0-1.log" --logappend --bind_ip localhost

timeout /t 3 >nul

start "MongoDB-27019" /MIN "D:\Program Files\MongoDB\Server\8.0\bin\mongod.exe" --replSet rs0 --port 27019 --dbpath "data\rs0-2" --logpath "logs\rs0-2.log" --logappend --bind_ip localhost

echo ✅ MongoDB instances started!
echo ⏳ Waiting for instances to be ready...
timeout /t 10 >nul

echo 🔧 Initializing replica set...
echo rs.initiate({_id:"rs0",members:[{_id:0,host:"localhost:27017",priority:2},{_id:1,host:"localhost:27018",priority:1},{_id:2,host:"localhost:27019",priority:1}]}) | "D:\Program Files\MongoDB\Server\8.0\bin\mongosh.exe" --port 27017

echo.
echo ✅ Replica set setup completed!
echo 🔗 Connection string: mongodb://localhost:27017,localhost:27018,localhost:27019/professionalsDB?replicaSet=rs0
echo.
echo To stop: taskkill /F /IM mongod.exe
pause
