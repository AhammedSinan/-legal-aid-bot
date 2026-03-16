// In-memory array to store query logs
const queryLogs = [];
let lastUpdated = null;

/**
 * Finds a matching legal flow category based on the user's message.
 * @param {string} userMessage - The raw message from the user.
 * @param {Object} legalFlows - The object containing flow definitions.
 * @returns {string|null} - The key of the matched category, or null if no match is found.
 */
function findMatchingFlow(userMessage, legalFlows) {
  if (!userMessage || !legalFlows) return null;
  
  const lowerMessage = userMessage.toLowerCase();
  
  for (const category in legalFlows) {
    const keywords = legalFlows[category].keywords || [];
    if (keywords.some(keyword => lowerMessage.includes(keyword.toLowerCase()))) {
      return category;
    }
  }
  
  return null;
}

/**
 * Logs a query.
 * @param {string} flowName - The name of the matched category (or 'unknown').
 * @param {number} timestamp - The time of the query.
 */
function logQuery(flowName, timestamp) {
  const date = new Date(timestamp);
  const dateString = date.toISOString().split('T')[0];
  queryLogs.push({ flowName, timestamp, dateString });
  lastUpdated = timestamp;
}

/**
 * Calculates and returns query statistics.
 * @returns {Object} - Statistics object containing total count, today's count, breakdown, and lastUpdated.
 */
function getStats() {
  const totalCount = queryLogs.length;
  const today = new Date().toISOString().split('T')[0];
  const todayCount = queryLogs.filter(log => log.dateString === today).length;
  
  const breakdown = {};
  queryLogs.forEach(log => {
    const key = log.flowName;
    breakdown[key] = (breakdown[key] || 0) + 1;
  });
  
  const frequencies = { ...breakdown };
  delete frequencies['unknown'];
  
  let mostFrequentIssue = 'none';
  let maxCount = 0;
  for (const issue in frequencies) {
    if (frequencies[issue] > maxCount) {
      maxCount = frequencies[issue];
      mostFrequentIssue = issue;
    }
  }
  
  return {
    totalCount,
    todayCount,
    breakdown,
    mostFrequentIssue,
    lastUpdated: lastUpdated ? new Date(lastUpdated).toLocaleString() : 'Never'
  };
}

// Basic match function for simple checks
function match(input, pattern) {
  if (!input || !pattern) return false;
  return input.toLowerCase().includes(pattern.toLowerCase());
}

module.exports = {
  match,
  findMatchingFlow,
  logQuery,
  getStats
};
