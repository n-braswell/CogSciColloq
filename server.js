const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const PORT = 3000;
const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Initialize database if it doesn't exist
function initializeDatabase() {
  if (!fs.existsSync(DB_FILE)) {
    const today = new Date().toISOString().split('T')[0];
    
    const db = {
      meta: {
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        startDate: today,
        endDate: "2025-12-03",
        breaks: {
          monday: [],
          friday: []
        }
      },
      rosters: {
        monday: [
          "Omar Abdellall", "Natalie Bassini", "Mobis Bassir", "Anna Calkins", "Claire Chang",
          "Katie Clare", "Lillian Derivaux", "Kaiden Dossa", "Maria Samantha Fajardo", "Wyatt Fishman",
          "Priya Gangadharan", "Karen Gao", "Sophia Hassen", "Arya Jue", "Dawid Kopik",
          "Kai Lai", "Jacob Lebroda", "Catharine Lee", "David Lee", "Kristine Li",
          "Millie Liao", "Amelie Liu", "Joshua Lozano-Carbajal", "Ro Malik", "Alejandra Mendez",
          "Nicholas Murphy", "Bolu Odumosu", "Catalina Ossmann", "Charlie Patton", "Ramya Reddy",
          "Rory Schoenberger", "Kira Tang", "Devin Thomas", "Nicolas Upegui", "Lasse van den Berg",
          "Jack Vaughn"
        ],
        friday: [
          "Aryan Agarwal", "Topher Allen", "Chu Anueyiagu", "Julia Blum", "Sanaa Carrimjee",
          "Rose Chen", "Brenda Cherotich", "Krishna Chinnasamy", "Kate Choi", "Stribor Cizmek",
          "Jamaal Darlington", "Marame Diop", "Sophia Eno", "Andrew Fiske", "Nicolas Gertler",
          "Marcelo Green", "Matt Harding", "Rena Kawasaki", "Madison Kelly", "Julieanna King",
          "Bebhinn Knudsen", "Juliette Kosmont", "Gloria Kunnapilly", "Alistair Lam", "Luna Markels",
          "Victoria Mnatsakanyan", "Scott Moorcroft", "Laura Reyes Umaña", "Caroline Riggs", "Lucas Santos",
          "Elora Sparnicht", "Ian Tinney", "Parisa Verma", "Ruoyu Zhou"
        ]
      },
      grades: {
        monday: {
          attendance: {},
          discussion: {}
        },
        friday: {
          attendance: {},
          discussion: {}
        }
      }
    };

    // Manually set meeting dates for each section
    const mondayDates = [
      "2025-09-15", "2025-09-22", "2025-09-29", "2025-10-06", "2025-10-13", "2025-10-20",
      "2025-10-27", "2025-11-03", "2025-11-10", "2025-11-17", "2025-11-24", "2025-12-01"
    ];
    const fridayDates = [
      "2025-09-12", "2025-09-19", "2025-09-26", "2025-10-03", "2025-10-10", "2025-10-17",
      "2025-10-24", "2025-10-31", "2025-11-07", "2025-11-14", "2025-11-21", "2025-11-28", "2025-12-05"
    ];

    // Initialize grades structure
    for (const section of ['monday', 'friday']) {
      const dates = section === 'monday' ? mondayDates : fridayDates;
      for (const category of ['attendance', 'discussion']) {
        for (const name of db.rosters[section]) {
          db.grades[section][category][name] = {};
          for (const date of dates) {
            db.grades[section][category][name][date] = "";
          }
        }
      }
    }

    // Store the generated dates in meta for client reference
    db.meta.mondayDates = mondayDates;
    db.meta.fridayDates = fridayDates;

    writeDatabase(db);
  }
}


// Write database atomically
function writeDatabase(data) {
  const tempFile = DB_FILE + '.tmp';
  fs.writeFileSync(tempFile, JSON.stringify(data, null, 2));
  fs.renameSync(tempFile, DB_FILE);
}

// Read database
function readDatabase() {
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
}

// CORS headers
function setCORSHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

// Send JSON response
function sendJSON(res, data, statusCode = 200) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

// Parse JSON body
function parseJSONBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => body += chunk.toString());
    req.on('end', () => {
      try {
        resolve(JSON.parse(body));
      } catch (e) {
        reject(e);
      }
    });
  });
}

// Main server
const server = http.createServer(async (req, res) => {
  setCORSHeaders(res);
  
  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;

  // Serve static files
  if (pathname.startsWith('/public/') || pathname === '/') {
    let filePath = pathname === '/' ? '/public/index.html' : pathname;
    filePath = path.join(__dirname, filePath);
    
    if (fs.existsSync(filePath)) {
      const ext = path.extname(filePath);
      const contentType = {
        '.html': 'text/html',
        '.css': 'text/css',
        '.js': 'application/javascript',
        '.json': 'application/json'
      }[ext] || 'text/plain';
      
      res.writeHead(200, { 'Content-Type': contentType });
      fs.createReadStream(filePath).pipe(res);
    } else {
      res.writeHead(404);
      res.end('Not Found');
    }
    return;
  }

  // API routes
  try {
    if (pathname === '/api/state') {
      const db = readDatabase();
      sendJSON(res, db);
    }
    
    else if (pathname === '/api/save') {
      const body = await parseJSONBody(req);
      const { section, category, name, date, value } = body;
      
      if (!['monday', 'friday'].includes(section) || 
          !['attendance', 'discussion'].includes(category) ||
          !['Y', 'M', 'E', ''].includes(value)) {
        sendJSON(res, { ok: false, error: 'Invalid parameters' }, 400);
        return;
      }
      
      const db = readDatabase();
      if (!db.rosters[section].includes(name)) {
        sendJSON(res, { ok: false, error: 'Name not in roster' }, 400);
        return;
      }
      
      const validDates = section === 'monday' ? db.meta.mondayDates : db.meta.fridayDates;
      if (!validDates.includes(date)) {
        sendJSON(res, { ok: false, error: 'Invalid date for section' }, 400);
        return;
      }
      
      // Ensure nested objects exist
      if (!db.grades[section][category][name]) {
        db.grades[section][category][name] = {};
      }
      db.grades[section][category][name][date] = value;
      db.meta.updatedAt = new Date().toISOString();
      writeDatabase(db);
      
      sendJSON(res, { ok: true });
    }
    
    else if (pathname === '/api/reset') {
      const body = await parseJSONBody(req);
      if (body.confirm !== 'RESET') {
        sendJSON(res, { ok: false, error: 'Invalid confirmation' }, 400);
        return;
      }
      
      const db = readDatabase();
      for (const section of ['monday', 'friday']) {
        for (const category of ['attendance', 'discussion']) {
          for (const name of Object.keys(db.grades[section][category])) {
            for (const date of Object.keys(db.grades[section][category][name])) {
              db.grades[section][category][name][date] = "";
            }
          }
        }
      }
      db.meta.updatedAt = new Date().toISOString();
      writeDatabase(db);
      
      sendJSON(res, { ok: true });
    }
    
    else if (pathname === '/api/replace-roster') {
      const body = await parseJSONBody(req);
      const { section, names } = body;
      
      if (!['monday', 'friday'].includes(section) || !Array.isArray(names)) {
        sendJSON(res, { ok: false, error: 'Invalid parameters' }, 400);
        return;
      }
      
      const db = readDatabase();
      const dates = section === 'monday' ? db.meta.mondayDates : db.meta.fridayDates;
      
      // Update roster
      db.rosters[section] = names;
      
      // Update grades structure
      for (const category of ['attendance', 'discussion']) {
        const newGrades = {};
        for (const name of names) {
          newGrades[name] = {};
          for (const date of dates) {
            newGrades[name][date] = db.grades[section][category][name]?.[date] || "";
          }
        }
        db.grades[section][category] = newGrades;
      }
      
      db.meta.updatedAt = new Date().toISOString();
      writeDatabase(db);
      
      sendJSON(res, { ok: true });
    }
    
    else if (pathname === '/api/download-archives') {
      const body = await parseJSONBody(req);
      const { csvData, timestamp } = body;
      
      if (!csvData || !timestamp) {
        sendJSON(res, { ok: false, error: 'Missing csvData or timestamp' }, 400);
        return;
      }
      
      try {
        const fs = require('fs').promises;
        const path = require('path');
        
        // Create grade archives directory if it doesn't exist
        const archivesDir = path.join(__dirname, 'grade archives');
        const dateDir = path.join(archivesDir, timestamp);
        
        await fs.mkdir(dateDir, { recursive: true });
        
        // Save each CSV file
        for (const [filename, content] of Object.entries(csvData)) {
          const filePath = path.join(dateDir, filename);
          await fs.writeFile(filePath, content, 'utf8');
        }
        
        sendJSON(res, { ok: true, message: `Files saved to grade archives/${timestamp}/` });
        
      } catch (error) {
        console.error('Error saving archives:', error);
        sendJSON(res, { ok: false, error: 'Failed to save files' }, 500);
      }
    }
    
    else {
      res.writeHead(404);
      res.end('Not Found');
    }
  } catch (error) {
    console.error('Server error:', error);
    sendJSON(res, { ok: false, error: 'Internal server error' }, 500);
  }
});

// Initialize database and start server
initializeDatabase();
server.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running at http://localhost:${PORT}`);
  console.log(`Also accessible on your network at: http://192.0.0.2:${PORT}`);
});
