#!/bin/bash

# Update Discussion Grades - Double-click to run
# This script reads scrape results and updates the grade database

echo "=== Update Discussion Grades ==="
echo ""

# Change to the script's directory
cd "$(dirname "$0")"

# Check if scrape results exist
if [ ! -d "data/forum_scrape" ]; then
    echo "Error: No scrape results found!"
    echo "Please run the Canvas scraper first."
    echo ""
    echo "Press any key to exit..."
    read -n 1
    exit 1
fi

# Count JSON files in scrape results
json_count=$(find data/forum_scrape -name "*.json" | wc -l)

if [ $json_count -eq 0 ]; then
    echo "Error: No JSON files found in data/forum_scrape/"
    echo "Please run the Canvas scraper first."
    echo ""
    echo "Press any key to exit..."
    read -n 1
    exit 1
fi

echo "Found $json_count scrape result(s) to process"
echo ""

# Run the grade updater
node scraper/updateGrades.js

echo ""
echo "=== Grade Update Complete! ==="
echo "Your website should now show updated discussion grades."
echo ""
echo "Press any key to exit..."
read -n 1
