#!/bin/bash

echo "========================================"
echo "  BitBento Restaurant Order System"
echo "========================================"
echo ""
echo "Starting server..."
echo ""

cd "$(dirname "$0")"

if [ ! -d "node_modules" ]; then
    echo "Installing dependencies..."
    npm install
    echo ""
fi

echo "Server is starting on port 3000"
echo ""
echo "Dashboard URL: http://localhost:3000"
echo "Admin Dashboard: http://localhost:3000/admin"
echo ""
echo "Press Ctrl+C to stop the server"
echo "========================================"
echo ""

npm start
