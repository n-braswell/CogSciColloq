@echo off
REM Canvas Discussion Scraper Runner for Windows
REM This script runs the batch processor for all class days

echo === Canvas Discussion Scraper ===
echo.

REM Check if canvas_discussions_files directory exists
if not exist "canvas_discussions_files" (
    echo Error: canvas_discussions_files directory not found!
    echo Please create the directory and add your HTML files.
    pause
    exit /b 1
)

echo Found canvas_discussions_files directory
echo Processing all subdirectories...
echo.

REM Process each subdirectory (class day)
for /d %%i in (canvas_discussions_files\*) do (
    echo Processing class day: %%~ni
    echo ----------------------------------------
    
    REM Extract date from folder name (assuming format like "9-15" or "9/15")
    set "folder_name=%%~ni"
    
    REM Convert to date format (you may need to adjust this based on your folder naming)
    REM For now, assuming format like "9-15" becomes "2025-09-15"
    set "date=2025-09-15"
    
    echo Date: %date%
    echo Section: friday
    echo Processing files in: %%i
    echo.
    
    REM Run the batch processor
    node scraper/batchProcessor.js --section friday --date %date% --inputDir "%%i"
    
    echo.
    echo Completed processing %%~ni
    echo ========================================
    echo.
)

echo === All class days processed! ===
echo Check the data/forum_scrape/ folder for results.
pause
