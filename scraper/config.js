module.exports = {
  // Selectors for finding authors in posts (Canvas-specific)
  authorSelectors: [
    '[data-testid="author_name"]',
    '.student_context_card_trigger a',
    '.user_content.enhanced',
    '.discussion-author',
    '.author',
    '.user_name',
    '.user-name'
  ],

  // Selectors for post blocks/containers (Canvas-specific)
  postBlockSelectors: [
    '[data-testid="discussion-entry-container"]',
    '.discussion-reply',
    '.discussion-entry',
    '.entry',
    '[data-entry-id]'
  ],

  // Selectors for thread titles (Canvas-specific)
  threadTitleSelectors: [
    '.discussion-title',
    '.discussion-topic-title',
    'h1',
    'h2',
    '.title'
  ],

  // Selectors for thread links (Canvas-specific)
  threadLinkSelectors: [
    'a[href*="discussion_topics"]',
    '.discussion-title a',
    '.discussion-topic a',
    '.discussion-list a'
  ],

  // Selectors for pagination (Canvas-specific)
  paginationSelectors: [
    '[data-testid="pagination"] button',
    '.discussion-pagination-section button',
    '.pagination button',
    'a[href*="page="]',
    '.pagination a',
    '.pagination .next',
    '.pagination .previous'
  ],

  // HTTP settings
  userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
  timeout: 10000, // 10 seconds
  delay: { min: 400, max: 800 }, // Random delay between requests
  maxRetries: 3
};
