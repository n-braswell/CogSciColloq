const fs = require('fs').promises;
const path = require('path');
const cheerio = require('cheerio');
const { buildRosterIndex, matchToRoster } = require('./normalizeNames');

class BatchProcessor {
  constructor(options) {
    this.section = options.section;
    this.date = options.date;
    this.shortDateToken = this.computeShortDateToken(this.date);
    this.results = {
      section: this.section,
      date: this.date,
      shortDateToken: this.shortDateToken,
      matched: [],
      ambiguous: [],
      unknown: [],
      filesProcessed: [],
      totalAuthors: 0
    };
  }

  computeShortDateToken(isoDate) {
    const [year, month, day] = isoDate.split('-').map(Number);
    return `${month}/${day}`;
  }

  async findAllHtmlFiles(dir) {
    const htmlFiles = [];
    
    async function scanDirectory(currentDir) {
      const items = await fs.readdir(currentDir, { withFileTypes: true });
      
      for (const item of items) {
        const fullPath = path.join(currentDir, item.name);
        
        if (item.isDirectory()) {
          // Recursively scan subdirectories
          await scanDirectory(fullPath);
        } else if (item.isFile() && item.name.endsWith('.html')) {
          htmlFiles.push(fullPath);
        }
      }
    }
    
    await scanDirectory(dir);
    return htmlFiles;
  }

  extractAuthors($) {
    const authors = new Set();
    
    // Canvas-specific selectors for author names
    const authorSelectors = [
      '[data-testid="author_name"]',
      '.student_context_card_trigger a',
      '.author a',
      '.discussion-author',
      '.entry .author',
      '.discussion-reply .author',
      '.discussion-entry .author'
    ];
    
    authorSelectors.forEach(selector => {
      $(selector).each((i, element) => {
        const author = $(element).text().trim();
        if (author && author.length > 0) {
          authors.add(author);
        }
      });
    });
    
    return Array.from(authors);
  }

  async processFile(filePath) {
    try {
      console.log(`Processing: ${path.basename(filePath)}`);
      const html = await fs.readFile(filePath, 'utf8');
      const $ = cheerio.load(html);
      
      const authors = this.extractAuthors($);
      this.results.totalAuthors += authors.length;
      this.results.filesProcessed.push({
        file: path.basename(filePath),
        authorsFound: authors.length,
        authors: authors
      });
      
      // Match authors to roster
      authors.forEach(author => {
        const match = matchToRoster(author, this.rosterIndex);
        
        switch (match.type) {
          case 'matched':
            // Avoid duplicates
            const existing = this.results.matched.find(m => 
              m.name === match.name && m.authorRaw === match.authorRaw
            );
            if (!existing) {
              this.results.matched.push(match);
            }
            break;
          case 'ambiguous':
            // Avoid duplicates
            const existingAmbiguous = this.results.ambiguous.find(a => 
              a.authorRaw === match.authorRaw
            );
            if (!existingAmbiguous) {
              this.results.ambiguous.push(match);
            }
            break;
          case 'unknown':
            if (!this.results.unknown.includes(match.authorRaw)) {
              this.results.unknown.push(match.authorRaw);
            }
            break;
        }
      });
      
      console.log(`  Found ${authors.length} authors`);
      
    } catch (error) {
      console.error(`Error processing ${filePath}:`, error.message);
    }
  }

  async processAllFiles(inputDir) {
    try {
      // Load roster
      const dbPath = path.join(__dirname, '..', 'data', 'db.json');
      const dbData = await fs.readFile(dbPath, 'utf8');
      const db = JSON.parse(dbData);
      
      const roster = db.rosters[this.section] || [];
      this.rosterIndex = buildRosterIndex(roster);
      
      console.log(`Loaded ${roster.length} students from ${this.section} roster`);
      console.log(`Looking for authors in HTML files...`);
      console.log('');
      
      // Get all HTML files in the input directory (including subdirectories)
      const htmlFiles = await this.findAllHtmlFiles(inputDir);
      
      if (htmlFiles.length === 0) {
        console.log('No HTML files found in the input directory');
        return;
      }
      
      console.log(`Found ${htmlFiles.length} HTML files to process:`);
      htmlFiles.forEach(file => console.log(`  - ${path.relative(inputDir, file)}`));
      console.log('');
      
      // Process each file
      for (const file of htmlFiles) {
        await this.processFile(file);
      }
      
      // Save results
      const outputDir = path.join(__dirname, '..', 'data', 'forum_scrape');
      await fs.mkdir(outputDir, { recursive: true });
      
      const filename = `${this.date}_${this.section}.json`;
      const outputPath = path.join(outputDir, filename);
      
      await fs.writeFile(outputPath, JSON.stringify(this.results, null, 2));
      
      // Print summary
      console.log('\n=== BATCH PROCESSING COMPLETE ===');
      console.log(`Files processed: ${this.results.filesProcessed.length}`);
      console.log(`Total authors found: ${this.results.totalAuthors}`);
      console.log(`Matched: ${this.results.matched.length}`);
      console.log(`Ambiguous: ${this.results.ambiguous.length}`);
      console.log(`Unknown: ${this.results.unknown.length}`);
      console.log(`Results saved to: ${outputPath}`);
      
      if (this.results.matched.length > 0) {
        console.log('\nMatched students:');
        this.results.matched.forEach(m => console.log(`  ${m.name} (from "${m.authorRaw}")`));
      }
      
      if (this.results.ambiguous.length > 0) {
        console.log('\nAmbiguous matches:');
        this.results.ambiguous.forEach(a => console.log(`  "${a.authorRaw}" could be: ${a.candidates.join(', ')}`));
      }
      
      if (this.results.unknown.length > 0) {
        console.log('\nUnknown authors:');
        this.results.unknown.forEach(u => console.log(`  "${u}"`));
      }
      
    } catch (error) {
      console.error('Batch processing failed:', error.message);
      process.exit(1);
    }
  }
}

// Parse command line arguments
function parseArgs() {
  const args = process.argv.slice(2);
  const options = {};
  
  for (let i = 0; i < args.length; i += 2) {
    const key = args[i].replace('--', '');
    const value = args[i + 1];
    options[key] = value;
  }
  
  return options;
}

// Main execution
if (require.main === module) {
  const options = parseArgs();
  
  if (!options.section || !options.date || !options.inputDir) {
    console.error('Usage: node scraper/batchProcessor.js --section friday --date 2025-09-19 --inputDir "path/to/html/files"');
    console.error('');
    console.error('Example:');
    console.error('node scraper/batchProcessor.js --section friday --date 2025-09-19 --inputDir "canvas_discussions_files"');
    process.exit(1);
  }
  
  if (!['monday', 'friday'].includes(options.section)) {
    console.error('Section must be "monday" or "friday"');
    process.exit(1);
  }
  
  const processor = new BatchProcessor(options);
  processor.processAllFiles(options.inputDir);
}

module.exports = BatchProcessor;
