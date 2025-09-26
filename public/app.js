// Grade Tracker App
class GradeTracker {
  constructor() {
    this.data = null;
    this.currentSection = 'monday';
    this.currentCategory = 'attendance';
    this.debounceTimeouts = new Map();
    this.saveStatus = {
      element: null,
      timeout: null
    };
    this.init();
  }

  // Initialize the app
  async init() {
    try {
      await this.loadData();
      this.setupEventListeners();
      this.initSaveStatus();
      this.render();
    } catch (error) {
      this.showToast('Failed to load data', 'error');
      console.error('Initialization error:', error);
    }
  }

  // Load data from server
  async loadData() {
    const response = await fetch('/api/state');
    if (!response.ok) {
      throw new Error('Failed to load data');
    }
    this.data = await response.json();
  }

  // Initialize save status indicator
  initSaveStatus() {
    this.saveStatus.element = document.getElementById('save-status');
    this.updateSaveStatus('saved');
  }

  // Update save status indicator
  updateSaveStatus(status) {
    if (!this.saveStatus.element) return;

    const element = this.saveStatus.element;
    const icon = element.querySelector('.save-icon');
    const text = element.querySelector('.save-text');

    // Clear existing timeout
    if (this.saveStatus.timeout) {
      clearTimeout(this.saveStatus.timeout);
    }

    // Remove all status classes
    element.classList.remove('visible', 'saving', 'error');

    switch (status) {
      case 'saving':
        icon.textContent = '⏳';
        text.textContent = 'Saving...';
        element.classList.add('visible', 'saving');
        break;
      case 'saved':
        icon.textContent = '✅';
        text.textContent = 'Saved';
        element.classList.add('visible');
        // Auto-hide after 2 seconds
        this.saveStatus.timeout = setTimeout(() => {
          element.classList.remove('visible');
        }, 2000);
        break;
      case 'error':
        icon.textContent = '❌';
        text.textContent = 'Save failed';
        element.classList.add('visible', 'error');
        // Auto-hide after 3 seconds
        this.saveStatus.timeout = setTimeout(() => {
          element.classList.remove('visible');
        }, 3000);
        break;
    }
  }

  // Setup event listeners
  setupEventListeners() {
    // Section toggle
    document.getElementById('monday-btn').addEventListener('click', () => this.setSection('monday'));
    document.getElementById('friday-btn').addEventListener('click', () => this.setSection('friday'));

    // Category carousel
    document.getElementById('attendance-nav').addEventListener('click', () => this.setCategory('attendance'));
    document.getElementById('discussion-nav').addEventListener('click', () => this.setCategory('discussion'));
    
    // Download button
    document.getElementById('download-btn').addEventListener('click', () => {
      console.log('BUTTON CLICKED - Event listener triggered');
      this.downloadAllCSVs();
    });

    // Category filters
    ['attendance', 'discussion'].forEach(category => {
      const filterInput = document.getElementById(`${category}-filter`);
      filterInput.addEventListener('input', (e) => this.filterNames(category, e.target.value));
    });

    // Keyboard navigation
    document.addEventListener('keydown', (e) => this.handleKeyboard(e));
  }

  // Set current section
  setSection(section) {
    this.currentSection = section;
    document.getElementById('monday-btn').classList.toggle('active', section === 'monday');
    document.getElementById('friday-btn').classList.toggle('active', section === 'friday');
    this.render();
  }

  // Set current category
  setCategory(category) {
    this.currentCategory = category;
    document.getElementById('attendance-nav').classList.toggle('active', category === 'attendance');
    document.getElementById('discussion-nav').classList.toggle('active', category === 'discussion');
    document.getElementById('attendance-card').classList.toggle('active', category === 'attendance');
    document.getElementById('discussion-card').classList.toggle('active', category === 'discussion');
    
    // Re-render with the current section's data
    this.render();
  }

  // Render the entire app
  render() {
    if (!this.data) return;

    const dates = this.data.meta[`${this.currentSection}Dates`] || [];
    const roster = this.data.rosters[this.currentSection] || [];

    if (dates.length === 0) {
      this.renderEmptyState();
      return;
    }

    // Only render the current category
    this.renderCategory(this.currentCategory, dates, roster);
  }

  // Render empty state
  renderEmptyState() {
    ['attendance', 'discussion'].forEach(category => {
      const table = document.getElementById(`${category}-table`);
      const tbody = document.getElementById(`${category}-body`);
      const summary = document.getElementById(`${category}-summary`);
      
      tbody.innerHTML = '<tr><td colspan="100%" class="empty-state"><h3>No meeting dates found</h3><p>Check date range configuration</p></td></tr>';
      summary.innerHTML = '';
    });
  }

  // Render a category table
  renderCategory(category, dates, roster) {
    const table = document.getElementById(`${category}-table`);
    const thead = document.getElementById(`${category}-header`);
    const tbody = document.getElementById(`${category}-body`);
    const summary = document.getElementById(`${category}-summary`);

    // Clear existing content
    tbody.innerHTML = '';
    summary.innerHTML = '';

    // Build header
    thead.innerHTML = '<th class="name-header">Name</th>';
    dates.forEach(date => {
      const th = this.el('th', { 
        class: 'date-header',
        'data-date': date,
        title: this.formatDateTooltip(date)
      }, this.formatDateHeader(date));
      thead.appendChild(th);
    });
    
    // Add summary column header
    const summaryHeader = this.el('th', { class: 'summary-header' }, 'Summary');
    thead.appendChild(summaryHeader);

    // Build rows
    const filteredRoster = this.getFilteredRoster(category, roster);
    filteredRoster.forEach(name => {
      const row = this.el('tr');
      
      // Name cell
      const nameCell = this.el('td', { class: 'name-cell' }, name);
      row.appendChild(nameCell);

      // Grade cells
      dates.forEach(date => {
        const value = this.data.grades[this.currentSection][category][name]?.[date] || '';
        const cell = this.el('td', {
          class: `grade-cell ${value ? value.toLowerCase() : 'empty'}`,
          'data-name': name,
          'data-date': date,
          'data-category': category,
          tabindex: 0
        }, value);
        
        cell.addEventListener('click', (e) => this.handleCellClick(e, cell));
        cell.addEventListener('keydown', (e) => this.handleCellKeydown(e, cell));
        
        row.appendChild(cell);
      });

      // Summary cell at the end of each row
      const counts = this.getRowCounts(name, dates, category);
      const present = counts.Y + counts.E; // Y and E count as present, M counts as absent
      const total = counts.Y + counts.M + counts.E; // Total cells with actual values
      const percentage = total > 0 ? Math.round((present / total) * 100) : 0;
      
      const summaryCell = this.el('td', { 
        class: 'summary-cell'
      }, `${present}/${total} (${percentage}%)`);
      row.appendChild(summaryCell);

      tbody.appendChild(row);
    });

    // Build summary row
    this.renderSummaryRow(summary, dates, filteredRoster, category);
  }

  // Render summary row
  renderSummaryRow(container, dates, roster, category) {
    // This function is no longer needed - summaries are added to each student row
  }

  // Get row counts for a specific student
  getRowCounts(name, dates, category) {
    const counts = { Y: 0, M: 0, E: 0 };
    dates.forEach(date => {
      const value = this.data.grades[this.currentSection][category][name]?.[date] || '';
      if (value && counts.hasOwnProperty(value)) {
        counts[value]++;
      }
      // Don't count empty cells at all
    });
    return counts;
  }

  // Update summary for a specific student
  updateStudentSummary(name, category) {
    const dates = this.data.meta[`${this.currentSection}Dates`] || [];
    const counts = this.getRowCounts(name, dates, category);
    const present = counts.Y + counts.E; // Y and E count as present, M counts as absent
    const total = counts.Y + counts.M + counts.E; // Total cells with actual values
    const percentage = total > 0 ? Math.round((present / total) * 100) : 0;
    
    // Find the summary cell for this student
    const rows = document.querySelectorAll(`#${category}-table tbody tr`);
    
    rows.forEach(row => {
      const nameCell = row.querySelector('.name-cell');
      if (nameCell && nameCell.textContent === name) {
        const summaryCell = row.querySelector('.summary-cell');
        if (summaryCell) {
          summaryCell.textContent = `${present}/${total} (${percentage}%)`;
        }
      }
    });
  }

  // Get column counts for a specific date
  getColumnCounts(date, roster, category) {
    const counts = { Y: 0, M: 0, E: 0 };
    roster.forEach(name => {
      const value = this.data.grades[this.currentSection][category][name]?.[date] || '';
      if (counts.hasOwnProperty(value)) {
        counts[value]++;
      } else {
        counts.E++;
      }
    });
    return counts;
  }

  // Get filtered roster based on search
  getFilteredRoster(category, roster) {
    const filterInput = document.getElementById(`${category}-filter`);
    if (!filterInput) return roster;
    
    const filterValue = filterInput.value.toLowerCase().trim();
    if (!filterValue) return roster;
    
    return roster.filter(name => name.toLowerCase().includes(filterValue));
  }

  // Filter names
  filterNames(category, value) {
    // Only re-render if this is the current category
    if (category === this.currentCategory) {
      const dates = this.data.meta[`${this.currentSection}Dates`] || [];
      const roster = this.data.rosters[this.currentSection] || [];
      this.renderCategory(category, dates, roster);
    }
  }

  // Handle cell click (requires Command+Click)
  handleCellClick(e, cell) {
    if (e.metaKey || e.ctrlKey) {
      e.preventDefault();
      this.cycleCellValue(cell);
    } else {
      // Show hint for Command+Click
      this.showToast('Hold Cmd (⌘) and click to edit cell', 'info');
    }
  }

  // Cycle cell value
  cycleCellValue(cell) {
    const currentValue = cell.textContent;
    const nextValue = this.getNextValue(currentValue);
    this.updateCellValue(cell, nextValue);
  }

  // Get next value in cycle
  getNextValue(current) {
    const cycle = ['', 'Y', 'M', 'E'];
    const currentIndex = cycle.indexOf(current);
    return cycle[(currentIndex + 1) % cycle.length];
  }

  // Update cell value
  updateCellValue(cell, value) {
    const name = cell.dataset.name;
    const date = cell.dataset.date;
    const category = cell.dataset.category;

    // Update UI immediately
    cell.textContent = value;
    cell.className = `grade-cell ${value ? value.toLowerCase() : 'empty'}`;

    // Update local data immediately
    if (!this.data.grades[this.currentSection][category][name]) {
      this.data.grades[this.currentSection][category][name] = {};
    }
    this.data.grades[this.currentSection][category][name][date] = value;

    // Update the summary for this student's row
    this.updateStudentSummary(name, category);

    // Debounced save
    this.debouncedSave(name, date, category, value);
  }

  // Debounced save
  debouncedSave(name, date, category, value) {
    const key = `${name}-${date}-${category}`;
    
    // Clear existing timeout
    if (this.debounceTimeouts.has(key)) {
      clearTimeout(this.debounceTimeouts.get(key));
    }

    // Set new timeout
    const timeout = setTimeout(() => {
      this.saveCell(name, date, category, value);
      this.debounceTimeouts.delete(key);
    }, 250);

    this.debounceTimeouts.set(key, timeout);
  }

  // Save cell to server
  async saveCell(name, date, category, value) {
    this.updateSaveStatus('saving');
    
    try {
      const response = await fetch('/api/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          section: this.currentSection,
          category,
          name,
          date,
          value
        })
      });

      const result = await response.json();
      if (!result.ok) {
        throw new Error(result.error || 'Save failed');
      }

      this.updateSaveStatus('saved');

    } catch (error) {
      this.updateSaveStatus('error');
      this.showToast(`Save failed: ${error.message}`, 'error');
      console.error('Save error:', error);
    }
  }

  // Handle cell keyboard input
  handleCellKeydown(e, cell) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      this.cycleCellValue(cell);
    } else if (e.key === 'Backspace' || e.key === 'Delete') {
      e.preventDefault();
      this.updateCellValue(cell, '');
    } else if (['Y', 'M', 'E'].includes(e.key.toUpperCase())) {
      e.preventDefault();
      this.updateCellValue(cell, e.key.toUpperCase());
    } else if (e.key === 'Escape') {
      cell.blur();
    }
  }

  // Handle keyboard navigation
  handleKeyboard(e) {
    const activeElement = document.activeElement;
    if (!activeElement.classList.contains('grade-cell')) return;

    const table = activeElement.closest('table');
    const tbody = table.querySelector('tbody');
    const cells = Array.from(tbody.querySelectorAll('.grade-cell'));
    const currentIndex = cells.indexOf(activeElement);

    let newIndex = currentIndex;
    const rows = tbody.querySelectorAll('tr');
    const colsPerRow = rows[0]?.querySelectorAll('.grade-cell').length || 0;

    switch (e.key) {
      case 'ArrowLeft':
        newIndex = Math.max(0, currentIndex - 1);
        break;
      case 'ArrowRight':
        newIndex = Math.min(cells.length - 1, currentIndex + 1);
        break;
      case 'ArrowUp':
        newIndex = Math.max(0, currentIndex - colsPerRow);
        break;
      case 'ArrowDown':
        newIndex = Math.min(cells.length - 1, currentIndex + colsPerRow);
        break;
      default:
        return;
    }

    if (newIndex !== currentIndex) {
      e.preventDefault();
      cells[newIndex].focus();
    }
  }



  // Format date for header
  formatDateHeader(dateStr) {
    // Parse date string manually to avoid timezone issues
    const [year, month, day] = dateStr.split('-').map(Number);
    const date = new Date(year, month - 1, day); // month is 0-indexed
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  // Format date for tooltip
  formatDateTooltip(dateStr) {
    // Parse date string manually to avoid timezone issues
    const [year, month, day] = dateStr.split('-').map(Number);
    const date = new Date(year, month - 1, day); // month is 0-indexed
    return date.toLocaleDateString('en-US', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long',
      day: 'numeric'
    });
  }

  // Show toast message
  showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = this.el('div', { class: `toast ${type}` }, message);
    
    container.appendChild(toast);
    
    setTimeout(() => {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
    }, 3000);
  }

  // Download all sheets as CSV files
  async downloadAllCSVs() {
    console.log('BUTTON CLICKED - downloadAllCSVs called');
    
    try {
      const sections = ['monday', 'friday'];
      const categories = ['attendance', 'discussion'];
      
      // Create timestamp for folder name
      const now = new Date();
      const timestamp = now.toISOString().split('T')[0]; // YYYY-MM-DD format
      
      console.log('Timestamp:', timestamp);
      this.showToast('Saving CSV files to grade archives...', 'info');
      
      // Generate CSV content for each section/category
      const csvData = {};
      sections.forEach(section => {
        categories.forEach(category => {
          const csvContent = this.generateCSV(section, category);
          const filename = `${section}_${category}_grades.csv`;
          csvData[filename] = csvContent;
          console.log(`Generated ${filename}, length: ${csvContent.length}`);
        });
      });
      
      console.log('CSV data keys:', Object.keys(csvData));
      
      // Send to server
      const response = await fetch('/api/download-archives', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ csvData, timestamp })
      });
      
      console.log('Response status:', response.status);
      const result = await response.json();
      console.log('Server response:', result);
      
      if (result.ok) {
        this.showToast(`Grade archives saved to: grade archives/${timestamp}/`, 'success');
      } else {
        this.showToast('Error: ' + (result.error || 'Unknown error'), 'error');
      }
      
    } catch (error) {
      console.error('Error in downloadAllCSVs:', error);
      this.showToast('Error: ' + error.message, 'error');
    }
  }
  
  // Generate CSV content for a section/category
  generateCSV(section, category) {
    const dates = this.data.meta[`${section}Dates`] || [];
    const roster = this.data.rosters[section] || [];
    
    // Create CSV header
    let csv = 'Name,' + dates.join(',') + '\n';
    
    // Add data rows
    roster.forEach(name => {
      const row = [name];
      dates.forEach(date => {
        const value = this.data.grades[section][category][name]?.[date] || '';
        row.push(value);
      });
      csv += row.join(',') + '\n';
    });
    
    return csv;
  }



  // Helper function to create DOM elements
  el(tag, props = {}, ...children) {
    const element = document.createElement(tag);
    
    Object.entries(props).forEach(([key, value]) => {
      if (key === 'class') {
        element.className = value;
      } else if (key.startsWith('data-')) {
        element.setAttribute(key, value);
      } else {
        element[key] = value;
      }
    });
    
    children.forEach(child => {
      if (typeof child === 'string') {
        element.appendChild(document.createTextNode(child));
      } else if (child) {
        element.appendChild(child);
      }
    });
    
    return element;
  }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  new GradeTracker();
});
