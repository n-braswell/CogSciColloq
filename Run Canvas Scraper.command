#!/bin/bash

# Canvas Discussion Scraper - Double-click to run
# This script runs the batch processor for all class days

echo "=== Canvas Discussion Scraper ==="
echo ""

# Change to the script's directory
cd "$(dirname "$0")"

# Check if canvas_discussions_files directory exists
if [ ! -d "canvas_discussions_files" ]; then
    echo "Error: canvas_discussions_files directory not found!"
    echo "Please create the directory and add your HTML files."
    echo ""
    echo "Press any key to exit..."
    read -n 1
    exit 1
fi

# Get all subdirectories (class days)
subdirs=($(find canvas_discussions_files -type d -mindepth 1 -maxdepth 1 | sort))

if [ ${#subdirs[@]} -eq 0 ]; then
    echo "Error: No subdirectories found in canvas_discussions_files!"
    echo "Expected structure: canvas_discussions_files/9-15/ (or similar)"
    echo ""
    echo "Press any key to exit..."
    read -n 1
    exit 1
fi

echo "Found ${#subdirs[@]} class day(s) to process:"
for dir in "${subdirs[@]}"; do
    echo "  - $(basename "$dir")"
done
echo ""

# Process each class day
for dir in "${subdirs[@]}"; do
    class_day=$(basename "$dir")
    echo "Processing class day: $class_day"
    echo "----------------------------------------"
    
    # Convert class day to date format (assuming format like "9-15" or "9/15")
    if [[ $class_day =~ ^([0-9]+)[-/]([0-9]+)$ ]]; then
        month=${BASH_REMATCH[1]}
        day=${BASH_REMATCH[2]}
        # Pad with zeros if needed
        month=$(printf "%02d" $month)
        day=$(printf "%02d" $day)
        date="2025-$month-$day"
    else
        echo "Warning: Could not parse date from '$class_day'. Skipping..."
        continue
    fi
    
    # Determine section based on the date
    # Check if the date is a Monday or Friday
    day_of_week=$(date -j -f "%Y-%m-%d" "$date" "+%u")
    if [ "$day_of_week" = "1" ]; then
        section="monday"
    elif [ "$day_of_week" = "5" ]; then
        section="friday"
    else
        echo "Warning: Date $date is not a Monday or Friday. Skipping..."
        continue
    fi
    
    echo "Date: $date"
    echo "Section: $section"
    echo "Processing files in: $dir"
    echo ""
    
    # Run the batch processor
    node scraper/batchProcessor.js \
        --section "$section" \
        --date "$date" \
        --inputDir "$dir"
    
    echo ""
    echo "Completed processing $class_day"
    echo "========================================"
    echo ""
done

echo "=== All class days processed! ==="
echo "Check the data/forum_scrape/ folder for results."
echo ""

# Now update the grades automatically
echo "=== Updating Discussion Grades ==="
echo ""

# Run the grade updater
node scraper/updateGrades.js

echo ""
echo "=== Complete! ==="
echo "Your website has been updated with discussion grades."
echo ""
echo "Press any key to exit..."
read -n 1
