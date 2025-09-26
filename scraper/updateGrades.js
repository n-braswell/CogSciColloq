const fs = require('fs').promises;
const path = require('path');

class GradeUpdater {
  constructor() {
    this.dbPath = path.join(__dirname, '..', 'data', 'db.json');
  }

  async loadDatabase() {
    try {
      const data = await fs.readFile(this.dbPath, 'utf8');
      return JSON.parse(data);
    } catch (error) {
      console.error('Error loading database:', error.message);
      process.exit(1);
    }
  }

  async saveDatabase(db) {
    try {
      // Update the metadata
      db.meta.updatedAt = new Date().toISOString();
      
      await fs.writeFile(this.dbPath, JSON.stringify(db, null, 2));
      console.log('Database updated successfully!');
    } catch (error) {
      console.error('Error saving database:', error.message);
      process.exit(1);
    }
  }

  async processScrapeResults() {
    try {
      // Find all JSON files in the forum_scrape directory
      const scrapeDir = path.join(__dirname, '..', 'data', 'forum_scrape');
      const files = await fs.readdir(scrapeDir);
      const jsonFiles = files.filter(file => file.endsWith('.json'));
      
      if (jsonFiles.length === 0) {
        console.log('No scrape results found in data/forum_scrape/');
        return;
      }

      console.log(`Found ${jsonFiles.length} scrape result(s) to process:`);
      jsonFiles.forEach(file => console.log(`  - ${file}`));
      console.log('');

      // Load the database
      const db = await this.loadDatabase();
      
      // Process each scrape result
      for (const file of jsonFiles) {
        const filePath = path.join(scrapeDir, file);
        const scrapeData = JSON.parse(await fs.readFile(filePath, 'utf8'));
        
        console.log(`Processing: ${file}`);
        console.log(`  Date: ${scrapeData.date}`);
        console.log(`  Section: ${scrapeData.section}`);
        console.log(`  Matched students: ${scrapeData.matched.length}`);
        
        await this.updateGradesForDate(db, scrapeData);
        console.log('');
      }
      
      // Save the updated database
      await this.saveDatabase(db);
      
    } catch (error) {
      console.error('Error processing scrape results:', error.message);
      process.exit(1);
    }
  }

  async updateGradesForDate(db, scrapeData) {
    const { section, date, matched } = scrapeData;
    
    // Get the roster for this section
    const roster = db.rosters[section] || [];
    
    // Get the discussion grades for this section
    if (!db.grades[section]) {
      db.grades[section] = {};
    }
    if (!db.grades[section].discussion) {
      db.grades[section].discussion = {};
    }
    
    // Create a set of students who posted (for quick lookup)
    const studentsWhoPosted = new Set(matched.map(m => m.name));
    
    // Update grades for all students in the roster
    for (const studentName of roster) {
      // Initialize student's discussion grades if they don't exist
      if (!db.grades[section].discussion[studentName]) {
        db.grades[section].discussion[studentName] = {};
      }
      
      // Set grade for this date
      if (studentsWhoPosted.has(studentName)) {
        // Student posted - give them credit
        db.grades[section].discussion[studentName][date] = "Y";
        console.log(`  ✓ ${studentName}: Y (posted)`);
      } else {
        // Student didn't post - mark as missing
        db.grades[section].discussion[studentName][date] = "M";
        console.log(`  ✗ ${studentName}: M (didn't post)`);
      }
    }
    
    // Report summary
    const totalStudents = roster.length;
    const studentsPosted = studentsWhoPosted.size;
    const studentsMissing = totalStudents - studentsPosted;
    
    console.log(`  Summary: ${studentsPosted}/${totalStudents} students posted`);
    console.log(`  Missing: ${studentsMissing} students marked as M`);
  }
}

// Main execution
if (require.main === module) {
  const updater = new GradeUpdater();
  updater.processScrapeResults();
}

module.exports = GradeUpdater;
