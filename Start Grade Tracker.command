#!/bin/bash

# Change to the script directory
cd "$(dirname "$0")"

echo "🚀 Starting Grade Tracker Server..."
echo ""

# Kill any existing server processes
echo "Stopping any existing servers..."
pkill -f "node server.js" 2>/dev/null || true

# Wait a moment for processes to stop
sleep 1

# Start the server
echo "Starting server..."
node server.js &

# Wait for server to start
sleep 2

# Check if server started successfully
if curl -s http://localhost:3000 > /dev/null 2>&1; then
    echo "✅ Server is running!"
    echo "🌐 Opening browser to http://localhost:3000"
    echo ""
    echo "To stop the server: Close this terminal window or press Ctrl+C"
    echo ""
    
    # Open browser
    open http://localhost:3000
    
    # Keep the terminal open and show server logs
    wait
else
    echo "❌ Failed to start server. Check the error messages above."
    echo "Press any key to close..."
    read -n 1
fi
