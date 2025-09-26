# Canvas Discussion Batch Processor

A simple batch processor for extracting student participation from Canvas discussion threads saved as HTML files.

## Usage

```bash
node scraper/batchProcessor.js \
  --section friday \
  --date 2025-09-12 \
  --inputDir "canvas_discussions_files"
```

## Arguments

- `--section`: monday or friday (required)
- `--date`: ISO format YYYY-MM-DD (required)
- `--inputDir`: path to folder containing HTML files (required)

## How it works

1. **Processes all HTML files** in the input directory
2. **Extracts author names** from each file
3. **Matches names** to your roster in `./data/db.json`
4. **Saves results** to `./data/forum_scrape/<YYYY-MM-DD>_<section>_batch.json`

## Setup

1. **Save Canvas pages as HTML**:
   - Go to your Canvas discussion thread
   - Save each page as HTML (page1.html, page2.html, etc.)
   - Put all HTML files in a folder (e.g., `canvas_discussions_files`)

2. **Run the processor**:
   ```bash
   node scraper/batchProcessor.js \
     --section friday \
     --date 2025-09-12 \
     --inputDir "canvas_discussions_files"
   ```

## Name Matching Rules

The processor uses several strategies to match forum authors to roster names:

1. **Exact match**: First + last name match exactly
2. **Flexible match**: Accepts hyphenation or extra middle names if first + last match
3. **Initial match**: Uses first initial + last name if unique
4. **Ambiguous**: Marks as ambiguous if multiple roster candidates

## Output Format

```json
{
  "section": "friday",
  "date": "2025-09-12",
  "shortDateToken": "9/12",
  "matched": [
    { "name": "Roster Name", "authorRaw": "Raw Author" }
  ],
  "ambiguous": [
    { "authorRaw": "Raw Author", "candidates": ["Roster Name", ...] }
  ],
  "unknown": ["Raw Author", ...],
  "filesProcessed": [
    {
      "file": "page1.html",
      "authorsFound": 20,
      "authors": ["Name1", "Name2", ...]
    }
  ],
  "totalAuthors": 45
}
```

## Dependencies

- Node.js 18+
- cheerio@1 (HTML parsing)