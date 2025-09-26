const cheerio = require('cheerio');

/**
 * Normalize a name for matching
 */
function normalizeName(name) {
  if (!name || typeof name !== 'string') return '';
  
  return name
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ') // Collapse multiple spaces
    .replace(/[^\w\s]/g, '') // Remove punctuation
    .replace(/[àáâãäå]/g, 'a')
    .replace(/[èéêë]/g, 'e')
    .replace(/[ìíîï]/g, 'i')
    .replace(/[òóôõö]/g, 'o')
    .replace(/[ùúûü]/g, 'u')
    .replace(/[ñ]/g, 'n')
    .replace(/[ç]/g, 'c')
    .trim();
}

/**
 * Tokenize a name into parts
 */
function tokenizeName(name) {
  const normalized = normalizeName(name);
  const tokens = normalized.split(' ').filter(t => t.length > 0);
  
  // Handle "Last, First" format
  if (tokens.length === 2 && tokens[0].includes(',')) {
    const [last, first] = tokens[0].split(',');
    return [first.trim(), last.trim()].filter(t => t.length > 0);
  }
  
  return tokens;
}

/**
 * Build an index of normalized roster names
 */
function buildRosterIndex(roster) {
  const index = new Map();
  
  roster.forEach(originalName => {
    const tokens = tokenizeName(originalName);
    if (tokens.length >= 2) {
      const first = tokens[0];
      const last = tokens[tokens.length - 1];
      const key = `${first} ${last}`;
      
      if (!index.has(key)) {
        index.set(key, []);
      }
      index.get(key).push(originalName);
    }
  });
  
  return index;
}

/**
 * Match an author name to the roster
 */
function matchToRoster(authorRaw, rosterIndex) {
  const tokens = tokenizeName(authorRaw);
  if (tokens.length < 2) return { type: 'unknown', authorRaw };
  
  const first = tokens[0];
  const last = tokens[tokens.length - 1];
  const key = `${first} ${last}`;
  
  // Exact match
  if (rosterIndex.has(key)) {
    const candidates = rosterIndex.get(key);
    if (candidates.length === 1) {
      return { type: 'matched', name: candidates[0], authorRaw };
    } else {
      return { type: 'ambiguous', authorRaw, candidates };
    }
  }
  
  // Try first initial + last name
  if (first.length === 1) {
    const initialKey = `${first} ${last}`;
    const matches = [];
    
    for (const [rosterKey, rosterNames] of rosterIndex) {
      const [rosterFirst] = rosterKey.split(' ');
      if (rosterFirst.startsWith(first) && rosterKey.endsWith(last)) {
        matches.push(...rosterNames);
      }
    }
    
    if (matches.length === 1) {
      return { type: 'matched', name: matches[0], authorRaw };
    } else if (matches.length > 1) {
      return { type: 'ambiguous', authorRaw, candidates: matches };
    }
  }
  
  return { type: 'unknown', authorRaw };
}

module.exports = {
  normalizeName,
  tokenizeName,
  buildRosterIndex,
  matchToRoster
};
